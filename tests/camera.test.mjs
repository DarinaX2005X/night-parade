import test from 'node:test'
import assert from 'node:assert/strict'
import {createCamera, createInput} from '../src/camera.mjs'
import {createCrowd} from '../src/crowd.mjs'

const sizes = [[1440,900], [1280,720], [1024,768], [768,1024],
  [390,844], [320,568], [844,390], [640,320]]

function frame(camera, args) {
  const {width, height} = args
  const {x, y, zoom} = camera.update(args)
  assert.ok(x - width / (2 * zoom) >= -1600.001 && x + width / (2 * zoom) <= 1600.001)
  assert.ok(y - height / (2 * zoom) >= -800.001 && y + height / (2 * zoom) <= 2600.001)
  const sx = u => (u - x) * zoom + width / 2
  const sy = v => (v - y) * zoom + height / 2
  return {sx, sy, zoom}
}

for (const depth of [false,true]) test('Launch, fork and stage clearance, depth=' + depth, () => {
  for (const [width,height] of sizes) for (const reduced of [false,true]) {
    const c = createCamera({depth})
    const args = {width, height, reduced, dt: 1/30}
    const lead = {x:0, y:1650, dx:0, dy:-1, speed:0}
    const home = frame(c, {...args, lead})
    assert.ok(home.sy(1370 - 70) >= 76 && home.sy(1650 + 15) < height)
    lead.speed = 125
    for (let i=0; i<144; i++) {
      lead.y -= lead.speed * args.dt
      const f = frame(c, {...args, lead})
      if (reduced) assert.equal(f.zoom, home.zoom)
      if (lead.y < 1180) {
        assert.ok(f.sx(-235 - 45) > 0 && f.sx(430 + 45) < width)
        assert.ok(f.sy(975 - 85) > 76 && f.sy(1060 + 18) < height)
        assert.ok(78 * f.zoom >= 30)
      }
    }
    for (const x of [-210,210]) {
      const stage = frame(c, {...args, lead:{x,y:255}, phase:'finale', dt:3})
      assert.ok(stage.sx(-300) > 0 && stage.sx(300) < width)
      assert.ok(stage.sy(-115) > 76 && stage.sy(380) < height - 70)
    }
  }
})

test('direction and local group affect framing, legacy queues do not', () => {
  const lead = {x:440,y:700,dx:1,dy:0,speed:125}
  const view = actors => createCamera().update({lead,actors,width:1280,height:720})
  const solo = view([])
  assert.ok(solo.x > lead.x)
  assert.deepEqual(view([{x:-220,y:770,joined:true}, {x:420,y:890,joined:false}]),solo)
  const group = view(Array.from({length:8}, (_,i)=>({x:400,y:900+i*8,joined:true})))
  assert.ok(group.zoom < solo.zoom && group.y > solo.y)
  const miss = frame(createCamera(),{lead,width:390,height:844,phase:'finale'})
  assert.ok(Math.abs(miss.sx(lead.x) - 195) < 100)
})

