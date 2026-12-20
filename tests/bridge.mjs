import assert from 'node:assert/strict'
import test from 'node:test'
import {createBridge} from '../src/bridge.mjs'
import {createCrowd} from '../src/crowd.mjs'
import {inside} from '../src/map.mjs'
import {booking} from '../src/booking.mjs'

const dt=1/60
const regular=x=>[[0,975],[x,975],[x,450],[0,450],[0,130]]
const reverse=y=>[[0,975],[-235,975],[-235,y],[-235,875],[350,875],[350,510],[95,185]]
const listener=(id,y,x=-235)=>({id,x,y,kind:'fan',joined:true})
const leader={id:0,kind:'drum',x:-235,y:655,joined:true}

function route(path) {
  const sim=createCrowd({fragile:true})
  const {lead,actors}=sim, bridge=createBridge()
  const events=[], marks=[]
  let state=bridge.state, high=0, stage=null, dozen=null, freeze=null
  for(let tick=1;tick<=1800;tick++){
    const time=tick/60
    if(state!=='breaking'){
      const [x,y]=path[0]
      const d=Math.hypot(x-lead.x,y-lead.y)
      if(d<5)path.shift()
      sim.step(dt,(x-lead.x)/(d||1),(y-lead.y)/(d||1))
      for(const a of actors)assert(inside(a.x,a.y))
    }
    bridge.step(dt,lead,actors)
    if(state!==bridge.state){
      state=bridge.state
      events.push({state,time})
      if(state==='breaking')freeze={...lead}
    }
    assert(bridge.load>=0 && bridge.load<=1)
    high=Math.max(high,bridge.load)
    if(state==='breaking'||state==='lost'){
      assert.deepEqual(lead,freeze)
      const frame=bridge.pose(lead)
      assert(Object.values(frame).every(Number.isFinite))
      assert(frame.alpha>=0 && frame.alpha<=1)
      marks.push({...frame,age:bridge.age})
    }
    if(lead.arrived && !stage)stage=time
    if(!dozen && actors.filter(a=>a.kind==='fan' && a.arrived).length>=12)dozen=time
    if(state==='lost' || (stage && time>=stage+8*60/112))break
  }
  return {events,high,marks,stage,dozen}
}

test('Copper overload comes after a warning and before a separate result',()=>{
  const run=route(regular(-235))
  assert.deepEqual(run.events.map(e=>e.state),['strain','breaking','lost'])
  const [warn,crack,end]=run.events
  assert(crack.time-warn.time>1.5)
  assert(Math.abs(end.time-crack.time-3.2)<dt)
  assert.equal(run.high,1)
  assert.equal(run.stage,null)
  assert(run.marks.some(m=>m.alpha<.1))
  assert(run.marks.some(m=>Math.abs(m.angle)>.35))
  assert.equal(run.marks.at(-1).alpha,1)
  assert.deepEqual(route(regular(-235)),run)
  console.log('Full House',run.events)
})

test('Lantern and a timely reversal both get twelve to the Shell',()=>{
  const quay=route(regular(440)), retreat=route(reverse(690)), late=route(reverse(620))
  assert.deepEqual(quay.events,[])
  assert.equal(quay.high,0)
  assert.deepEqual(retreat.events.map(e=>e.state),['strain','safe'])
  assert(retreat.high>.3 && retreat.high<1)
  for(const g of [quay,retreat]){
    assert(g.stage && g.dozen && g.dozen<=Math.min(28,g.stage+8*60/112))
  }
  assert.equal(late.events.at(-1).state,'lost')
  console.log('Twelfth listener, direct and recovered',quay.dozen,retreat.dozen)
})

