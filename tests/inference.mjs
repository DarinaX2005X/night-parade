// No real key, order, network or wallet. Fixtures follow Overpay's buyer API.
import test from 'node:test'
import assert from 'node:assert/strict'
import {createInference} from '../server/inference.mjs'

const env = {OVERPAY_ENABLED:'1',OVERPAY_TOKEN:'fixture'}
const key = 'foo-123'
const id = 'order-123'
const url = 'https://overpay.com/api/v1/orders'
const listing = '7d695e95-6c9c-5a26-a685-57fec7f8bfad'
const context = {
  trust:1,memory:'missed',promise:false,requestedSol:false,
  joined:['bass'],rehearsed:[],route:'',goal:'untrusted-goal',taste:'untrusted-taste'
}
const input = {
  kind:'brass',context,allowed:['promise','invite','pass'],text:'Will you open?',
  address:'do-not-send',authorization_cents:99,model:'other'
}
const answer = {line:'I want that first note, Mara. Will Sol answer?',action:'promise'}
const delivery = {error:false,description:JSON.stringify(answer),tool_calls:[]}
const pending = {
  id,payment_status:'paid',fulfillment_status:'processing',client_session_id:key,
  listing:{id:listing},variant_key:'~openai/gpt-luna-latest',
  authorized_cents:2,captured_cents:null,settled_amount_cents:2
}
const done = {
  ...pending,fulfillment_status:'delivered',captured_cents:0.0351,settled_amount_cents:0.0351,
  released_cents:1.9649,delivered_content:JSON.stringify(delivery)
}
const create = {data:pending,payment:{status:'fully_paid'}}
function fixture(...steps) {
  return withEnv(env,...steps)
}
function withEnv(env,...steps) {
  const calls = []
  const service = createInference({env,wait:async()=>{},fetchImpl:async (url,options)=>{
    calls.push({url,...options})
    const next = steps.shift()
    if (next instanceof Error) throw next
    if (next instanceof Response) return next
    if (!next) throw new Error('Unexpected request')
    return Response.json(next,{status:options.method==='POST'?201:200})
  }})
  return {...service,calls}
}
const noop = ()=>{}
const error = (cost,orderId=null) => err=>err.cost===cost && err.orderId===orderId &&
  !/fixture|do-not-send|untrusted|Will you open/.test(err.message)

test('opt-in and key both required, invalid turns never dispatch',async()=>{
  for (const settings of [{},{OVERPAY_ENABLED:'1'},{OVERPAY_TOKEN:'fixture'}]) {
    const service = createInference({env:settings,fetchImpl:assert.fail})
    assert.equal(service.ready,false)
    await assert.rejects(service.run(input,noop,key),error(0))
  }
  const service = fixture()
  const bad = [
    null,{kind:'__proto__'},{allowed:['anything','pass']},{allowed:['quay','pass']},
    {allowed:['invite']},{allowed:['pass','pass']},{text:'   '},{text:'x'.repeat(241)},
    {text:'@account'},{text:'zcash:address'},{text:'1234 5678 9123'},{text:'<em>'},
    ...[{memory:'untrusted'},{trust:4},{joined:['bad']},{joined:['keys','keys']},
        {rehearsed:['brass']},{requestedSol:'false'},{route:'bad'}].map(p=>({context:{...context,...p}}))
  ]
  for (const p of bad) await assert.rejects(service.run(p && {...input,...p},noop,key),error(0))
  await assert.rejects(service.run(input,null,key),error(0))
  await assert.rejects(service.run(input,noop,'../path'),error(0))
  assert.equal(service.calls.length,0)
})