for (const [name,street,y] of [['Copper Bridge',-235,975], ['Lantern Quay',430,1050]]) {
  test(name + ' with real crowd, 60 Hz physics, 20 Hz camera', () => {
    const {lead,actors,step} = createCrowd()
    const views = sizes.flatMap(([width,height])=>[false,true].map(depth=>({width,height,camera:createCamera({depth})})))
    const route = [[0,y],[street,y],[street,350],[0,350],[0,220]]
    for (let i=0; i<1500 && !lead.arrived; i++) {
      const [u,v] = route[0]
      const d = Math.hypot(u-lead.x,v-lead.y)
      if (d<8) route.shift()
      step(1/60,(u-lead.x)/d,(v-lead.y)/d)
      if (i%3 !== 0) continue
      for (const {width,height,camera} of views) {
        const f = frame(camera,{width,height,lead,actors,dt:1/20})
        assert.ok(f.sx(lead.x-32)>0 && f.sx(lead.x+32)<width)
        assert.ok(f.sy(lead.y-100)>76 && f.sy(lead.y+15)<height)
        if (lead.y>=660) {
          const joined = actors.filter(a=>a.joined)
          const visible = joined.filter(a=>f.sx(a.x-15)>0 && f.sx(a.x+15)<width &&
            f.sy(a.y-45)>76 && f.sy(a.y)<height)
          assert.ok(visible.length >= .7 * joined.length)
        }
      }
    }
    assert.ok(lead.arrived)
  })

  test(name + ' pan through fork, full stop and north bank turns, 60 Hz', t => {
    const {lead,actors,step} = createCrowd()
    const route = [[0,y],[street,y],[street,685],[street,350],[0,350],[0,220]]
    const views = [[390,844],[320,568],[1280,720],[844,390]]
      .flatMap(([width,height])=>[false,true].map(depth=>({
        width,height,depth,camera:createCamera({depth}),fork:0,brake:0,turn:0,lens:0
      })))
    let stop = 0
    for (let i=0; i<1700 && !lead.arrived; i++) {
      const [u,v] = route[0]
      const d = Math.hypot(u-lead.x,v-lead.y)
      if (d<8) {
        route.shift()
        if (v===685) stop = 70
      }
      if (stop>0) {
        step(1/60)
        stop--
      } else step(1/60,(u-lead.x)/d,(v-lead.y)/d)
      for (const view of views) {
        const {width,height,camera,last,pan} = view
        const shot = camera.update({lead,actors,width,height,dt:1/60})
        if (last) {
          const dx = (last.x-shot.x)*shot.zoom
          const dy = (last.y-shot.y)*shot.zoom
          const lens = Math.log(shot.zoom/last.zoom)
          if (pan) {
            const change = Math.hypot(dx-pan.dx,dy-pan.dy)
            if (lead.y>810 && lead.y<1230) view.fork = Math.max(view.fork,change)
            if (stop>0) view.brake = Math.max(view.brake,change)
            if (lead.y<470) view.turn = Math.max(view.turn,change)
            view.lens = Math.max(view.lens,Math.abs(lens-pan.lens))
          }
          view.pan = {dx,dy,lens}
        }
        view.last = shot
      }
    }
    assert.ok(lead.arrived)
    for (let i=0; i<views.length; i+=2) {
      const original = views[i], depth = views[i+1]
      const values = []
      for (const key of ['fork','brake','turn','lens']) {
        assert.ok(depth[key] < .65 * original[key],key + ' at width ' + depth.width)
        values.push(key + ' ' + original[key].toFixed(5) + ' to ' + depth[key].toFixed(5))
      }
      t.diagnostic(depth.width + 'x' + depth.height + ' ' + values.join(', '))
    }
  })
}

function stopProbe(camera, width, height, simulated) {
  const {lead,actors,step} = createCrowd()
  if (!simulated) lead.y = 975
  const tick = (dx=0, dy=0, dt=1/60) => {
    if (simulated) step(dt,dx,dy)
    else {
      if (dx || dy) Object.assign(lead,{dx,dy})
      lead.speed = Math.hypot(dx,dy)*125
      lead.x += dx*125*dt
      lead.y += dy*125*dt
    }
    const f = frame(camera,{width,height,lead,actors:simulated ? actors : [],dt})
    return {x:f.sx(lead.x), y:f.sy(lead.y)}
  }
  let p = tick()
  const settle = () => {
    for (let i=0; i<60; i++) p = tick()
  }
  const brake = () => {
    if (simulated) for (let i=0; i<12 && lead.speed>0; i++) p = tick()
    const stop = p
    let drift = 0
    for (let i=0; i<15; i++) {
      // Once stopped, hold the exact pose for a final fractional camera frame.
      if (i===14) {
        const f = frame(camera,{width,height,lead:{...lead,speed:0},
          actors:simulated ? actors : [],dt:.24-14/60})
        p = {x:f.sx(lead.x),y:f.sy(lead.y)}
      } else p = tick()
      drift = Math.max(drift,Math.hypot(p.x-stop.x,p.y-stop.y))
    }
    return drift
  }
  if (simulated) {
    for (let i=0; i<400 && lead.y>981; i++) p=tick(0,-1)
    settle()
  }
  const start = p.x
  let min = start, recoil = 0
  for (let i=0; i<125 && (simulated ? lead.x>-219 : i<108); i++) {
    p = tick(-1)
    min = Math.min(min,p.x)
    recoil = Math.max(recoil,p.x-min)
  }
  const leftDrift = brake(), left = p.x
  assert.ok(Math.abs(lead.x+225)<2 && Math.abs(lead.y-975)<2)
  settle()
  for (let i=0; i<110 && (simulated ? lead.y>786 : i<93); i++) p=tick(0,-1)
  if (!simulated) p=tick(0,-1,.01)
  const northDrift = brake()
  assert.ok(Math.abs(lead.y-780)<2)
  return {start,left,recoil,leftDrift,northDrift}
}