test('Load follows occupied boards, ignoring the banks and remote crowds',()=>{
  const distant=Array.from({length:35},(_,i)=>listener(i+1,640,420))
  const actors=[...distant,listener(36,830),listener(37,520),{...listener(38,672),joined:false}]
  const b=createBridge()
  b.step(1, {...leader,x:5},actors)
  assert.equal(b.state,'safe')
  assert.equal(b.load,0)
  const near=[{...leader,id:40,kind:'bass'},{...leader,id:41,kind:'brass'},{...leader,id:42,kind:'keys'}]
  b.step(5,leader,[...actors,...near])
  assert.equal(b.state,'strain')
  const sag=b.pose(leader).y-leader.y
  assert(sag>2)
  assert.deepEqual(b.pose(actors[0]),{x:420,y:640,angle:0,alpha:1})
  const mid=b.load
  b.step(1,{...leader,y:824},near.map(a=>({...a,y:824})))
  assert(b.load<mid)
  b.step(1,{...leader,y:970},actors)
  assert.equal(b.state,'safe')
})

test('Short impacts dissipate. Local loading changes the order of the falls',()=>{
  function first(y){
    const b=createBridge()
    const north=listener(1,587), south=listener(2,759)
    const group=[north,south,...Array.from({length:11},(_,i)=>listener(3+i,y))]
    b.step(.14,leader,group)
    assert.equal(b.state,'strain')
    b.step(.5,leader,[])
    b.step(.21,leader,group)
    assert.equal(b.state,'strain')
    b.step(.09,leader,group)
    assert.equal(b.state,'breaking')
    b.step(1.07,leader,group)
    assert.equal(b.state,'breaking')
    return b.pose(north).alpha<b.pose(south).alpha?'north':'south'
  }
  assert.equal(first(580),'north')
  assert.equal(first(765),'south')
  const fresh=createBridge()
  assert.equal(fresh.age,0)
  assert.equal(fresh.load,0)
  assert.equal(fresh.state,'safe')
  assert.deepEqual(fresh.pose(leader),{x:-235,y:655,angle:0,alpha:1})
})

function booked({damaged=true,x=-235,delay=0,mode='full',path=regular(x)}={}) {
  const g=booking(mode,{damaged})
  let rupture,entered,stage
  for(let i=0;i<2000 && !['finale','lost'].includes(g.phase);i++){
    const [u,v]=path[0], dx=u-g.lead.x, dy=v-g.lead.y
    const d=Math.hypot(dx,dy)
    if(d<5){
      path.shift()
      if(path.length===3)for(let n=0;n<delay*60;n++)g.advance(0,0)
    }
    g.advance(dx/(d||1),dy/(d||1))
    if(g.phase==='breaking'){
      rupture??=g.t
      assert(!g.events.some(e=>e.kind==='end'||e.kind==='crash'))
    }
    if(g.zone==='copper')entered??=g.t
    if(g.phase==='grace')stage??=g.t
  }
  return {g,entered,stage,rupture}
}

test('Ordinary Copper has a booking cutoff, no immediate route defeat',()=>{
  const run=booked({damaged:false})
  assert(!run.g.bridge && run.entered<run.stage && run.stage<run.g.t)
  assert.equal(run.g.phase,'finale')
  assert.equal(run.g.arrived,8)
  assert(!run.g.success)
  const timeout=booked({damaged:false,delay:18.2})
  assert.equal(timeout.g.zone,'copper')
  assert.equal(timeout.g.phase,'finale')
  assert(Math.abs(timeout.g.t-28)<dt)
  assert(booked({mode:'brass'}).g.success)
})

test('Result follows splash even through timeout. Retry resets the scene',()=>{
  for(const delay of [0,16]){
    const {g,rupture}=booked({delay})
    assert.equal(g.phase,'lost')
    assert.equal(g.success,false)
    assert(Math.abs(g.t-rupture-3.2)<dt)
    assert.equal(g.events.filter(e=>e.kind==='crash').length,1)
    assert(!g.events.some(e=>e.kind==='end'))
    if(delay)assert(rupture<28 && g.t>28)
  }
  const fresh=booking('full',{damaged:true})
  assert.equal(fresh.bridge.state,'safe')
  assert.equal(fresh.bridge.load,0)
  assert.equal(fresh.lead.y,1650)
  assert.equal(fresh.phase,'play')
  assert(booked({x:440}).g.success)
  assert(booked({path:reverse(690)}).g.success)
})
