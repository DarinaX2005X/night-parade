import test from 'node:test'
import assert from 'node:assert/strict'
import {createCompany} from '../src/company.mjs'

const records=new Map()
Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
  getItem:k=>records.get(k)??null,
  setItem:(k,v)=>records.set(k,v)
}})

test('an invitation consents to recruitment, an opening promise also requests Sol',()=>{
  const band=createCompany({chapter:true,saveKey:'promise'})
  assert.equal(band.canJoin('brass'),false)
  assert.equal(band.snapshot().memory.brass,'missed')
  assert.equal(band.act('keys','promise').ok,false)
  assert.equal(band.act('keys','rehearse').ok,false)
  assert.match(band.act('brass','promise').line,/Sol/)
  assert.equal(band.canJoin('brass'),true)
  assert.equal(band.snapshot().requestedSol,true)
  assert.equal(band.act('brass','promise').ok,false)
  const resumed=createCompany({chapter:true,saveKey:'promise'})
  assert.deepEqual(resumed.snapshot(),band.snapshot())
  assert.equal(resumed.canJoin('keys'),false)
  resumed.act('keys','invite')
  resumed.act('keys','rehearse')
  resumed.act('keys','quay')
  const result=resumed.settle({opening:'brass',arrived:['brass','keys'],route:'quay'})
  assert.equal(result.duet,true)
  assert.equal(result.kept,true)
  assert.equal(result.trust.keys,3)
  assert.equal(result.memory.brass,'duet')
  assert.equal(resumed.nextShow(),false)
  assert.deepEqual(resumed.settle({opening:'drum'}),result)
  const again=createCompany({chapter:true,saveKey:'promise'})
  assert.deepEqual(again.snapshot().outcome,result)
  again.reset()
  assert.equal(again.snapshot().memory.brass,'duet')
  assert.equal(again.canJoin('brass'),false)
  assert.deepEqual(again.snapshot().rehearsed,[])
})

test('a broken promise requires listening before the next invitation',()=>{
  const band=createCompany({chapter:true,saveKey:'break'})
  band.act('brass','promise')
  band.act('keys','invite')
  const r=band.settle({opening:'keys',arrived:['brass','keys']})
  assert.equal(r.broken,true)
  assert.equal(r.trust.brass,-1)
  band.reset()
  assert.equal(band.act('brass','promise').ok,false)
  assert.deepEqual(band.allowed('brass'),['story','pass'])
  assert.equal(band.act('brass','story').ok,true)
  assert.equal(band.act('brass','promise').ok,true)
  const second=band.settle({opening:'brass',arrived:['brass']})
  assert.equal(second.kept,true)
  assert.equal(second.duet,false)
  assert.ok(second.trust.brass>=0)
})

test('missing players and arbitrary input cannot create a duet or a named opening',()=>{
  const band=createCompany({saveKey:'limits'})
  for(const k of [null,'fan','__proto__','drum'])assert.deepEqual(band.allowed(k),[])
  band.act('brass','invite')
  band.act('brass','requestSol')
  const r=band.settle({opening:'brass',arrived:['keys','bass','misc']})
  assert.equal(r.opening,'drum')
  assert.equal(r.duet,false)
  assert.equal(r.memory.brass,'rested')
  assert.deepEqual(r.arrived,[])
})

test('free tour clears the set list between shows while preserving performers and relationships',()=>{
  const band=createCompany({saveKey:'local'})
  band.act('bass','invite')
  band.act('bass','copper')
  band.act('bass','rehearse')
  assert.equal(band.act('bass','rehearse').ok,false)
  band.settle({opening:'bass',arrived:['bass'],route:'copper'})
  assert.equal(band.nextShow(),true)
  const s=band.snapshot()
  assert.equal(s.trust.bass,2)
  assert.equal(s.route,null)
  assert.equal(s.outcome,null)
  assert.deepEqual(s.joined,['bass'])
  assert.deepEqual(s.rehearsed,[])
  assert.equal(band.nextShow(),false)
})

test('free and unconsented text never sends, a validated proposal stays inert',async()=>{
  let calls=0
  const ask=async input=>{
    calls++
    assert.deepEqual(Object.keys(input).sort(),['allowed','context','kind','text'])
    assert.deepEqual(input.allowed,['promise','invite','story','pass'])
    assert.equal(input.context.memory,'missed')
    return {line:'May I go first?',action:'promise',orderId:'private'}
  }
  const free=createCompany({ask,saveKey:'never'})
  const band=createCompany({ask,chapter:true,saveKey:'proposal'})
  const send=(engine,opt)=>engine.propose('brass','private message',opt)
  assert.equal(await send(free,true),null)
  assert.equal(await send(band,false),null)
  assert.equal(await band.propose('brass','x'.repeat(241),true),null)
  assert.equal(calls,0)
  const before=band.snapshot()
  assert.deepEqual(await send(band,true),{line:'May I go first?',action:'promise'})
  assert.equal(calls,1)
  assert.deepEqual(band.snapshot(),before)
  band.act('brass','promise')
  assert.equal([...records.values()].some(v=>v.includes('private')),false)
})

test('reject unlisted actions, empty text, offline failures and stale replies',async()=>{
  for(const response of [{action:'pay',line:'OK'},{action:'pass',line:''},{action:'copper',line:'OK'},null]){
    const band=createCompany({saveKey:'reject',chapter:true,ask:async()=>response})
    assert.equal(await band.propose('brass','hello',true),null)
  }
  const down=createCompany({saveKey:'down',chapter:true,ask:async()=>{throw Error('offline')}})
  assert.equal(await down.propose('brass','hello',true),null)
  assert.equal(down.act('brass','promise').ok,true)
  let resolve
  const band=createCompany({saveKey:'stale',chapter:true,ask:()=>new Promise(r=>{resolve=r})})
  const pending=band.propose('brass','hello',true)
  band.act('brass','invite')
  resolve({line:'May I open?',action:'promise'})
  assert.equal(await pending,null)
  assert.equal(band.snapshot().promise,false)
  band.destroy()
  assert.equal(band.act('brass','promise').ok,false)
})

test('a tour group stays together but a missed promise interrupts rehearsal at the next show',()=>{
  const band=createCompany({saveKey:'tour-gap'})
  band.act('brass','promise')
  band.settle({opening:'drum',arrived:['brass']})
  band.nextShow()
  assert.equal(band.canJoin('brass'),true)
  assert.equal(band.act('brass','rehearse').ok,false)
  assert.equal(band.act('brass','story').ok,true)
  assert.equal(band.act('brass','rehearse').ok,true)
})

test('copies isolate state and invalid saves are reduced to game data',()=>{
  const band=createCompany({restore:{joined:['keys','keys','bad'],trust:{keys:100},memory:{keys:'injected'},
    route:'elsewhere',rehearsed:['bass','keys'],promise:0}})
  const s=band.snapshot()
  assert.deepEqual(s.joined,['keys'])
  assert.deepEqual(s.rehearsed,['keys'])
  assert.equal(s.trust.keys,3)
  assert.equal(s.memory.keys,'fresh')
  s.joined.push('brass')
  assert.equal(band.canJoin('brass'),false)
})
