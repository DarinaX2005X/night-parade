// Small documents with a version. Every change names the version it read, so two requests,
// two processes or two serverless functions can never both win the same order, note or cent.
import {mkdirSync} from 'node:fs'
import {homedir,tmpdir} from 'node:os'
import {dirname,join,relative,resolve} from 'node:path'

// get(key) -> {value,version} or null. version 0 means "must not exist yet".
// put(key,value,version,ttlSeconds) -> true when nobody changed the document in between.
function withUpdate(store) {
  return {
    ...store,
    add:(key,value,ttl) => store.put(key,value,0,ttl),
    // change(value) returns the next value, or undefined to leave the document alone.
    // The result is whatever is stored afterwards. change may run more than once.
    async update(key,change,ttl) {
      for (let tries = 0; tries < 40; tries++) {
        const found = await store.get(key)
        const next = change(found ? structuredClone(found.value) : null)
        if (next === undefined) return found?.value ?? null
        if (await store.put(key,next,found?.version ?? 0,ttl)) return next
        await new Promise(r => setTimeout(r, 2 + Math.random() * 12))
      }
      throw new Error('store_busy')
    }
  }
}

// Orders never live in the checkout, where a deploy, a backup or a commit could pick them up.
export function dataFile(env = process.env) {
  const base = env.LOCALAPPDATA ? join(env.LOCALAPPDATA,'NightParade') :
    join(env.XDG_STATE_HOME || join(homedir(),'.local','state'),'night-parade')
  return env.NP_DATA_FILE || join(base,'parade.sqlite')
}

const inside = (folder,file) => { const path = relative(resolve(folder),resolve(file)); return !!path && !/^(?:\.\.|[a-z]:)/i.test(path) && !path.startsWith('/') }

// For a host whose disk goes away with the container: NP_SAVE_URL copies the database somewhere
// lasting. Orders, payments and songs wait until that copy is safe. The rest follows within a second.
const lasting = /^(?:order|owner|note|song):/
export function keeper(url,request = fetch) {
  let running = Promise.resolve(), queued = null, timer = null
  const save = async () => { if (!(await request(url,{method:'POST',signal:AbortSignal.timeout(30_000)})).ok) throw new Error('store_unavailable') }
  // Everything written before a save begins is in it, so whoever comes meanwhile shares the next one.
  const next = () => queued ??= running.catch(() => {}).then(() => { queued = null; return running = save() })
  return key => {
    if (lasting.test(key)) return next()
    timer ??= setTimeout(() => { timer = null; next().catch(() => {}) },1000)
  }
}

export async function sqliteStore(file = dataFile(),{saved} = {}) {
  // temporary marks a database that may hold made-up orders. The real one never may.
  const temporary = file === ':memory:' || inside(tmpdir(),file)
  if (process.env.NODE_TEST_CONTEXT && !temporary) throw new Error('A test must use a temporary database.')
  const {DatabaseSync} = await import('node:sqlite')
  if (file !== ':memory:') mkdirSync(dirname(file),{recursive:true,mode:0o700})
  const db = new DatabaseSync(file)
  db.exec(`PRAGMA journal_mode=WAL; PRAGMA busy_timeout=3000; PRAGMA secure_delete=ON;
    CREATE TABLE IF NOT EXISTS docs(
      key TEXT PRIMARY KEY, version INTEGER NOT NULL, value TEXT NOT NULL, expires INTEGER
    ) WITHOUT ROWID;`)
  const now = () => Math.floor(Date.now() / 1000)
  db.prepare('DELETE FROM docs WHERE expires < ?').run(now())
  const read = db.prepare('SELECT version,value FROM docs WHERE key=? AND (expires IS NULL OR expires>=?)')
  const create = db.prepare(`INSERT INTO docs VALUES(?,1,?,?)
    ON CONFLICT(key) DO UPDATE SET version=1,value=excluded.value,expires=excluded.expires WHERE docs.expires<?`)
  const change = db.prepare('UPDATE docs SET version=version+1,value=?,expires=coalesce(?,expires) WHERE key=? AND version=?')
  return withUpdate({
    temporary,
    async get(key) {
      const row = read.get(key,now())
      return row ? {value:JSON.parse(row.value),version:row.version} : null
    },
    async put(key,value,version,ttl) {
      const text = JSON.stringify(value), expires = ttl ? now() + ttl : null
      const done = version ? change.run(text,expires,key,version) : create.run(key,text,expires,now())
      if (done.changes === 1) await saved?.(key)
      return done.changes === 1
    },
    async remove(key) { db.prepare('DELETE FROM docs WHERE key=?').run(key); await saved?.(key) },
    async keys(prefix) {
      return db.prepare('SELECT key FROM docs WHERE substr(key,1,?)=?').all(prefix.length,prefix).map(r => r.key)
    },
    close:() => db.close()
  })
}

// The same four operations over a Redis REST endpoint, for hosts without a disk.
// The check and the write run inside one script, so they are a single step for everyone else.
const swap = `local v=redis.call('HGET',KEYS[1],'v')
if (v or '0')~=ARGV[1] then return 0 end
redis.call('HSET',KEYS[1],'v',tonumber(ARGV[1])+1,'d',ARGV[2])
if ARGV[3]~='' then redis.call('EXPIRE',KEYS[1],ARGV[3]) end
return 1`

export function redisStore({url,token,prefix = 'np:',request = fetch}) {
  if (!/^https:\/\//.test(url || '') || !token) throw new Error('store_settings')
  async function call(...command) {
    const res = await request(url,{
      method:'POST', redirect:'error', signal:AbortSignal.timeout(6000),
      headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
      body:JSON.stringify(command.map(String))
    })
    const reply = await res.json()
    if (!res.ok || reply.error) throw new Error('store_unavailable')
    return reply.result
  }
  return withUpdate({
    temporary:request !== fetch,
    async get(key) {
      const [version,data] = await call('HMGET',prefix+key,'v','d')
      return data == null ? null : {value:JSON.parse(data),version:Number(version)}
    },
    put:async (key,value,version,ttl) =>
      Number(await call('EVAL',swap,1,prefix+key,version,JSON.stringify(value),ttl ?? '')) === 1,
    remove:key => call('DEL',prefix+key),
    async keys(match) {
      const found = []
      let cursor = '0'
      do {
        const [next,page] = await call('SCAN',cursor,'MATCH',prefix+match+'*','COUNT',200)
        found.push(...page)
        cursor = String(next)
      } while (cursor !== '0')
      return found.map(key => key.slice(prefix.length))
    },
    close() {}
  })
}

export async function openStore(env = process.env) {
  const url = env.KV_REST_API_URL || env.UPSTASH_REDIS_REST_URL
  const token = env.KV_REST_API_TOKEN || env.UPSTASH_REDIS_REST_TOKEN
  if (url) return redisStore({url,token})
  // A function has no disk. Losing an order there would be worse than not opening the shop.
  if (env.VERCEL) throw new Error('store_settings')
  return sqliteStore(dataFile(env),{saved:env.NP_SAVE_URL ? keeper(env.NP_SAVE_URL) : undefined})
}
