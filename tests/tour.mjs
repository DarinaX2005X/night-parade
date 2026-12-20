import test from 'node:test'
import assert from 'node:assert/strict'
import {createTour,requests} from '../src/tour.mjs'
import {createCompany} from '../src/company.mjs'
import {districts} from '../src/districts.mjs'
import {inside,walkRoute} from '../src/map.mjs'
import {createCrowd} from '../src/crowd.mjs'

const dt=1/60
function cache(){
  const records=new Map()
  return {getItem:k=>records.get(k),setItem:(k,s)=>records.set(k,s)}
}
function group(){
  const lead={x:0,y:1650,speed:0}
  const players=['bass','brass','keys'].map(kind=>({kind,joined:true}))
  const followers=Array.from({length:16},()=>({joined:true}))
  const g={lead,players,followers,count:16}
  return {g,visit(t,p,seconds=0) {
    for(const a of [lead,...players,...followers])Object.assign(a,{x:p.x,y:p.y})
    for(let i=0;i<=seconds*60;i++)t.update(g,dt)
  }}
}

test('Every shift has a legal sequence of street calls and physical doors',()=>{
  const store=cache()
  for(let shift=0;shift<3;shift++)for(const d of districts){
    const {visit}=group()
    const t=createTour({storage:store,saveKey:d.id+shift})
    for(let n=0;n<shift;n++){
      const venue=districts.filter(other=>other!==d)[n]
      assert.ok(t.select(venue.id))
      for(const p of requests(venue.id,n))visit(t,p,8)
      visit(t,venue)
      assert.ok(t.perform('keys'))
      t.resume()
    }
    assert.equal(t.shift,shift)
    assert.ok(t.select(d.id))
    visit(t,d)
    if(requests(d.id,shift).length)assert.equal(t.perform('drum'),false)
    let start={x:0,y:1650}
    for(const p of [...requests(d.id,shift),d]){
      assert.ok(inside(p.x,p.y))
      const trajectory=walkRoute(start,p)
      assert.ok(trajectory.length>1)
      assert.deepEqual(trajectory.at(-1),{x:p.x,y:p.y})
      visit(t,p,8)
      start=p
    }
    assert.equal(t.perform('bass'),true,d.venue)
    assert.equal(t.lastShow.venue,d.id)
    assert.equal(t.perform('bass'),false)
    t.destroy()
  }
})

test('Reload, optional costs, reserved crew, repeated curtain and a new sleeve',()=>{
  const storage=cache(),outfits=[]
  const opts={storage,onCostume:v=>outfits.push(v)}
  const {g,visit}=group()
  let t=createTour(opts)
  t.wear('stage')
  assert.equal(t.prepare('chart'),false)
  visit(t,districts[0])
  for(const a of g.followers.slice(2))a.queued=true
  assert.equal(t.perform('drum'),false)
  g.followers[2].queued=false
  assert.ok(t.perform('drum'))
  assert.equal(t.career.marks,4)
  assert.equal(t.perform('drum'),false)
  t.resume()
  assert.equal(t.select('moon'),false)
  t.select('rain')
  assert.ok(t.prepare('cart'))
  assert.equal(t.prepare('chart'),false)
  t.destroy()
  t=createTour(opts)
  assert.deepEqual(outfits,['stage','stage'])
  assert.equal(t.career.cart,true)
  for(const a of g.followers)a.queued=false
  visit(t,districts[5])
  assert.ok(t.perform('keys'))
  assert.equal(t.career.marks,8)
  t.resume()
  t.select('glass')
  t.prepare('cart')
  t.prepare('chart')
  visit(t,districts[1])
  assert.ok(t.perform('brass'))
  assert.equal(t.lastShow.letter,'brass')
  assert.ok(t.lastShow.rehearsal)
  assert.equal(t.career.marks,10)
  assert.equal(t.shift,0)
  assert.deepEqual(t.career.sleeve.map(e=>e.venue),['moon','rain','glass'])
  t.resume()
  assert.ok(t.select('moon'))
})

test('Inez asks, Sol agrees, stage choice and consequences survive reload',()=>{
  for(const opener of ['brass','keys']){
    const storage=cache(),talk=[],shows=[]
    const prev=globalThis.localStorage
    globalThis.localStorage=storage
    try {
      const opts={storage,chapter:true,onTalk:k=>talk.push(k),onShow:s=>shows.push(s)}
      let company=createCompany({chapter:true}),t=createTour({...opts,company})
      const {g,visit}=group()
      visit(t,districts[0])
      assert.deepEqual(talk,['brass'])
      assert.equal(t.perform(opener),false)
      assert.ok(company.act('brass','promise').ok)
      t.update(g,dt)
      assert.deepEqual(talk,['brass','keys'])
      t.destroy()
      company=createCompany({chapter:true})
      t=createTour({...opts,company})
      assert.ok(company.snapshot().promise)
      assert.ok(company.act('keys','invite').ok)
      visit(t,districts[0])
      assert.equal(t.perform('drum'),false)
      assert.ok(t.perform(opener))
      assert.equal(t.lastShow.kept,opener==='brass')
      assert.equal(shows.length,1)
      assert.equal(t.lastShow.duet,opener==='brass')
      t.destroy()
      company=createCompany({chapter:true})
      t=createTour({...opts,company})
      assert.equal(t.completed,true)
      assert.equal(t.career.marks,0)
      assert.equal(t.perform(opener),false)
      assert.ok(t.replay())
      assert.equal(t.completed,false)
      assert.equal(company.snapshot().memory.brass,opener==='brass'?'duet':'broken')
    } finally {
      if(prev===undefined)delete globalThis.localStorage
      else globalThis.localStorage=prev
    }
  }
})

