// Night Parade. One frame is: the player's hand, the rules, the sound, the
// street with everybody in it, and the paper on top. All of them share one beat.
// A part that stumbles is reported once and the others carry on.
import {mount} from '../ui/index.mjs'
import {createServer} from '../ui/server.mjs'
import {createGame} from '../game/index.mjs'
import {createThings} from '../world/things.mjs'
import {createCopper} from '../world/copper.mjs'
import {createBeat} from './clock.mjs'
import {createView,person} from './view.mjs'
import {createTalk} from './street-talk.mjs'
import {createDeliveries} from './deliveries.mjs'

const STEP=1/120, RATE=112/60
const doc=document.documentElement, root=document.getElementById('paper')
let canvas=document.getElementById('street')
// Let the still picture of the street reach the screen before the work begins.
await Promise.race([document.getElementById('still')?.decode().catch(()=>{}),new Promise(r=>setTimeout(r,1200))])
await new Promise(r=>document.hidden?r():requestAnimationFrame(()=>setTimeout(r)))

const told=new Set()
function run(name,f) { try { return f() } catch(e) { if(!told.has(name)) { told.add(name); console.error(name+' failed',e) } } }
const part=async(name,load)=>{ try { return await load() } catch(e) { console.error(name+' did not load',e); return null } }

const game=createGame(), server=createServer(), talk=createTalk(server)
let world=null, things=null, cast=null, sound=null, singing=null
const beat=createBeat(()=>sound), view=createView()
// The title can be read and pressed while the street is still being built.
const ui=mount(root,{game,server})
const deliveries=createDeliveries({server,game,arrived:item=>item&&ui.notice({kind:'seal',stock:'mint',title:item.name+' has arrived',detail:'It hangs on the rail in your wardrobe.',life:6500,action:{label:'Try it on',run:()=>ui.open('wardrobe',{item:item.id})}})})

// ---- The street
async function build() {
  const [w,c,bend,palette]=await Promise.all([part('World',()=>import('../world/index.mjs')),part('Cast',()=>import('../cast/index.mjs')),import('../world/bend.mjs'),import('../world/palette.mjs')])
  let next
  try { next=w.createWorld(canvas,{houses:game.houses,lamps:game.lamps}) } catch(e) { console.error(e); ui.open('trouble',{code:'webgl'}); return }
  cast??=run('Cast',()=>c?.createCast({bendMaterial:bend.bendMaterial,palette}))??null
  if(cast) next.setCast(cast)
  const corners=createThings(next), bridge=createCopper(next)
  things={update(s,f) { corners.update(s,f); bridge.update(s,f) }}
  next.resize(innerWidth,innerHeight,devicePixelRatio||1)
  next.serenade=song=>{ singing=song }
  const lead=(ui.show?.game??game).state.lead
  // The graphics card gets its programs ready while the houses are being built,
  // so the first picture does not wait for them one by one.
  const city=next.prepare(lead.x,lead.y), state=view.look((ui.show?.game??game).state)
  await new Promise(r=>setTimeout(r,60))
  const compile=groups=>next.warm(groups).catch(e=>console.warn('Programs will be made on the way',e))
  const people=cast&&Promise.race([cast.ready,new Promise(r=>setTimeout(r,4000))]).then(()=>{ cast.update(state,{dt:.016,beat:0,t:0,camera:next.camera}); return compile([cast.root]) })
  await Promise.all([city,compile(),people])
  world=next; ui.attach({world,cast})
  requestAnimationFrame(()=>requestAnimationFrame(()=>doc.classList.add('has-world')))
  canvas.addEventListener('webglcontextlost',lost,{once:true})
}
// A lost picture is drawn again on a new canvas. The night itself is not touched.
let losses=0
async function lost(e) {
  e.preventDefault(); game.persist(); world=null
  if(++losses>3) { ui.open('trouble',{code:'lost'}); return }
  const fresh=canvas.cloneNode(); canvas.replaceWith(fresh); canvas=fresh
  doc.classList.remove('has-world')
  await new Promise(r=>setTimeout(r,400))
  await build()
}
ui.ready=build()
addEventListener('resize',()=>world?.resize(innerWidth,innerHeight,devicePixelRatio||1))

// ---- The sound. Browsers only allow it after the first touch or key.
part('Sound',()=>import('../sound/index.mjs')).then(m=>{ sound=run('Sound',()=>m?.createSound({houses:game.houses,lamps:game.lamps}))??null; ui.attach({sound}); sound?.unlock(); if(asked) wake() }) // opening the speaker early keeps the first key quick
let asked=false
function wake() { asked=true; if(!sound) return; sound.unlock(); sound.start(); removeEventListener('pointerdown',wake,true); removeEventListener('keydown',wake,true) }
addEventListener('pointerdown',wake,true); addEventListener('keydown',wake,true)

// ---- Stopping and going on
ui.onpause=()=>{ settle() }
// The music plays on behind a page of the journal. It stops with the band, and
// a show on a stage always waits in full.
function settle() {
  const still=ui.screen==='pause'||ui.screen==='trouble'||ui.paused&&!!game.state.set
  if(still===settle.was) return
  settle.was=still; beat.hold(still)
  still?sound?.suspend():sound?.resume()
}
settle.was=false
document.addEventListener('visibilitychange',()=>{
  if(!document.hidden) return
  game.persist()
  if(!ui.paused&&!ui.show) ui.open('pause')
})
addEventListener('pagehide',()=>game.persist())

