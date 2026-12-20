import {test} from 'node:test'
import {strict as assert} from 'node:assert'
import {createCompany} from '../src/company.mjs'
import {applyChoice,instincts,matchTap,musicianChoice} from '../src/instinct.mjs'
import {booking} from '../src/booking.mjs'
import {exchangeBeats} from '../src/music.mjs'
function scenario(restore){
 const company=createCompany({chapter:true,restore})
 const g=booking('chapter',{company})
 const actor=g.players.find(a=>a.kind==='brass')
 g.lead.x=actor.x;g.lead.y=actor.y+64
 return {g,company,actor}
}
test('A broken promise survives replay. Matching the call repairs access without promising a solo.',()=>{
 const {g,company,actor}=scenario({memory:{brass:'broken'},trust:{brass:-1}})
 const refusal=musicianChoice(company,'brass','arrival',g)
 assert.equal(refusal.action,'refuse')
 assert.equal(applyChoice(company,actor,{...refusal,action:'join'},2),false)
 assert(!company.canJoin('brass'))
 const choice=musicianChoice(company,'brass','reply',g,'matched')
 assert.equal(choice.action,'lead')
 assert(applyChoice(company,actor,choice,3))
 assert(company.canJoin('brass'))
 assert(!company.snapshot().promise)
 assert.equal(actor.frontUntil,15)
 assert.deepEqual(company.snapshot().rehearsed,['brass'])
})
test('Different musicians react to the same street',()=>{
 const {g,company}=scenario()
 g.count=9
 assert.equal(musicianChoice(company,'bass','arrival',g).action,'join')
 assert.equal(musicianChoice(company,'brass','arrival',g).action,'listen')
 assert.equal(musicianChoice(company,'keys','arrival',g).action,'listen')
 company.act('brass','promise')
 assert.equal(musicianChoice(company,'keys','arrival',g).action,'partner')
 g.fast=true
 assert.equal(musicianChoice(company,'bass','arrival',g).action,'refuse')
})
test('One mark per attack, distinct patterns and no credit for an empty gap',()=>{
 for(const pattern of Object.values(exchangeBeats)){
   const hits=pattern.map(()=>false)
   pattern.forEach((t,i)=>assert.equal(matchTap(pattern,hits,t+.07),i))
   assert.equal(matchTap(pattern,hits,pattern[0]),-1)
 }
 assert.equal(matchTap(exchangeBeats.brass,[],2),-1)
})
test('Remote intent affects willingness without changing player choices, an old reply is inert',async()=>{
 const {g,company,actor}=scenario()
 const remote=async input=>{
   assert(input.allowed.includes('lead'))
   assert.equal(input.event,'reply')
   assert(!('text' in input))
   return {action:'lead',line:'Keep up!'}
 }
 const engine=instincts(g,remote)
 engine.choose(actor,'reply',2,'matched')
 await new Promise(r=>setImmediate(r))
 assert.equal(engine.notice.live,true)
 assert(company.canJoin('brass'))
 assert.equal(company.snapshot().promise,false)
 engine.destroy()
 const other=scenario()
 const late=instincts(other.g,remote)
 late.choose(other.actor,'reply',2,'matched')
 other.g.lead.y+=900
 await new Promise(r=>setImmediate(r))
 assert(!other.company.canJoin('brass'))
 late.destroy()
})
test('A bad answer gets the local choice and a second encounter does not spend again',async()=>{
 const {g,company,actor}=scenario()
 let calls=0
 const engine=instincts(g,async()=>{calls++;return {line:'Play',action:'promise'}})
 engine.choose(actor,'arrival',2)
 await new Promise(r=>setImmediate(r))
 assert.equal(engine.notice.live,false)
 assert.equal(actor.expression,'listen')
 engine.choose(actor,'arrival',4)
 assert.equal(calls,1)
 assert(!company.snapshot().promise)
 engine.destroy()
})

test('A refusal changes how an invitation works. Listening to the story earns another chance.',()=>{
 const {g,company,actor}=scenario()
 g.fast=true
 const choice=musicianChoice(company,actor.kind,'arrival',g)
 assert.equal(choice.action,'refuse')
 applyChoice(company,actor,choice,2)
 assert(!company.act('brass','invite').ok)
 assert(company.act('brass','story').ok)
 assert(company.act('brass','invite').ok)
})
