// The real order client against a pretend Overpay that can be switched off and on.
// No network, key, wallet or money.
import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createApi} from '../server/api.mjs'
import {sqliteStore} from '../server/store.mjs'

const key = 'Bearer '+'a'.repeat(64)
const words = {for:'Dana',line:'Dana, you left your umbrella and I hope it rains',mood:'tender',lead:'keys',consent:true}
const written = JSON.stringify({title:'Your Umbrella',lines:['You left your umbrella here','It dries beside my door','You left it, let it rain','So stay a little more'],
  bars:['5:1 4:.5 3:1.5 r:1','4:1 5:.5 6:1.5 r:1','5:1 6:.5 8:1.5 r:1','6:1 5:1 3:2'],gift:'boats',window:'violet'})

// Answers in the shapes recorded from the live service on 20 December 2026.
function provider() {
  const orders = new Map(), p = {mode:'up',songs:0,asked:0,lost:0,orders,refuse:null}
  p.fetchImpl = async (url,options) => {
    if (p.mode === 'unreachable' || p.lost-- > 0) throw new TypeError('fetch failed')
    if (p.mode === 'bad key') return Response.json({error:'x',code:'unauthorized'},{status:401})
    if (p.mode === 'no credit') return Response.json({error:'x',code:'insufficient_credits'},{status:402})
    if (options.method === 'POST') {
      const body = JSON.parse(options.body), note = JSON.parse(body.buyer_note), id = 'order-'+(orders.size+1)
      const song = note.messages[0].role === 'system', spoken = song && /You speak to Mara/.test(note.messages[0].content)
      const refused = p.refuse && note.messages.some(m => m.role === 'user' && p.refuse.word.test(m.content))
      p.asked++
      const order = {id,client_session_id:body.client_session_id,listing:{id:body.listing_id},variant_key:note.model,payment_status:'paid',authorized_cents:body.authorization_cents}
      if (p.mode === 'down') Object.assign(order,{fulfillment_status:'rejected',refund_status:'refunded',captured_cents:0,settled_amount_cents:0,delivered_content:null,
        rejection:{reason_code:'upstream_unavailable',message:'The model provider could not serve this request.'}})
      else if (refused) Object.assign(order,{fulfillment_status:'rejected',refund_status:'refunded',captured_cents:0,settled_amount_cents:0,delivered_content:null,
        rejection:{message:'No.',...(p.refuse.code && {reason_code:p.refuse.code})}})
      else {
        if (song && !spoken) p.songs++
        const cents = song ? .6 : .01
        Object.assign(order,{fulfillment_status:'delivered',captured_cents:cents,settled_amount_cents:cents,delivered_content:JSON.stringify({description:spoken ? '{"line":"I hear you.","action":"pass"}' : song ? written : 'ready'})})
      }
      orders.set(id,order)
      return Response.json({data:order},{status:201})
    }
    return Response.json({data:orders.get(url.split('/').at(-1))})
  }
  return p
}
async function open(file,p,clock,chain,{env,...more} = {}) {
  const store = await sqliteStore(file)
  const api = await createApi({store,now:() => clock.at,random:() => .5,wait:async () => {},fetchImpl:p.fetchImpl,
    env:{OVERPAY_ENABLED:'1',OVERPAY_TOKEN:'fixture',...env},
    payments:{ready:true,probe:async () => ({ok:true,reason:null,height:4765000}),
      invoice:async id => ({uri:'zcash:'+id}),inspect:async id => chain.get(id) ?? {status:'waiting',confirmations:0}},...more})
  const call = async (route,body = {},auth = key) => { const r = await api.handle(route,body,auth); return {status:r.status,...r.data} }
  return {api,store,call,settle:async () => { for (let i = 0; i < 40; i++) await new Promise(r => setTimeout(r,2)) }}
}

