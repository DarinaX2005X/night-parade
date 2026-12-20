import test from 'node:test'
import assert from 'node:assert/strict'
import {createLens} from '../src/lens.mjs'
import {members} from '../src/map.mjs'
import {districts} from '../src/districts.mjs'

const sizes = [[1280,720],[1050,680],[390,844],[320,568],[844,390]]
const close = (a,b) => assert.ok(Math.abs(a-b)<1e-7, a+' vs '+b)
const home = {x:0,y:1650}

test('a full orbit keeps Mara framed, with continuous camera-relative axes',()=>{
  const camera = createLens()
  for (const [w,h] of sizes) {
    for (const lead of [home,{x:0,y:1050},...districts]) {
      for (let i=-6; i<=102; i++) {
        const yaw=i*Math.PI/48
        const l=camera.update({lead,w,h,yaw})
        close(l.yaw,yaw)
        const feet = l.project(lead.x,lead.y)
        const head = l.project(lead.x,lead.y,78)
        close(feet.x,w*.5)
        close(feet.y,h*.72)
        close(head.x,feet.x)
        assert.ok(feet.y-head.y>=.18*h && feet.y-head.y<=.25*h)
        const ahead=l.project(lead.x+125*l.forward.x,lead.y+125*l.forward.y)
        const side=l.project(lead.x+50*l.right.x,lead.y+50*l.right.y)
        close(ahead.d,feet.d+125)
        close(ahead.x,feet.x)
        assert.ok(ahead.y < feet.y && ahead.k < feet.k)
        close(side.d,feet.d)
        close(side.x,feet.x+50*feet.k)
      }
    }
  }
})

test('north and east controls agree with the street and preserve signed depth',()=>{
  const camera=createLens()
  const view=yaw=>camera.update({lead:home,w:390,h:844,yaw})
  const north=view(0), east=view(Math.PI/2)
  close(north.forward.y,-1)
  close(north.right.x,1)
  close(east.forward.x,1)
  close(east.right.y,1)
  for (const l of [north,east]) {
    for (const d of [-40,0,4,l.near,l.far,2*l.far]) {
      const p=l.project(l.x+d*l.forward.x,l.y+d*l.forward.y,l.height)
      close(p.d,d)
      close(p.k,l.focal/Math.max(l.near,d))
      close(p.y,l.horizon)
      close(p.x,l.w/2)
      assert.ok(Number.isFinite(p.x) && Number.isFinite(p.y))
    }
  }
})

test('forward movement brings the bass closer, and the market opens before the turn',()=>{
  for (const [w,h] of sizes) {
    const camera=createLens()
    const view=(y,reduced=false)=>camera.update({lead:{x:0,y},w,h,reduced})
    const a=view(1650), b=view(1540), fork=view(1180)
    const bass=members.find(p=>p.kind==='bass')
    assert.ok(a.project(bass.x,bass.y,70).y < a.project(0,1650,78).y)
    assert.ok(b.project(bass.x,bass.y).y > a.project(bass.x,bass.y).y)
    assert.ok(fork.focal < a.focal && fork.height > a.height)
    const left=fork.project(-235,820), right=fork.project(440,820)
    assert.ok(left.x>=0 && left.x<w/2 && right.x>w/2)
    if (w>h) {
      assert.ok(right.x<w)
      for (const a of members.slice(1)) {
        const point=fork.project(a.x,a.y)
        assert.ok(point.x>0 && point.x<w)
      }
    } else assert.ok(right.x>w, 'portrait needs an eastward cue at the fork')
    close(view(1650,true).focal,view(1180,true).focal)
    close(view(1650,true).height,view(1180,true).height)
  }
})

test('camera stops without recoil or zoom changes from the beat or crowd',()=>{
  const camera=createLens()
  const lead={x:-225,y:975,speed:125}
  const args={lead,w:390,h:844,yaw:-Math.PI/2}
  const moving=camera.update({...args,dt:1/60,beat:.9})
  lead.speed=0
  for (const dt of [0,1/120,1/30,.24,1]) {
    const stop=camera.update({...args,actors:[{x:20,y:900}],dt,beat:2,fast:true})
    assert.deepEqual(stop.project(-235,775),moving.project(-235,775))
  }
})
