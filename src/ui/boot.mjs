// Starts Night Parade: builds the modules, hands them to each other and runs
// the frame. Anything that fails to arrive is left out, and the rest goes on.
import {mount} from './index.mjs'

const canvas=document.getElementById('street'), root=document.getElementById('paper'), doc=document.documentElement
const optional=async path=>{ try { return await import(path) } catch(e) { console.warn('Going on without '+path,e); return null } }

async function start() {
  const {createGame}=await import('../game/index.mjs')
  const game=createGame()
  let world=null, cast=null, sound=null
  // The title can be read and pressed while the street is still being built.
  const ui=mount(root,{game})
  const size=()=>world?.resize(innerWidth,innerHeight,devicePixelRatio||1)
  addEventListener('resize',size)
  optional('../sound/index.mjs').then(m=>{ sound=m?.createSound?.({houses:game.houses,lamps:game.lamps})??null; ui.attach({sound}) })
  const building=(async()=>{
    const quality=(()=>{ try { return localStorage.getItem('parade.quality')??'auto' } catch { return 'auto' } })()
    let next
    try {
      const [{createWorld},castModule]=await Promise.all([import('../world/index.mjs'),optional('../cast/index.mjs')])
      next=createWorld(canvas,{houses:game.houses,lamps:game.lamps,quality})
      if(castModule?.createCast) {
        const [{bendMaterial},palette]=await Promise.all([import('../world/bend.mjs'),import('../world/palette.mjs')])
        cast=castModule.createCast({bendMaterial,palette}); next.setCast(cast)
      }
    } catch(e) { console.error(e); ui.open('trouble',{code:'webgl'}); return }
    next.resize(innerWidth,innerHeight,devicePixelRatio||1)
    const lead=(ui.show?.game??game).state.lead
    await next.prepare?.(lead.x,lead.y)
    world=next; ui.attach({world,cast})
    requestAnimationFrame(()=>requestAnimationFrame(()=>doc.classList.add('has-world')))
  })()
  ui.ready=building
  canvas.addEventListener('webglcontextlost',e=>{ e.preventDefault(); ui.open('trouble',{code:'lost'}) })
  // Browsers only let a page make sound after the first touch or key.
  const wake=()=>{ if(!sound) return; sound.unlock(); sound.start(); removeEventListener('pointerdown',wake,true); removeEventListener('keydown',wake,true) }
  addEventListener('pointerdown',wake,true); addEventListener('keydown',wake,true)
  addEventListener('pagehide',()=>game.persist())

  // One part stumbling must not stop the others, or the frame.
  const told=new Set()
  const run=(name,f)=>{ try { return f() } catch(e) { if(!told.has(name)) { told.add(name); console.error(name+' failed',e) } } }
  let last=performance.now(), t=0, silent=0
  function frame(now) {
    requestAnimationFrame(frame)
    const dt=Math.min(.1,Math.max(0,(now-last)/1000)); last=now; t+=dt; silent+=dt*112/60
    const heard=sound?.beat?.(), beat=Number.isFinite(heard)&&heard>0?heard:silent
    // Behind the title and the landing page a second, borrowed night is playing.
    const show=ui.show, night=show?.game??game
    const hand=ui.read(dt,{heading:world?.heading??0,beat})
    if(show) run('Title',()=>show.step(dt,beat))
    else if(!ui.paused) run('Rules',()=>game.step(dt,{...hand.move,beat}))
    const events=night.drain()
    if(sound) run('Sound',()=>{ for(const e of events) sound.event(e); sound.update(night.state,{yaw:world?.heading??0}) })
    if(world) run('Street',()=>{ world.setView(hand.view); world.render(night.state,{dt,beat,t,reduced:ui.settings.still,events}) })
    run('Paper',()=>ui.update(game.state,show?[]:events,{dt,beat,t}))
  }
  requestAnimationFrame(frame)
  Object.assign(globalThis,{parade:{ui,game,building,get world() { return world },get cast() { return cast },get sound() { return sound }}})
}
start().catch(e=>{ console.error(e); doc.classList.add('failed') })