// ---- The camera follows what matters now
let shot=null
function direct(s) {
  const want=s.set?'stage':s.talk&&person(s,s.talk.who)?'talk':null
  if(want===shot) return
  shot=want; world.shot(want,want==='talk'?1.1:1.5)
}
// Nobody stands between the lens and two people talking.
function clearView(s) {
  const eye=world.camera.position, a=s.lead, b=s.talkAt, mx=(a.x+b.x)/2-eye.x, my=(a.y+b.y)/2-eye.z, far=Math.hypot(mx,my)||1
  const open=p=>{ if(p===b) return true; const x=p.x-eye.x, y=p.y-eye.z, along=(x*mx+y*my)/far, side=Math.abs(x*my-y*mx)/far; return along<0||along>far-8||side>70+along*.45 }
  s.crowd=s.crowd.filter(open); s.band=s.band.filter(open)
}
// A ride on the tram: the lights go out on one stop and come up on another.
const dark=document.createElement('div'); dark.id='blink'; dark.setAttribute('aria-hidden','true'); document.body.append(dark)
function blink() { dark.classList.remove('on'); void dark.offsetWidth; dark.classList.add('on') }

// ---- The frame
let last=performance.now(), t=0, rest=0, night=game, window_=null, seenBeat=0, sunk=false
// On a fast screen every second picture is skipped, which keeps the pace even.
let beats=[], every=1, tick=0, covered=0
function rate(now) {
  if(!beats) return
  beats.push(now); if(beats.length<50) return
  const d=beats.slice(1).map((v,i)=>v-beats[i]).sort((a,b)=>a-b)[10]; every=Math.max(1,Math.floor(13.4/Math.max(4,d))); beats=null
}
const seeThrough=['street','title','wardrobe','window']
function frame(now) {
  requestAnimationFrame(frame)
  rate(now); if(every>1&&++tick%every) return
  const dt=Math.min(.1,Math.max(0,(now-last)/1000)); last=now; t+=dt
  run('Pause',settle)
  const b=beat.read(dt)
  const hand=ui.read(dt,{heading:world?.heading??0,beat:b})

  // Behind the title and a gift link another night is playing.
  let show=ui.show
  if(!show&&ui.screen==='window') show=window_
  else if(ui.screen!=='window'&&window_) window_=null
  if(ui.screen==='window'&&!window_&&!loading) { loading=import('./window-night.mjs').then(m=>{ window_=m.createWindowNight() }).catch(e=>console.error(e)).finally(()=>{ loading=null }) }
  const other=show?.game??game
  if(other!==night) { night=other; view.clear(); rest=0; shot=null; if(world) { const l=other.state.lead; world.yaw=Math.atan2(l.dx,-l.dy) } }

  let at=1
  if(show) run('Title',()=>show.step(dt,b))
  else if(!ui.paused) run('Rules',()=>{
    rest+=dt
    const steps=Math.floor(rest/STEP+1e-6), span=b-seenBeat
    for(let i=1;i<=steps;i++) { view.before(game.state); game.step(STEP,{...hand.move,beat:span>0&&span<2?seenBeat+span*i/steps:b}) }
    rest=Math.max(0,rest-steps*STEP); at=rest/STEP
    if(steps) seenBeat=b
  })
  if(show||ui.paused) seenBeat=b

  const events=night.drain(), s=view.look(night.state,at,show?.window?{window:show.window}:null)
  const deep=sunk; sunk=(night.state.lead.z??0)<-20
  for(const e of events) {
    if(e.type==='talk') talk(e,game)
    if(e.type==='tram'||e.type==='bridge'&&e.state==='down'&&deep) { blink(); view.clear() }
  }
  if(sound) run('Sound',()=>{ for(const e of events) sound.event(e); sound.update(s,{yaw:world?.heading??0}) })
  // Behind a full sheet of paper nobody sees the street, so it is not painted.
  covered=seeThrough.includes(ui.screen)?0:covered+dt
  if(world&&covered<.6) run('Street',()=>{
    if(!show&&!ui.paused) direct(s)
    if(cast) for(const e of events) cast.event(e)
    // A bridge giving way is seen from higher up, with both banks in the picture.
    const giving=!show&&s.bridge?.state==='breaking'&&Math.hypot(s.lead.x-s.bridge.x,s.lead.y-675)<420
    if(!ui.paused) world.setView(giving?{...hand.view,zoom:Math.max(.8,hand.view.zoom),pitch:Math.max(.42,hand.view.pitch)}:hand.view)
    if(shot==='talk'&&s.talkAt) clearView(s)
    run('Things',()=>things?.update(s,{dt,beat:b,t,reduced:ui.settings.still}))
    world.render(s,{dt,beat:b,t,reduced:ui.settings.still,events})
  })
  run('Paper',()=>ui.update(show?game.state:s,show?[]:events,{dt,beat:b,t}))
}
let loading=null
requestAnimationFrame(frame)
deliveries.look()
Object.assign(globalThis,{parade:{ui,game,beat,get world() { return world },get cast() { return cast },get sound() { return sound },get song() { return singing }}})