test('one capped POST, record ID before polling, wait through incomplete capture',async()=>{
  const service = fixture(create,{data:pending},{data:{...pending,fulfillment_status:'delivered'}},{data:done})
  assert.equal(service.ready,true)
  assert.equal(service.ceiling,20_000)
  const recorded = []
  const result = await service.run(input,async orderId=>{
    await Promise.resolve()
    recorded.push([orderId,service.calls.length])
  },key)
  assert.deepEqual(recorded,[[id,1]])
  assert.deepEqual(result,{...answer,orderId:id,cost:351})
  const [post,...gets] = service.calls
  assert.equal(post.method,'POST')
  assert.equal(post.url,url)
  assert.equal(post.headers['Idempotency-Key'],key)
  assert.equal(post.headers.Authorization,'Bearer fixture')
  assert.ok(service.calls.every(c=>c.redirect==='error' && c.signal instanceof AbortSignal))
  assert.equal(gets.length,3)
  assert.ok(gets.every(c=>c.method==='GET' && c.url===url+'/'+id && c.body===undefined))
  const body = JSON.parse(post.body)
  assert.deepEqual(body,{
    listing_id:listing,pay:'merchant_credits',authorization_cents:2,
    client_session_id:key,buyer_note:body.buyer_note
  })
  const note = JSON.parse(body.buyer_note)
  assert.deepEqual(note,{messages:note.messages,max_tokens:768,model:'~openai/gpt-luna-latest'})
  assert.equal(note.messages[0].role,'system')
  assert.match(note.messages[0].content,/Inez, trumpet/)
  assert.match(note.messages[0].content,/missed/)
  assert.deepEqual(note.messages[1],{role:'user',content:input.text})
  assert.doesNotMatch(post.body,/fixture|untrusted-(goal|taste)|do-not-send|other/)
})

test('each musician gets a distinct voice and can pass',async()=>{
  for (const [kind,profile] of [['bass',/Kai, upright bass/],['keys',/Sol, accordion/]]) {
    const data = {...done,delivered_content:JSON.stringify({description:JSON.stringify({...answer,action:'pass'})})}
    const service = fixture(create,{data})
    const result = await service.run({...input,kind,allowed:['pass']},noop,key)
    assert.equal(result.action,'pass')
    assert.match(service.calls[0].body,profile)
  }
})

test('invalid dialogue, refusal and model tools never override known charges',async()=>{
  for (const value of [
    'invalid',JSON.stringify({...delivery,error:true}),JSON.stringify({...delivery,tool_calls:[{}]}),
    ...[{...answer,action:'inviteSol'},{...answer,action:'story'},{...answer,trust:3},
        {...answer,line:'https://example.test'},{...answer,line:' '},{...answer,line:'ab '.repeat(100)}]
      .map(out=>JSON.stringify({description:JSON.stringify(out)}))
  ]) {
    const service = fixture(create,{data:{...done,delivered_content:value}})
    await assert.rejects(service.run(input,noop,key),error(351,id))
    assert.equal(service.calls.length,2)
  }
  const rejected = {...done,settled_amount_cents:0,captured_cents:0,
    delivered_content:JSON.stringify({error:true,reason_code:'authorization_too_low',required_authorization_cents:5})}
  for (const status of ['delivered','rejected','failed','cancelled']) {
    const service = fixture(create,{data:{...rejected,fulfillment_status:status}})
    await assert.rejects(service.run(input,noop,key),error(0,id))
    assert.equal(service.calls.length,2)
  }
})

test('rejected spend vs ambiguous dispatch, no automatic retries',async()=>{
  for (const [status,code,cost] of [
    [402,'insufficient_credits',0],[402,'spend_limit_reached',0],[422,'authorization_out_of_bounds',0],
    [422,'idempotency_key_reused',null],[409,'idempotency_request_in_progress',null],[500,'upstream_error',null]
  ]) {
    const service = fixture(Response.json({error:'fixture',code},{status}))
    await assert.rejects(service.run(input,noop,key),error(cost))
    assert.equal(service.calls.length,1)
  }
  const interrupted = fixture(new Error('fixture'))
  await assert.rejects(interrupted.run(input,noop,key),error(null))
  const failedWrite = fixture(create)
  await assert.rejects(failedWrite.run(input,()=>{throw new Error('fixture')},key),error(null,id))
  assert.equal(failedWrite.calls.length,1)
  const lost = fixture(create,new Error('fixture'))
  await assert.rejects(lost.run(input,noop,key),error(null,id))
  const oversized = fixture(create,{data:{...done,delivered_content:'x'.repeat(131072)}})
  await assert.rejects(oversized.run(input,noop,key),error(null,id))
})