test('west to x −225, north to y 780, 240 ms after both stops', t => {
  for (const [width,height] of [[390,844],[320,568],[1280,720]]) {
    for (const simulated of [true,false]) {
      const probe = stopProbe(createCamera({depth:true}),width,height,simulated)
      t.diagnostic([width,simulated ? 'crowd' : 'abrupt',JSON.stringify(probe)].join(' '))
      assert.ok(probe.left < probe.start-20)
      assert.ok(probe.recoil<1)
      assert.ok(Math.max(probe.leftDrift,probe.northDrift) < (simulated ? 2 : 4))
    }
  }
})

test('input normalizes diagonals, handles capture loss and clears held state', t => {
  const canvas = new EventTarget()
  const win = new EventTarget()
  globalThis.window = win
  t.after(()=>{ delete globalThis.window })
  let captured = null
  Object.assign(canvas, {
    style: {touchAction:'auto'},
    getBoundingClientRect: ()=>({left:80,top:20,width:390,height:844}),
    setPointerCapture: id=>{ captured=id },
    hasPointerCapture: id=>captured===id,
    releasePointerCapture: ()=>{ captured=null }
  })
  const {read, clear, destroy} = createInput(canvas)
  const key = (code,key,repeat=false) =>
    win.dispatchEvent(Object.assign(new Event('keydown'),{code,key,repeat}))
  const pointer = (type,clientX,clientY,pointerId=1) =>
    canvas.dispatchEvent(Object.assign(new Event(type),{clientX,clientY,pointerId,button:0}))
  const idle = {ix:0,iy:0,stick:null}
  key('KeyW','ц')
  key('ArrowRight')
  assert.ok(Math.abs(read().ix - Math.SQRT1_2) < 1e-8 && read().iy===-read().ix)
  win.dispatchEvent(new Event('blur'))
  key('KeyW','ц',true)
  assert.deepEqual(read(),idle)
  key('Unidentified','Ф')
  assert.equal(read().ix,-1)
  clear()
  pointer('pointerdown',150,400)
  pointer('pointermove',153,400)
  assert.equal(read().ix,0)
  pointer('pointermove',169,400)
  assert.equal(read().ix,.5)
  pointer('pointermove',155,360)
  assert.equal(read().ix,0)
  assert.equal(read().iy,-1)
  pointer('pointermove',350,400)
  assert.deepEqual(read(),{ix:1,iy:0,stick:{x:226,y:380,dx:44,dy:0}})
  pointer('pointerup',350,400,2)
  assert.equal(read().ix,1)
  pointer('pointermove',262,400)
  assert.equal(read().ix,-1)
  pointer('lostpointercapture')
  assert.deepEqual(read(),idle)
  pointer('pointerdown',130,260)
  pointer('pointercancel')
  assert.deepEqual(read(),idle)
  pointer('pointerdown',180,280)
  destroy()
  assert.equal(captured,null)
  assert.equal(canvas.style.touchAction,'auto')
  key('KeyS')
  assert.deepEqual(read(),idle)
})
