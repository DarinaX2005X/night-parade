import {test} from 'node:test'
import {strict as assert} from 'node:assert'
import {DatabaseSync} from 'node:sqlite'
import {randomUUID} from 'node:crypto'
import {createApi} from '../server/api.mjs'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'

const a='Bearer '+'a'.repeat(64),b='Bearer '+'b'.repeat(64)
const question=()=>({id:randomUUID(),kind:'brass',text:'Will you open?',consent:true,context:{},allowed:['promise']})
function fixture(overrides={},file=':memory:'){
 const payments={ready:true,async invoice(id){return {memo:id}},async inspect(){return {status:'confirmed',reference:'private-note'}}}
 const music={ready:true,ceiling:20000,
  async run(input,onOrder,nonce){
    assert.deepEqual(Object.keys(input),['kind','text','context','allowed'])
    assert(!JSON.stringify(input).includes('private-note'))
    await onOrder(nonce)
    return {line:'I can open.',action:'promise',cost:1200,orderId:nonce}
  },...overrides}
 const db=new DatabaseSync(file)
 const api=createApi({music,payments,db})
 return {db,api,payments,call:async(route,body={},token=a)=>api.handle(route,body,token)}
}
test('One paid note grants only its own chapter and survives a restart',async()=>{
 const folder=mkdtempSync(join(tmpdir(),'parade-test-'))
 const file=join(folder,'ledger.sqlite')
 const {api,call}=fixture({},file)
 try{
   const first=await call('invoice')
   assert.deepEqual(first,await call('invoice'))
   assert.equal((await call('talk',question())).status,403)
   const state=await call('status')
   assert.equal(state.data.state,'active')
   assert.equal((await call('talk',question(),b)).status,404)
   assert.equal((await call('status',{},'bad')).status,401)
   await call('invoice',{},b)
   assert.equal((await call('status',{},b)).data.state,'review')
   const result=await call('talk',question())
   assert.equal(result.data.spent,1200)
   assert.equal(result.data.action,'promise')
   assert(!('orderId' in result.data))
   api.close()
   const restored=fixture({},file)
   assert.equal((await restored.call('status')).data.spent,1200)
   restored.payments.inspect=async()=>({status:'pending'})
   assert.equal((await restored.call('talk',question())).status,403)
   restored.api.close()
 }finally{rmSync(folder,{recursive:true,force:true})}
})
test('Hold one ceiling, reject simultaneous spending, retain uncertainty and reconcile without another purchase',async()=>{
 let unblock,buys=0,lookup=null
 const parked=new Promise(resolve=>{unblock=resolve})
 const {api,call}=fixture({async run(input,save,id){
   buys++;await save(id);await parked;throw Object.assign(Error(),{cost:null,orderId:id})
 },async reconcile(id){return lookup&&{orderId:id,cost:lookup}}})
 await call('invoice');await call('status')
 const q=question()
 const waiting=call('talk',q)
 await new Promise(r=>setImmediate(r))
 assert.equal((await call('talk',question())).data.error,'in_progress')
 assert.equal((await call('talk',q)).data.error,'repeated')
 unblock();await waiting
 assert.equal((await call('status')).data.held,20000)
 lookup=954
 const state=(await call('status')).data
 assert.equal(state.held,0);assert.equal(state.spent,954);assert.equal(buys,1)
 api.close()
})
test('Chapter admission is bounded by turns and worst-case cost, including bad model delivery',async()=>{
 for(const max of [false,true]){
   const {api,call}=fixture(max?{async run(input,save,id){await save(id);throw Object.assign(Error(),{orderId:id,cost:20000})}}:{})
   await call('invoice');await call('status')
   assert.equal((await call('talk',{...question(),consent:false})).status,400)
   for(let i=0;i<(max?6:12);i++)await call('talk',question())
   assert.equal((await call('talk',question())).data.error,'budget')
   const state=(await call('status')).data
   assert.equal(state.spent,max?120000:14400)
   api.close()
 }
})
test('If either service is disabled, offer no invoice',async()=>{
 const {api,call}=fixture({ready:false})
 assert.equal((await call('availability')).data.enabled,false)
 assert.equal((await call('invoice')).status,503)
 api.close()
})

test('A Terra event has a larger hold. Switching tier later preserves the original reservation.',async()=>{
 const folder=mkdtempSync(join(tmpdir(),'parade-recover-'))
 const file=join(folder,'ledger.sqlite')
 try{
   const first=fixture({ceiling:90000,async run(input,save,id){
      assert.equal(input.event,'arrival')
      assert.equal(input.text,undefined)
      await save(id)
      throw Object.assign(Error(),{cost:null,orderId:id})
   }},file)
   await first.call('invoice');await first.call('status')
   const response=await first.call('talk',{...question(),text:undefined,event:'arrival'})
   assert.equal(response.status,503)
   assert.equal(first.db.prepare('SELECT held FROM turns').get().held,90000)
   first.api.close()
   const next=fixture({async reconcile(id,nonce,hold){
     assert.equal(hold,90000)
     return {orderId:id,cost:24012}
   }},file)
   const result=await next.call('status')
   assert.equal(result.data.spent,24012)
   assert.equal(result.data.held,0)
   next.api.close()
 }finally{rmSync(folder,{recursive:true,force:true})}
})