test('up, down, up again: a paid song waits through a restart and is composed once, by itself',async () => {
  const folder = mkdtempSync(join(tmpdir(),'parade-outage-')), file = join(folder,'shop.sqlite')
  const p = provider(), chain = new Map(), clock = {at:Date.parse('2026-12-20T12:00:00Z')}
  let s
  try {
    s = await open(file,p,clock,chain)
    const before = (await s.call('health')).inference
    assert.deepEqual(before,{service:'Overpay',state:'ok',reason:null,cause:null,checked:'2026-12-20T12:00:00.000Z',lastDelivered:null})
    const {order} = await s.call('order',{kind:'serenade'})
    chain.set(order,{status:'paid',confirmations:3,reference:'n1',extra:0})

    p.mode = 'down'
    clock.at += 30_000
    const away = await s.call('compose',{order,...words})
    assert.deepEqual([away.status,away.error,away.state,away.saved,away.made],[503,'composer_away','paid',true,'hand'])
    const health = await s.call('health')
    assert.deepEqual([health.inference.state,health.inference.reason,health.inference.cause],['away','upstream_unavailable','service'])
    assert.deepEqual([health.game,health.payments.state,health.payments.height],['ok','ok',4765000])
    const shop = await s.call('shop')
    assert.deepEqual([shop.ready,shop.ai],[true,false])
    assert.equal((await s.call('order',{kind:'serenade'})).order,order) // the paid one, not a new sale
    const asked = p.asked
    for (let i = 0; i < 20; i++) await s.call('status',{order})
    await s.settle()
    assert.equal(p.asked,asked) // polling a page does not hammer a service that is down

    // Pauses grow, and nobody has to visit for the server to keep asking.
    const times = []
    for (let i = 0; i < 240; i++) { clock.at += 15_000; const n = p.asked; await s.api.tick(); if (p.asked > n) times.push(clock.at) }
    const gaps = times.slice(1).map((t,i) => (t-times[i])/1000)
    assert.ok(gaps[0] < gaps.at(-1) && gaps.at(-1) <= 615,gaps.join())
    assert.ok(times.length >= 6 && times.length <= 12,String(times.length))

    s.api.close()
    s = await open(file,p,clock,chain) // the server restarts during the outage
    assert.equal((await s.call('status',{order})).saved,true)
    assert.ok(!JSON.stringify((await s.store.get('order:'+order)).value).includes('umbrella'))

    p.mode = 'up'
    clock.at += 700_000
    await s.api.tick()
    assert.equal((await s.call('shop')).ai,true)
    await Promise.all([s.call('status',{order}),s.call('status',{order}),s.call('status',{order})])
    await s.settle()
    const done = await s.call('status',{order})
    assert.deepEqual([done.made,done.saved,done.composing],[true,false,false])
    const song = await s.call('compose',{order}) // the page collects it without sending the line again
    assert.deepEqual([song.status,song.made,song.song.title,song.cost],[200,'ai','Your Umbrella',.006])
    for (let i = 0; i < 5; i++) await s.call('status',{order})
    await s.settle()
    assert.equal(p.songs,1)
    const after = (await s.call('health')).inference
    assert.deepEqual([after.state,after.reason,after.lastDelivered !== null],['ok',null,true])
    const {pots,holds} = (await s.store.get('ledger')).value
    assert.deepEqual(holds,{})
    assert.ok(pots.song.spent <= 6000+400,String(pots.song.spent)) // one song and a few one-word questions
    s.api.close()
  } finally { try { s.api.close() } catch {} ; rmSync(folder,{recursive:true,force:true}) }
})

test('a fault on our side is never reported as theirs',async () => {
  const cases = [
    ['up',{env:{OVERPAY_TOKEN:''}},'no_key','ours'],
    ['up',{env:{NP_SONG_USD_TOTAL:'0.01'}},'spend_cap','ours'],
    ['bad key',{},'key_refused','ours'],
    ['no credit',{},'insufficient_credits','ours'],
    ['unreachable',{},'unreachable','unclear'],
    ['down',{},'upstream_unavailable','service']
  ]
  for (const [mode,more,reason,blame] of cases) {
    const p = Object.assign(provider(),{mode}), s = await open(':memory:',p,{at:Date.now()},new Map(),more)
    const {inference} = await s.call('health')
    assert.deepEqual([inference.state,inference.reason,inference.cause],['away',reason,blame],mode)
    assert.equal((await s.call('shop')).ai,false)
    s.api.close()
  }
})

test('the status page says nothing it should not, and notices a broken database',async () => {
  const s = await open(':memory:',provider(),{at:Date.now()},new Map())
  const text = JSON.stringify(await s.call('health'))
  for (const word of ['fixture','order-','balance','utest','Bearer']) assert.ok(!text.includes(word),word)
  s.api.close()
  assert.deepEqual([(await s.call('health')).game,(await s.call('health')).inference.reason],['away','not_checked'])
})

