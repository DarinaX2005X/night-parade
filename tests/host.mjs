// The two front doors and the remote watcher, over real HTTP on free ports.
import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdtempSync,rmSync} from 'node:fs'
import {request as http,createServer} from 'node:http'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {answer} from '../server/http.mjs'
import {POST} from '../api/[route].mjs'
import {choosePayments,createWatcher} from '../server/watch.mjs'

const root = fileURLToPath(new URL('..',import.meta.url))
const secret = 'c'.repeat(64)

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

test('the serverless door keeps the same rules and sells nothing without a database',async () => {
  const ask = (headers,body = '{}') => POST(new Request('https://parade.test/api/shop',{method:'POST',body,headers:{host:'parade.test',...headers}}))
  assert.equal((await ask({origin:'https://evil.test','content-type':'application/json'})).status,403)
  const before = process.env.VERCEL
  process.env.VERCEL = '1'
  const res = await ask({origin:'https://parade.test','content-type':'application/json'})
  if (before === undefined) delete process.env.VERCEL; else process.env.VERCEL = before
  assert.equal(res.status,200)
  const closed = await res.json()
  assert.deepEqual([closed.ready,closed.ai,closed.talk],[false,false,false])
  const seen = []
  const out = await answer(async () => ({handle:async (...args) => { seen.push(args); return {status:200,data:{ok:1}} }}),
    {method:'POST',headers:new Headers({origin:'https://parade.test','content-type':'application/json'}),origin:'https://parade.test',route:'shop',chunks:[Buffer.from('{"a":'),Buffer.from('1}')],peer:'1.2.3.4'})
  assert.deepEqual([out,seen[0]],[{status:200,data:{ok:1}},['shop',{a:1},undefined,{peer:'1.2.3.4'}]])
})

test('the remote watcher answers two questions, only with the secret, and fails closed',async () => {
  const asked = []
  const payments = {probe:async () => ({ok:true,reason:null,height:7}),invoice:async (...q) => { asked.push(q); return {memo:'m'} },inspect:async (...q) => { asked.push(q); return {status:'seen',confirmations:1,extra:0} }}
  assert.throws(() => createWatcher({payments,secret:'short'}))
  const server = createWatcher({payments,secret}).listen(0,'127.0.0.1'); await once(server,'listening')
  const NP_WATCH_URL = 'http://127.0.0.1:'+server.address().port
  const remote = choosePayments({NP_WATCH_URL,NP_WATCH_SECRET:secret})
  assert.equal(remote.ready,true)
  assert.deepEqual(await remote.probe(),{ok:true,reason:null,height:7})
  assert.deepEqual(await remote.invoice('order-1',5),{memo:'m'})
  assert.equal((await remote.inspect('order-1',{amount:5,since:1,need:3})).status,'seen')
  assert.deepEqual(asked,[['order-1',5],['order-1',{amount:5,since:1,need:3}]])
  const wrong = choosePayments({NP_WATCH_URL,NP_WATCH_SECRET:'d'.repeat(64)})
  assert.deepEqual(await wrong.probe(),{ok:false,reason:'unreachable',height:null})
  await assert.rejects(wrong.invoice('order-1',5),/unavailable/)
  assert.equal((await fetch(NP_WATCH_URL+'/rpc',{method:'POST',headers:{authorization:'Bearer '+secret},body:'{}'})).status,404)
  assert.equal((await fetch(NP_WATCH_URL+'/probe')).status,404)
  server.close(); server.closeAllConnections(); await once(server,'close')
  assert.equal((await remote.probe()).reason,'unreachable')
  assert.equal(choosePayments({NP_WATCH_URL:'http://watch.test',NP_WATCH_SECRET:secret}).ready,false) // never in clear text
  assert.equal(choosePayments({}).ready,false)
})

test('a host without an order database keeps the free part open and sells nothing',async () => {
  for (const name of ['KV_REST_API_URL','UPSTASH_REDIS_REST_URL']) delete process.env[name]
  const keep = {...process.env}
  Object.assign(process.env,{VERCEL:'1',OVERPAY_ENABLED:'1',OVERPAY_TOKEN:'never-used'})
  try {
    const {POST:door} = await import('../api/[route].mjs?no-database')
    const call = async (route,body = {},key) => {
      const r = await door(new Request('https://parade.test/api/'+route,{method:'POST',body:JSON.stringify(body),
        headers:{host:'parade.test',origin:'https://parade.test','content-type':'application/json',...(key && {authorization:'Bearer '+key})}}))
      return [r.status,await r.json()]
    }
    const [,shop] = await call('shop')
    assert.deepEqual([shop.ready,shop.ai,shop.talk],[false,false,false])
    assert.equal((await call('sketch',{for:'Dana',line:'I still have your umbrella',mood:'tender',lead:'keys'}))[0],200)
    const [status,order] = await call('order',{kind:'serenade'},'d'.repeat(64))
    assert.ok(status >= 400 && !order.invoice)
  } finally { for (const k of ['VERCEL','OVERPAY_ENABLED','OVERPAY_TOKEN']) if (!(k in keep)) delete process.env[k] }
})
