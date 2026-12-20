import assert from 'node:assert/strict'
import {test} from 'node:test'
import {readFileSync} from 'node:fs'
import {districts, districtAt, outerRoads, interiors, streets, bounds,
        atlasPoint, atlasLines} from '../src/districts.mjs'
import {roads, coreRoads, inside, insideCore, localRoads, walkRoute} from '../src/map.mjs'
import {createCrowd} from '../src/crowd.mjs'

const wick={x:0,y:1650}
const point=({x,y})=>({x,y})
const covers=([l,t,r,b],x,y)=>x>=l && x<=r && y>=t && y<=b
const overlaps=([l,t,r,b],[x,y,u,v])=>Math.min(r,u)>Math.max(l,x) && Math.min(b,v)>Math.max(t,y)
const midpoint=([l,t,r,b])=>({x:(l+r)/2,y:(t+b)/2})

// Validate whole segments independently of the route graph. Consecutive
// turns must stay within the continuous walkable union with a 10-unit buffer.
function checkWalk(a,b) {
  const route=walkRoute(a,b)
  assert.deepEqual(route[0],point(a))
  assert.deepEqual(route.at(-1),point(b))
  for(let i=1;i<route.length;i++) {
    const start=route[i-1], finish=route[i]
    const dx=finish.x-start.x, dy=finish.y-start.y
    const cuts=[0,1]
    for(const [l,t,r,b] of roads) {
      if(dx) cuts.push((l+10-start.x)/dx,(r-10-start.x)/dx)
      if(dy) cuts.push((t+10-start.y)/dy,(b-10-start.y)/dy)
    }
    const times=cuts.filter(v=>v>=0 && v<=1).sort((u,v)=>u-v)
    for(let j=1;j<times.length;j++) {
      const u=(times[j-1]+times[j])/2
      const x=start.x+u*dx, y=start.y+u*dy
      assert(roads.some(([l,t,r,b])=>covers([l+10,t+10,r-10,b-10],x,y)),
             'Unwalkable hint '+JSON.stringify({start,finish,x,y}))
    }
  }
}

test('Every venue, street and interior can be reached and left',()=>{
  assert.equal(districts.length,7)
  assert.equal(new Set(districts.map(d=>d.id)).size,7)
  assert.equal(new Set(interiors.map(d=>d.id)).size,6)
  for(const d of districts) {
    assert.equal(districtAt(d.x,d.y),d)
    checkWalk(wick,d)
    for(const other of districts) if(d!==other) checkWalk(d,other)
  }
  for(const r of roads) {
    const [l,t,right,b]=r
    assert(l>=bounds[0] && t>=bounds[1] && right<=bounds[2] && b<=bounds[3])
    assert(l<right && t<b)
    checkWalk(wick,midpoint(r))
    checkWalk(midpoint(r),wick)
  }
  for(const {id,rect} of interiors) {
    const p=midpoint(rect)
    assert.equal(districtAt(p.x,p.y).id,id)
    assert(streets.some(s=>s.rects.some(r=>overlaps(rect,r))))
  }
  assert.deepEqual(walkRoute(wick,{x:0,y:640}),[])
  assert.deepEqual(walkRoute({x:Infinity,y:640},wick),[])
})

test('A continuous outer walk remains available with the whole central district removed',()=>{
  const reached=new Set([outerRoads[0]])
  for(const rect of reached) {
    for(const r of outerRoads) if(overlaps(rect,r)) reached.add(r)
  }
  assert.equal(reached.size,outerRoads.length)
  for(const {x,y} of districts.slice(1)) {
    assert(!insideCore(x,y))
    assert(outerRoads.some(r=>covers(r,x,y)))
    // A facade needs a clear back wall for the illustration.
    assert(!outerRoads.some(r=>overlaps(r,[x-330,y-420,x+330,y-130])))
  }
  assert.equal(coreRoads.length,8)
  assert(!inside(0,640))
  assert(insideCore(-235,640) && insideCore(440,640))
})

test('Spatial buckets include all road edges and the next step in stable order',()=>{
  for(const [l,t,r,b] of roads) {
    for(const x of [l-128,l,(l+r)/2,r,r+128]) {
      for(const y of [t-128,t,(t+b)/2,b,b+128]) {
        const candidates=localRoads(x,y)
        const expected=roads.filter(([a,c,u,v])=>x>=a-128 && y>=c-128 && x<=u+128 && y<=v+128)
        assert.deepEqual(candidates.filter(road=>expected.includes(road)),expected)
        assert.equal(inside(x,y),roads.some(rect=>covers(rect,x,y)))
      }
    }
  }
})

test('The location marker stays on printed streets and distinguishes the two bridges',()=>{
  const svg=readFileSync(new URL('../art/atlas.svg',import.meta.url),'utf8')
  assert(svg.includes('viewBox="0 0 1680 1200"'))
  assert(!/proposed|future|planned/i.test(svg))
  for(const d of districts) {
    assert(svg.includes(d.name.toUpperCase()))
    assert(svg.includes(d.venue))
  }
  assert.deepEqual(atlasPoint(0,1650),{x:818,y:759})
  assert.equal(atlasPoint(-235,640).x,751)
  assert.equal(atlasPoint(440,640).x,944)
  for(const {name,a,b} of atlasLines) {
    for(const [x,y,u,v] of [a,b]) {
      assert(inside(x,y))
      assert.deepEqual(atlasPoint(x,y),{x:u,y:v},name)
      assert(u>=0 && v>=0 && u<=1680 && v<=1200)
    }
    if(name!=='Low Moon' && (a[2]!==b[2] || a[3]!==b[3])) {
      assert(svg.includes(a.slice(2).join(' ')) && svg.includes(b.slice(2).join(' ')),name)
    }
  }
})

test('At 60 Hz the band can tour the seven anchors and return to Wick Lane',()=>{
  const sim=createCrowd({roam:true,city:true})
  const lead=sim.lead
  for(const destination of [...districts,wick]) {
    const route=walkRoute(lead,destination)
    assert(route.length>=2)
    for(const {x,y} of route.slice(1)) {
      let budget=120+Math.ceil(Math.hypot(x-lead.x,y-lead.y)*.55)
      while(Math.hypot(x-lead.x,y-lead.y)>7 && budget-->0) {
        sim.step(1/60,x-lead.x,y-lead.y)
        assert(inside(lead.x,lead.y))
      }
      assert(budget>0,'Stalled on the way to '+JSON.stringify({x,y,lead}))
    }
    for(const actor of sim.actors) assert(inside(actor.x,actor.y))
    assert(!lead.arrived)
  }
})