test('recover by order ID or persisted nonce, only GET',async()=>{
  const service = fixture({data:pending},{data:done},{data:[pending],next_cursor:null},{data:done})
  assert.equal(await service.reconcile(id),null)
  const expected = {orderId:id,cost:351,status:'delivered'}
  assert.deepEqual(await service.reconcile(id),expected)
  assert.deepEqual(await service.reconcile(null,key),expected)
  assert.ok(service.calls.every(c=>c.method==='GET'))
  assert.equal(service.calls[2].url,url+'?client_session_id='+key)
  for (const data of [[],[pending,pending]]) assert.equal(await fixture({data}).reconcile(null,key),null)
  for (const patch of [{id:'mismatch'},{client_session_id:'mismatch'},{authorized_cents:3},
    {listing:{id:'other'}},{variant_key:'other'},{settled_amount_cents:0}])
    await assert.rejects(fixture({data:{...done,...patch}}).reconcile(id,key),error(null))
})

test('exact monetary boundaries and indeterminate records',async()=>{
  for (const [amount,expected] of [[0,0],[0.0001,1],[1.9999,19999],[2,20000],[null,null],
    [-1,null],[2.01,null],[0.00001,null],['0.05',null]]) {
    const data = {...done,captured_cents:amount,settled_amount_cents:amount}
    const result = await fixture({data}).reconcile(id,key)
    assert.equal(result?.cost??null,expected)
  }
  const data = {...pending,fulfillment_status:'failed',settled_amount_cents:0,refund_status:'refunded'}
  assert.equal((await fixture({data}).reconcile(id,key)).cost,0)
  const pendingService = fixture(create,...Array(20).fill({data:pending}))
  await assert.rejects(pendingService.run(input,noop,key),error(null,id))
  assert.equal(pendingService.calls.length,21)
})

const encounter = {
  kind:'brass',event:'arrival',allowed:['listen','join','lead','refuse'],
  context:{...context,previous:'none',crowd:0,district:'moon',rapid:false}
}
function delivered(out) {
  return {data:{...done,delivered_content:JSON.stringify({description:JSON.stringify(out)})}}
}

test('musical encounters carry bounded facts, distinct voices and no player input',async()=>{
  const cases = [
    ['bass','arrival','none','rail',false,'listen','Hold that kick. I need to hear the weight.',/night crane/],
    ['brass','reply','matched','moon',true,'lead','You caught my pickup. Give me four bars out front.',/whistle the night shift/],
    ['keys','reply','matched','ferry',false,'partner','Hear that gap after her horn? My reeds fit just there.',/mend sails/],
    ['bass','reply','missed','salt',true,'refuse','I can’t haul the bass at that pace.',/stragglers/],
    ['keys','arrival','none','rain',false,'join','Room for a chord under that drum?',/Lantern Quay/],
    ['brass','arrival','missed','glass',false,'listen','Give me the pickup again.',/count breaths/],
    ['brass','reply','matched','rope',false,'join','go '.repeat(28)+'on',/pickup/]
  ]
  for (const [kind,event,previous,district,rapid,action,line,voice] of cases) {
    const service = fixture(create,delivered({line,action}))
    const state = {...encounter.context,previous,district,rapid,crowd:rapid?80:0,
      joined:kind==='keys'?['brass']:[],promise:kind==='keys',arbitrary:'do-not-send'}
    const turn = {event,kind,context:state,allowed:[...new Set(['listen',action])],extra:'do-not-send'}
    const result = await service.run(turn,noop,key)
    assert.deepEqual(result,{orderId:id,cost:351,action,line})
    const request = JSON.parse(service.calls[0].body)
    assert.equal(request.authorization_cents,2)
    assert.doesNotMatch(request.buyer_note,/do-not-send|untrusted-(goal|taste)|Will you open/)
    const [system,user] = JSON.parse(request.buyer_note).messages
    assert.match(system.content,voice)
    assert.match(system.content,/86 characters/)
    assert.match(system.content,/Stage opening stays unchanged/)
    assert.match(user.content,event==='arrival'?/approaches/:/answered/)
    for (const [name,value] of Object.entries({event,previous,district,rapid,crowd:state.crowd,promise:state.promise})) {
      assert.ok(system.content.includes('"'+name+'":'+JSON.stringify(value)))
    }
  }
})