test('a function finishes the waiting song before it answers, because it cannot work afterwards',async () => {
  const p = provider(), chain = new Map(), clock = {at:Date.now()}, s = await open(':memory:',p,clock,chain,{background:false})
  const {order} = await s.call('order',{kind:'serenade'})
  chain.set(order,{status:'paid',confirmations:3,reference:'n1',extra:0})
  p.mode = 'down'
  await s.call('compose',{order,...words})
  p.mode = 'up'
  clock.at += 700_000
  assert.equal((await s.call('status',{order})).made,true)
  assert.equal(p.songs,1)
  s.api.close()
})

const other = 'Bearer '+'b'.repeat(64)
for (const code of ['content_rejected',undefined,'upstream_unavailable'])
test(`one buyer's refused line (${code ?? 'no code'}) never closes the shop for another`,async () => {
  const p = provider(), chain = new Map(), clock = {at:Date.now()}, s = await open(':memory:',p,clock,chain)
  p.refuse = {word:/thunder/,code}
  const pay = async auth => { const {order} = await s.call('order',{kind:'serenade'},auth); chain.set(order,{status:'paid',confirmations:3,reference:order,extra:0}); return order }
  const loud = await pay(key), calm = await pay(other)
  for (let i = 0; i < 10; i++) {
    clock.at += 25_000
    const out = await s.call('compose',{order:loud,...words,line:'You snore like thunder number '+i})
    assert.deepEqual([out.state,out.song?.title !== 'Your Umbrella'],['paid',true])
    // A known outage code could be real, so the line waits. Our own question shows it is not.
    if (code === 'upstream_unavailable') assert.ok(['composer_away','composer_stuck'].includes(out.error),out.error)
    else assert.deepEqual([out.status,out.error],[422,'declined'])
    const {inference} = await s.call('health')
    assert.deepEqual([inference.state,inference.reason],['ok',null])
    assert.equal((await s.call('shop')).ai,true)
  }
  assert.equal((await s.call('compose',{order:calm,...words},other)).status,200)
  const before = (await s.store.get('order:'+loud)).value
  assert.deepEqual([before.state,before.attempts,before.spent],['paid',0,0]) // the order is as good as new
  assert.equal((await s.call('compose',{order:loud,...words})).status,200)
  s.api.close()
})

for (const code of ['content_rejected',undefined,'upstream_unavailable'])
test(`one player's refused words (${code ?? 'no code'}) never silence the street for another`,async () => {
  const p = provider(), clock = {at:Date.now()}, s = await open(':memory:',p,clock,new Map())
  p.refuse = {word:/thunder/,code}
  const turn = text => ({id:crypto.randomUUID(),consent:true,kind:'registrar',text,allowed:['lantern','story','pass'],
    context:{trust:0,memory:'fresh',promise:false,requestedSol:false,joined:[],rehearsed:[],route:''}})
  for (let i = 0; i < 10; i++) {
    clock.at += 25_000
    assert.equal((await s.call('talk',turn('thunder '+i))).error,code === 'upstream_unavailable' ? 'unavailable' : 'declined')
    assert.deepEqual([(await s.call('shop')).talk,(await s.call('health')).inference.state],[true,'ok'])
  }
  assert.deepEqual(await s.call('talk',turn('Good evening, Amos.'),other),{status:200,line:'I hear you.',action:'pass'})
  assert.equal((await s.call('talk',turn('Good evening again.'))).status,200)
  s.api.close()
})

test('one lost answer is not an outage, two in a row are',async () => {
  const p = provider(), clock = {at:Date.now()}, s = await open(':memory:',p,clock,new Map())
  p.lost = 1
  assert.equal((await s.call('health')).inference.state,'ok')
  clock.at += 700_000
  p.lost = 2
  const {inference} = await s.call('health')
  assert.deepEqual([inference.state,inference.reason,inference.cause],['away','unreachable','unclear'])
  s.api.close()
})

test('a pretend provider or payment can never touch a real database',async () => {
  const real = {file:'real',temporary:false,close() {}}
  for (const part of [{fetchImpl:async () => {}},{composer:{}},{music:{}},{payments:{}}]) {
    await assert.rejects(createApi({...part,env:{}}),/temporary database/)
    await assert.rejects(createApi({...part,env:{},store:real}),/temporary database/)
  }
  await assert.rejects(sqliteStore(),/temporary database/) // the default file is the real one
  await assert.rejects(sqliteStore(join(tmpdir(),'..','shop.sqlite')),/temporary database/)
  assert.equal((await sqliteStore(':memory:')).temporary,true)
})
