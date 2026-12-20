// The server's two ways to run, on this computer and as the shop of a public page, over real HTTP.
import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdtempSync,rmSync} from 'node:fs'
import {request as http,createServer} from 'node:http'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'

const root = fileURLToPath(new URL('..',import.meta.url))

test('the local server serves the game, hides everything else and guards its API',async () => {
  const gate = createServer().listen(0,'127.0.0.1'); await once(gate,'listening')
  const {port} = gate.address(); gate.close(); await once(gate,'close')
  const folder = mkdtempSync(join(tmpdir(),'parade-host-'))
  const clean = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(?:NP_|OVERPAY|KV_|UPSTASH|VERCEL)/.test(k)))
  const child = spawn(process.execPath,['server.mjs'],{cwd:root,env:{...clean,PORT:String(port),NP_DATA_FILE:join(folder,'s.sqlite')},stdio:['ignore','pipe','ignore']})
  // fetch tidies paths, so this speaks plain HTTP.
  const call = (path,{method = 'GET',headers = {},body} = {}) => new Promise((resolve,reject) => {
    const r = http({host:'127.0.0.1',port,path,method,headers},async res => {
      let text = ''; for await (const c of res) text += c
      resolve({status:res.statusCode,type:res.headers['content-type'],headers:res.headers,text})
    }); r.on('error',reject); r.end(body)
  })
  const post = (route,body,headers) => call('/api/'+route,{method:'POST',body,headers:{origin:'http://127.0.0.1:'+port,'content-type':'application/json',...headers}})
  try {
    await once(child.stdout,'data')
    assert.equal((await call('/')).type,'text/html; charset=utf-8')
    assert.equal((await call('/src/game/catalog.mjs')).type,'text/javascript; charset=utf-8')
    for (const path of ['/server/api.mjs','/server.mjs','/vercel.json','/src/../server/api.mjs','/src/%2e%2e/server.mjs','/src/..%2fserver.mjs',
      '/.git/config','/.data/parade.sqlite','/src/.hidden.mjs','/src//main.mjs','/art/cover.svg/..%5c..%5cserver.mjs','/tools/Overpay.ps1'])
      assert.equal((await call(path)).status,404,path)
    assert.equal((await call('/',{headers:{host:'evil.test'}})).status,403)
    const shop = JSON.parse((await post('shop','{}')).text)
    assert.deepEqual([shop.ready,shop.ai,shop.talk,shop.network],[false,false,false,'testnet'])
    assert.equal((await post('shop','{}',{origin:'http://evil.test'})).status,403)
    assert.equal((await post('shop','{}',{'content-type':'text/plain'})).status,403)
    assert.equal((await call('/api/shop')).status,403)
    assert.equal((await post('shop','[]')).status,400)
    assert.equal((await post('shop','{')).status,400)
    assert.equal((await post('shop',JSON.stringify({a:'x'.repeat(9000)}))).status,413)
    assert.equal((await post('nothing','{}')).status,404)
    assert.equal(JSON.parse((await post('order','{"kind":"serenade"}',{authorization:'Bearer '+'a'.repeat(64)})).text).error,'checkout_closed')
  } finally { child.kill(); await once(child,'exit'); rmSync(folder,{recursive:true,force:true}) }
})

test('as a public shop it serves one page only, shows no files and saves before it answers',async () => {
  const gate = createServer().listen(0,'127.0.0.1'); await once(gate,'listening')
  const {port} = gate.address(); gate.close(); await once(gate,'close')
  let saves = 0, working = true
  const disk = createServer((req,res) => { saves++; res.writeHead(working ? 204 : 503).end() }).listen(0,'127.0.0.1'); await once(disk,'listening')
  const folder = mkdtempSync(join(tmpdir(),'parade-site-')), page = 'https://parade.test'
  const clean = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(?:NP_|OVERPAY|KV_|UPSTASH|VERCEL)/.test(k)))
  const start = async () => {
    const child = spawn(process.execPath,['server.mjs'],{cwd:root,stdio:['ignore','pipe','ignore'],env:{...clean,PORT:String(port),NP_PUBLIC_ORIGIN:page,
      NP_DATA_FILE:join(folder,'s.sqlite'),NP_SAVE_URL:`http://127.0.0.1:${disk.address().port}/`}})
    await once(child.stdout,'data')
    return child
  }
  const ask = (path,{method = 'POST',origin = page} = {}) => fetch(`http://127.0.0.1:${port}${path}`,{method,...(method === 'POST' && {body:'{}'}),headers:{origin,'content-type':'application/json'}})
  let child = await start()
  try {
    assert.equal((await ask('/healthz',{method:'GET'})).status,200)
    for (const path of ['/','/server.mjs','/src/main.mjs','/index.html']) assert.equal((await ask(path,{method:'GET'})).status,404,path)
    assert.equal((await ask('/api/shop',{origin:'https://evil.test'})).status,403)
    assert.equal((await ask('/api/shop',{origin:`http://127.0.0.1:${port}`})).status,403)
    assert.equal((await (await ask('/api/health')).json()).game,'ok')
    await new Promise(r => setTimeout(r,1300))
    assert.ok(saves >= 1)
  } finally { child.kill('SIGKILL'); await once(child,'exit'); disk.close(); rmSync(folder,{recursive:true,force:true}) }
})