test('Street guide and live walkers finish three shows without teleporting',()=>{
  const storage=cache()
  const t=createTour({storage})
  const {lead,actors,step}=createCrowd({city:true,roam:true})
  const g={lead,players:actors.filter(a=>a.kind!=='fan'),followers:actors.filter(a=>a.kind==='fan')}
  function tick(ix,iy){
    step(dt,ix,iy)
    g.count=g.followers.filter(a=>a.joined).length
    t.update(g,dt)
  }
  for(const id of ['moon','glass','rail']){
    t.select(id)
    const d=districts.find(v=>v.id===id)
    for(const p of [...requests(id,t.shift),d]){
      const path=walkRoute(lead,p)
      for(const point of path.slice(1)){
        for(let i=0;i<5000;i++){
          const dx=point.x-lead.x,dy=point.y-lead.y,len=Math.hypot(dx,dy)
          if(len<6)break
          tick(dx/len,dy/len)
          if(i===4999)assert.fail('Stuck on '+JSON.stringify(point))
        }
      }
      for(let i=0;i<480;i++)tick(0,0)
    }
    assert.ok(t.perform('drum'),id+' · '+t.task+' · '+t.progress)
    t.resume()
  }
  assert.equal(t.career.night,2)
  t.destroy()
  const next=createTour({storage})
  assert.deepEqual(next.career.friends,['glass','rail'])
  assert.ok(next.select('glass'))
  assert.ok(next.prepare('cart'))
  group().visit(next,districts[1])
  assert.ok(next.perform('keys'))
  assert.equal(next.lastShow.net,7,'crew returns free after meeting on foot')
})

test('A cart shortcut alone earns no crew discount, and a queue stalls a rally',()=>{
  const {g,visit}=group()
  const t=createTour({storage:cache()})
  visit(t,districts[0])
  assert.ok(t.perform('drum'))
  t.resume()
  t.select('rope')
  for(const a of g.followers.slice(4))a.queued=true
  visit(t,requests('rope',1)[0],2)
  assert.equal(t.career.leg,0)
  g.followers[4].queued=false
  visit(t,requests('rope',1)[0],2)
  assert.equal(t.career.leg,1)
  t.prepare('cart')
  visit(t,districts[6])
  assert.ok(t.perform('bass'))
  assert.equal(t.lastShow.net,1)
  assert.deepEqual(t.career.friends,[])
})

test('The chapter guide reaches both musicians before the show with live consent gates',()=>{
  const company=createCompany({chapter:true})
  const {lead,actors,step}=createCrowd({city:true,roam:true,canJoin:company.canJoin})
  const g={lead,players:actors.filter(a=>a.kind!=='fan'),followers:actors.filter(a=>a.kind==='fan')}
  const prompts=[]
  const tour=createTour({storage:cache(),chapter:true,company,onTalk(kind){
    prompts.push(kind)
    assert.ok(company.act(kind,kind==='brass'?'promise':'invite').ok)
  }})
  for(let tick=0;tick<3000;tick++){
    tour.update(g,dt)
    const point=tour.waypoint
    const dx=point.x-lead.x,dy=point.y-lead.y,len=Math.hypot(dx,dy)
    if(len<6)step(dt,0,0)
    else step(dt,dx/len,dy/len)
    if(lead.speed<10 && tour.perform('brass'))break
  }
  assert.deepEqual(prompts,['brass','keys'])
  assert.ok(tour.completed,tour.task)
  assert.ok(tour.lastShow.kept && tour.lastShow.duet)
})

test('An agreed crossing steers the guide without removing the alternative',()=>{
  const company=createCompany()
  const tour=createTour({company,storage:cache()})
  const {g}=group()
  g.lead={x:0,y:985,speed:0}
  for(const [voice,side,x] of [['bass','copper',-235],['keys','quay',440]]){
    assert(company.act(voice,'invite').ok)
    assert(company.act(voice,side).ok)
    tour.update(g,.2)
    assert(tour.guide.some(point=>point.y===680&&point.x===x))
    assert(inside(-235,680)&&inside(440,680))
  }
})