test('intent and dialogue inputs are disjoint, malformed encounters never dispatch',async()=>{
  const service = fixture()
  for (const changes of [
    {event:'trade'},{event:null},{text:'Will you open?'},{text:42},{allowed:['join']},
    {allowed:['listen','listen']},{allowed:['listen','pass']},{allowed:['listen','partner']},
    ...[{rapid:1},{previous:'other'},{district:'constructor'},{district:'other'},{crowd:81},
      {crowd:-1},{crowd:0.5},{crowd:'3'},{rapid:undefined}]
      .map(change=>({context:{...encounter.context,...change}}))
  ]) await assert.rejects(service.run({...encounter,...changes},noop,key),error(0))
  await assert.rejects(service.run({...input,allowed:['pass','lead']},noop,key),error(0))
  assert.equal(service.calls.length,0)
  const event = {...encounter,text:'',allowed:['listen']}
  for (const invalid of [
    answer,{line:'Wait',action:'lead'},{line:'go '.repeat(28)+'on!',action:'listen'},
    {line:'I hear you.',action:'listen',promise:true}
  ]) await assert.rejects(fixture(create,delivered(invalid)).run(event,noop,key),error(351,id))
})

test('only operator selects Terra, with its own authorization and hold across restarts',async()=>{
  const settings = {...env,NP_DIALOGUE_TIER:'terra'}
  const model = '~openai/gpt-terra-latest'
  const data = {...done,variant_key:model,authorized_cents:9,captured_cents:9,
    settled_amount_cents:9,released_cents:0}
  const created = {...create,data:{...pending,variant_key:model,authorized_cents:9,settled_amount_cents:9}}
  const service = withEnv(settings,created,{data},{data:done})
  assert.equal(service.ceiling,90_000)
  assert.equal((await service.run(input,noop,key)).cost,90_000)
  const body = JSON.parse(service.calls[0].body)
  assert.equal(body.authorization_cents,9)
  assert.equal(JSON.parse(body.buyer_note).model,model)
  assert.equal((await service.reconcile(id,key,20_000)).cost,351)
  const restarted = fixture({data},{data})
  assert.equal((await restarted.reconcile(id,key,90_000)).cost,90_000)
  await assert.rejects(restarted.reconcile(id,key),error(null))
  await assert.rejects(restarted.reconcile(id,key,999_999),error(null))
  assert.equal(restarted.calls.length,2)
  assert.ok(restarted.calls.every(c=>c.method==='GET'))
  assert.equal(await withEnv(settings,{data:{...data,captured_cents:9.0001}}).reconcile(id,key),null)
  await assert.rejects(withEnv(settings,created,{data:done}).run(input,noop,key),error(null,id))
  const lower = withEnv({...env,NP_DIALOGUE_TIER:'invalid'},create,{data:done})
  await lower.run({...input,model,NP_DIALOGUE_TIER:'terra'},noop,key)
  assert.equal(lower.ceiling,20_000)
  assert.equal(JSON.parse(lower.calls[0].body).authorization_cents,2)
})

