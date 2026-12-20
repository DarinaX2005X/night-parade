import assert from 'node:assert/strict'
import {createCrowd} from '../src/crowd.mjs'
import {inside,roads} from '../src/map.mjs'
import {booking} from '../src/booking.mjs'

const dt=1/60
const atStage=a=>a.y<=255 && Math.abs(a.x)<=210
const fans=actors=>actors.filter(a=>a.joined && a.kind==='fan')

// Independent geometry oracle. Split the segment at each road boundary
// and check the open intervals, even when both endpoints are legal.
const edgesX=[...new Set(roads.flatMap(r=>[r[0],r[2]]))]
const edgesY=[...new Set(roads.flatMap(r=>[r[1],r[3]]))]
function checkSegment(before,a) {
  const {x,y}=before
  const u=a.x-x, v=a.y-y
  assert(inside(a.x,a.y))
  if(!u&&!v) return
  const cuts=[0,1]
  for(const edge of edgesX) if((edge-x)*(edge-a.x)<0) cuts.push((edge-x)/u)
  for(const edge of edgesY) if((edge-y)*(edge-a.y)<0) cuts.push((edge-y)/v)
  cuts.sort((l,r)=>l-r)
  for(let i=1;i<cuts.length;i++) {
    const t=(cuts[i-1]+cuts[i])/2
    assert(inside(x+t*u,y+t*v))
  }
}

function inspect(sim) {
  const all=[sim.lead,...sim.actors]
  const before=all.map(a=>({...a}))
  const crossings={copper:[],quay:[]}
  let tick=0
  function move(x,y) {
    sim.step(dt,x,y)
    tick++
    for(const a of all) {
      const prev=before[a.id]
      assert(Math.abs(Math.hypot(a.dx,a.dy)-1)<1e-8)
      assert(a.stride>=prev.stride)
      assert(!prev.arrived || a.arrived)
      if(a.arrived) assert(a.joined && atStage(a))
      if(a.queued) assert(a.joined && a.kind==='fan' && a.y>=775)
      checkSegment(prev,a)
      const speed=Math.hypot(a.x-prev.x,a.y-prev.y)/dt
      assert(speed<=(a.id===0?125:175)+1e-7)
      if(prev.y>=775 && a.y<775 && a.kind==='fan') {
        const copper=a.x<0
        const history=copper?crossings.copper:crossings.quay
        if(history.length) assert(tick-history.at(-1)>=(copper?43:9))
        history.push(tick)
      }
      Object.assign(prev,a)
    }
  }
  return {move,crossings}
}

function control(a,waypoints) {
  const [x,y]=waypoints[0]
  const d=Math.hypot(x-a.x,y-a.y)
  if(d<5) waypoints.shift()
  return [(x-a.x)/(d||1),(y-a.y)/(d||1)]
}

function path(x) {
  return [[0,975],[x,975],[x,450],[0,450],[0,130]]
}

function booked(x,mode,hold=false) {
  const g=booking(mode), route=path(x)
  if(hold) route.splice(4,0,[0,310])
  for(let tick=0;tick<1800 && g.phase!=='finale';tick++) {
    const count=route.length
    const input=control(g.lead,route)
    if(hold && count===2 && route.length===1) {
      for(let i=0;i<240;i++) g.advance(0,0)
    }
    g.advance(...input)
  }
  assert.equal(g.phase,'finale')
  const head=g.events.find(e=>e.kind==='stage').time
  return {
    stage:+head.toFixed(2),curtain:+g.t.toFixed(2),joined:g.count,
    arrived:g.arrived,queued:g.queued,success:g.success,
    band:g.players.filter(a=>a.arrived).map(a=>a.kind)
  }
}

const copper=booked(-235,'full'), quay=booked(440,'full'), wait=booked(-235,'full',true)
assert.deepEqual(booked(-235,'full'),copper)
assert.deepEqual(copper.band,['bass','brass'])
assert.deepEqual(quay.band,['bass','keys'])
assert(copper.stage<quay.stage)
assert(!copper.success && quay.success && wait.success)
assert(copper.queued>wait.queued && wait.queued>quay.queued)
assert(wait.arrived>copper.arrived)
assert(booked(-235,'brass').success && !booked(440,'brass').success)
assert(booked(-235,'brass',true).success)
console.table({copper,quay,wait})

// A pure simulation keeps walking after a booking would have ended.
function finish(route,side=0) {
  const sim=createCrowd(), a=sim.lead
  const {move,crossings}=inspect(sim)
  if(side) {
    for(let t=0;t<441;t++) move(0,-1)
    assert(a.x===0 && a.y===830 && a.speed===0)
    for(let t=0;t<360 && a.y>=800;t++) move(side,-1)
    assert(a.y<800)
    for(let t=0;t<180 && a.y>=535;t++) move(0,-1)
  }
  let at=0
  for(let t=1;t<=4200;t++) {
    move(...(side?[-side,-1]:control(a,route)))
    if(a.arrived && !at) at=t
    if(at && sim.actors.every(p=>!p.joined || p.arrived)) break
  }
  assert(at && a.speed===0)
  assert(sim.actors.every(p=>!p.joined || p.arrived))
  const all=[a,...sim.actors.filter(p=>p.arrived)]
  for(let t=0;t<240;t++) move(1,0)
  for(const p of all) {
    assert(p.speed<1 && !p.queued)
    for(const q of all) if(p!==q) assert(Math.hypot(p.x-q.x,p.y-q.y)>25)
  }
  return {crossings,n:fans(sim.actors).length,at}
}
for(const side of [-1,1]) {
  const {crossings,n}=finish(path(side===-1?-235:440))
  const gate=side===-1?crossings.copper:crossings.quay
  assert.equal(gate.length,n)
  const rate=(n-1)*60/(gate.at(-1)-gate[0])
  assert(rate>(side===-1?1.3:6.4))
  console.log(side===-1?'Copper':'Lantern',n,'through',rate.toFixed(2),'listeners/s')
  finish([],side)
}

// Sweep all three south lanes before crossing. Reserve space for the
// full band and all 36 listeners. Double back once on a separate run.
assert.equal(finish([[0,1490],[-420,1490],[-420,955],[450,955],[440,1490],
  [0,1490],[0,950],[-235,950],[-235,355],[0,355],[0,130]]).n,36)
finish([[0,975],[-235,975],[-235,630],[-235,880],[440,880],[440,400],[0,400],[0,130]])
// A nearly vertical input aimed exactly along Copper's outer edge
// must eventually round the lip instead of approaching it forever.
const edge=finish([[-50.53,1500],[-50.53,830],[-268,830],[-268,520],[-55.76,520],[0,130]])
assert(edge.at*dt<30)

const roam=createCrowd({roam:true})
const {move}=inspect(roam)
move(0,-1)
assert(roam.lead.speed>0 && roam.lead.speed<125)
for(let t=0;t<10;t++) move(0,-1)
assert(Math.abs(roam.lead.speed-125)<1e-6)
for(let t=0;t<8;t++) move(0,0)
assert.equal(roam.lead.speed,0)
const route=path(-235)
for(let t=0;t<1800 && route.length;t++) move(...control(roam.lead,route))
assert(atStage(roam.lead))
for(let t=0;t<140;t++) move(0,1)
assert(!atStage(roam.lead) && !roam.lead.arrived && roam.actors.every(a=>!a.arrived))
console.log('Movement, queue, arrival, reversal and free walk checks passed')


