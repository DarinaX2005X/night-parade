import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {keeper,openStore,redisStore,sqliteStore} from '../server/store.mjs'
import {open,seal} from '../server/envelope.mjs'
import {createLedger} from '../server/ledger.mjs'
import {fakeRedis} from './support/redis.mjs'

const kinds = {sqlite:() => sqliteStore(':memory:'),redis:async () => redisStore(fakeRedis().settings)}

for (const [name,make] of Object.entries(kinds)) test(name+': one writer wins and nobody overwrites what they have not read',async () => {
  const store = await make()
  assert.equal(await store.get('a'),null)
  assert.equal(await store.add('a',{n:1}),true)
  assert.equal(await store.add('a',{n:9}),false)
  const {value,version} = await store.get('a')
  assert.deepEqual(value,{n:1})
  assert.deepEqual(await Promise.all([store.put('a',{n:2},version),store.put('a',{n:3},version)]),[true,false])
  await Promise.all(Array.from({length:12},() => store.update('a',v => ({n:v.n+1}))))
  assert.deepEqual((await store.get('a')).value,{n:14})
  assert.deepEqual(await store.update('a',() => undefined),{n:14})
  await store.add('order:1',{}); await store.add('order:2',{})
  assert.deepEqual((await store.keys('order:')).sort(),['order:1','order:2'])
  await store.remove('a')
  assert.equal(await store.get('a'),null)
  store.close()
})

test('a restart keeps every document and a function never falls back to a missing disk',async () => {
  const folder = mkdtempSync(join(tmpdir(),'parade-store-'))
  try {
    const file = join(folder,'shop.sqlite')
    const first = await openStore({NP_DATA_FILE:file})
    await first.add('a',{n:1}); first.close()
    const second = await openStore({NP_DATA_FILE:file})
    assert.deepEqual((await second.get('a')).value,{n:1}); second.close()
  } finally { rmSync(folder,{recursive:true,force:true}) }
  await assert.rejects(openStore({VERCEL:'1'}),/store_settings/)
  await assert.rejects(openStore({KV_REST_API_URL:'http://plain.test',KV_REST_API_TOKEN:'x'}),/store_settings/)
})

test('a locked document opens only with its own secret, label and bytes',() => {
  const box = seal('secret','song',{a:1})
  assert.deepEqual(open('secret','song',box),{a:1})
  assert.equal(open('Secret','song',box),null)
  assert.equal(open('secret','link',box),null)
  const changed = Buffer.from(box,'base64url'); changed[30] ^= 1
  assert.equal(open('secret','song',changed.toString('base64url')),null)
  assert.equal(open('secret','song',''),null)
  assert.notEqual(seal('secret','song',{a:1}),box)
})

test('the ledger holds before spending, keeps unknown charges and settles once',async () => {
  const store = await sqliteStore(':memory:')
  let at = Date.parse('2026-12-20T10:00:00Z'), answer = null
  const ledger = createLedger(store,{talk:{day:100,total:150}},{now:() => at,lookup:{talk:async () => answer}})
  for (const [id,fits] of [['a',true],['b',true],['c',false]]) assert.equal(await ledger.reserve('talk',id,40),fits)
  assert.equal(await ledger.settle('a',41),false) // more than was authorised
  assert.equal(await ledger.settle('a',null),false) // unknown stays held
  assert.equal(await ledger.settle('a',10),true)
  assert.equal(await ledger.settle('a',10),false)
  await ledger.sweep()
  assert.equal(await ledger.room('talk',51),false) // 10 spent, 40 held
  at += 61_000
  await ledger.sweep()
  assert.equal(Object.keys((await ledger.read()).holds).length,1) // the provider still does not know
  answer = {cost:40}
  await ledger.sweep()
  assert.deepEqual((await ledger.read()).pots.talk,{day:'2026-12-20',spentToday:50,spent:50})
  assert.equal(await ledger.room('talk',51),false)
  at += 86_400_000
  assert.equal(await ledger.room('talk',100),true) // a new day
  assert.equal(await ledger.room('talk',101),false) // the overall cap does not reset
  const rush = await Promise.all(Array.from({length:10},(_,i) => ledger.reserve('talk','r'+i,30)))
  assert.equal(rush.filter(Boolean).length,3) // ten at once still share one cap
  store.close()
})

test('an order is not confirmed until its copy is safe, and many at once share a save',async () => {
  let saves = 0, safe = true
  const saved = keeper('http://save.test',async () => { saves++; await new Promise(r => setTimeout(r,20)); return {ok:safe} })
  const store = await sqliteStore(':memory:',{saved})
  await store.add('order:1',{a:1})
  assert.equal(saves,1)
  await Promise.all(Array.from({length:10},(_,i) => store.add('order:x'+i,{i})))
  assert.ok(saves <= 3,String(saves))
  const before = saves
  await store.add('count:1',{n:1}) // does not wait
  assert.equal(saves,before)
  safe = false
  await assert.rejects(store.add('order:2',{a:2}),/store_unavailable/)
  safe = true
  await store.add('order:3',{a:3})
  store.close()
})
