// The whole interface of Night Parade. Give it the running modules and call
// update() once a frame. It never draws the world and never keeps score.
//
//   const ui=mount(root,{game,world,cast,sound,server})
// Each frame:
//   const hand=ui.read(dt,{heading:world.heading,beat})   the player's hand
//   if(!ui.paused) game.step(dt,{...hand.move,beat})      a sheet of paper stops the street
//   world.setView(hand.view)
//   ui.update(game.state,events,{dt,beat,t})              events are game.drain()
// Drum hits, powers, calls and typed words go to the game from here.
import {h,put} from './dom.mjs'
import {createHud} from './hud.mjs'
import {createSpeech} from './speech.mjs'
import {createInput} from '../input/index.mjs'
import {createSettings} from './keep.mjs'
import {createServer} from './server.mjs'
import {tell} from './news.mjs'

// Sheets are fetched the first time someone opens them.
const sheets={
  title:()=>import('./title.mjs'), pause:()=>import('./settings.mjs'), settings:()=>import('./settings.mjs'),
  journal:()=>import('./journal.mjs'), map:()=>import('./map.mjs'), wardrobe:()=>import('./wardrobe.mjs'),
  booking:()=>import('./booking.mjs'), lineup:()=>import('./booking.mjs'), bow:()=>import('./booking.mjs'),
  serenade:()=>import('./serenade.mjs'), order:()=>import('./order.mjs'), orders:()=>import('./order.mjs'), service:()=>import('./order.mjs'),
  window:()=>import('./window.mjs'), trouble:()=>import('./settings.mjs')
}
const shots={title:'title',wardrobe:'wardrobe',window:'serenade'}

export function mount(root,{game=null,world=null,cast=null,sound=null,server=createServer(),start='title'}={}) {
  const settings=createSettings()
  let state=null, frame={beat:0,dt:.016,t:0,reduced:false}, busy=0
  let current=null, under=[], returnTo=null

  const project=(x,y,z)=>world?.project?.(x,y,z)??null
  // Where the beat was in the player's ears when the hand came down.
  const nudged=(beat,e)=>(beat??(e?.timeStamp&&sound?.beatAt?.(e.timeStamp))??sound?.beat?.()??frame.beat)-settings.nudge/1000*112/60

  // Every verb, whether it came from a key, a thumb, a gamepad or a button.
  function press(p,e) {
    const {type,beat=null}=p
    if(current) return true
    if(state?.talk) {
      const n={bass:1,brass:2,keys:3}[p.kind]
      if(n) speech.key(n); else if(type==='pause') leave(); else if(type==='call') game?.call()
      return true
    }
    if(type==='drum') {
      if(!game) return true
      const r=game.hit(nudged(beat,e))
      if(r) { hud.hit(r.quality,r.tier); sound?.hit?.({...r,stamp:e?.timeStamp}) }
      if(navigator.vibrate&&settings.buzz&&r?.quality==='perfect') navigator.vibrate(9)
      tally.hits++
    } else if(type==='call') game?.call()
    else if(type==='power') { const r=game?.power(p.kind,nudged(beat,e)); r?.ok===false?hud.refuse(p.kind):hud.flash(p.kind) }
    else if(type==='view') hud.view(p.name)
    else if(sheets[type]) open(type)
    return true
  }
  const play=h('div.play')
  const hud=createHud({act:(id,e)=>input.press(id,e),open:name=>open(name),project,yaw:()=>world?.heading??world?.yaw??0})
  const speech=createSpeech({project,choose:id=>game?.choose(id),say:text=>game?.say(text),leave:()=>leave()})
  const desk=h('div.desk')
  const alarm=h('p.sr',{role:'alert'})
  const el=h('div',{id:'np'},play,hud.el,speech.el,desk,alarm)
  root.append(el)
  const tally={hits:0,walked:0,yaw:0,keys:false}

  function leave() {
    const bye=state?.talk?.options?.find(o=>o.id==='bye'||o.id==='later')
    if(game?.close) game.close(); else if(bye) game?.choose(bye.id)
  }
  const input=createInput(play,{live:()=>!current,onPress:press})
  const knob=h('div.knob'), stick=h('div.stick',{hidden:true,'aria-hidden':'true'},h('i'),knob)
  play.append(stick)
  // While someone is talking, any number answers and Enter picks up the pen.
  function keys(e) {
    tally.keys=true
    if(e.ctrlKey||e.metaKey||e.altKey) return
    const typing=e.target?.closest?.('input,textarea')
    if(current) {
      if(e.key==='Escape'&&!e.defaultPrevented) { e.preventDefault(); current.view.back?current.view.back():close() }
      else if(e.key==='Tab') trap(e)
      else if(!typing) current.view.key?.(e)
      return
    }
    if(!state?.talk||typing) return
    const n=/^(?:Digit|Numpad)([4-9])$/.exec(e.code)
    if(n) { e.preventDefault(); speech.key(Number(n[1])) }
    else if(e.key==='Enter'&&!e.target.closest('button')&&speech.write()) e.preventDefault()
  }
  addEventListener('keydown',keys)
  function trap(e) {
    const list=[...current.view.el.querySelectorAll('button,a[href],input,textarea,[tabindex="0"]')].filter(x=>!x.disabled&&!x.closest('[hidden],[inert]')&&x.getClientRects().length)
    if(!list.length) return
    const first=list[0], last=list.at(-1), at=document.activeElement
    if(e.shiftKey&&(at===first||!current.view.el.contains(at))) { e.preventDefault(); last.focus() }
    else if(!e.shiftKey&&(at===last||!current.view.el.contains(at))) { e.preventDefault(); first.focus() }
  }

  // ---- Sheets of paper
  async function open(name,props={}) {
    const ticket=++busy
    let module
    try { module=await sheets[name]() }
    catch(e) { console.error(e); if(ticket===busy) hud.notice({kind:'crack',title:'That page did not load',detail:'Check the connection and open it again.',stock:'coral'}); return null }
    if(ticket!==busy) return null
    if(!current) returnTo=document.activeElement
    const from=current
    if(from&&!props.instead&&from.name!=='title'&&from.name!=='window') under.push({name:from.name,props:from.props})
    if(from) remove(from,true)
    const view=(module[name]??module.default)(ctx,props)
    current={name,props,view}
    view.el.classList.add('sheet-in'); view.el.dataset.sheet=name
    if(!view.el.hasAttribute('role')) { view.el.setAttribute('role','dialog'); view.el.setAttribute('aria-modal','true') }
    desk.append(view.el)
    covered(true)
    world?.shot?.(view.shot??shots[name]??null)
    const focus=view.focus??view.el.querySelector('[data-first]')??view.el.querySelector('h1,h2')
    if(focus) { if(!focus.matches('button,a,input,textarea,[tabindex]')) focus.tabIndex=-1; focus.focus({preventScroll:true}) }
    if(state) view.update?.(state,frame)
    return view
  }
  function remove({view},swap) {
    view.close?.()
    const node=view.el
    node.inert=true; node.classList.remove('sheet-in'); node.classList.add(swap?'sheet-swap':'sheet-out')
    setTimeout(()=>node.remove(),settings.still?20:swap?180:300)
  }
  function close() {
    busy++
    if(!current) return
    const last=current; current=null
    const before=under.pop()
    remove(last,!!before)
    if(before) { open(before.name,{...before.props,instead:true}); return }
    toStreet()
  }
  function toStreet() {
    busy++
    if(current) { remove(current); current=null }
    under=[]
    covered(false)
    world?.shot?.(null)
    const back=returnTo; returnTo=null
    if(back?.isConnected&&el.contains(back)) back.focus({preventScroll:true}); else document.activeElement?.blur?.()
  }
  function covered(on) {
    hud.el.inert=on; play.inert=on; speech.el.inert=on; speech.el.hidden=on; if(on) input.clear()
    el.classList.toggle('covered',on)
    document.documentElement.classList.toggle('np-covered',on)
    ui.onpause?.(on)
  }
  const ctx={
    game,server,settings,
    get ready() { return ui.ready }, get world() { return world }, get cast() { return cast }, get sound() { return sound },hand:input.settings,open,close,toStreet,project,
    get state() { return state }, get frame() { return frame },
    notice:hud.notice, alert(text) { alarm.textContent=''; requestAnimationFrame(()=>{ alarm.textContent=text }) }
  }

  function still() { el.classList.toggle('still',settings.still) }
  settings.watch(()=>{ still(); sound?.volumes?.({music:settings.music/100,street:settings.street/100}); el.classList.toggle('large',settings.large) })
  addEventListener('resize',hud.resize)

  // A few words for someone who has never held the sticks. Each goes away for
  // good once they have done the thing. The words follow the last device used.
  let wheel=null
  function coach(s) {
    if(s.talk||s.set) { hud.coach(''); return }
    const device=input.device==='keys'&&matchMedia('(pointer:coarse)').matches&&!tally.keys?'touch':input.device, say=(keys,touch,pad)=>hud.coach({keys,touch,pad}[device]??keys)
    const {taught}=settings, v=input.settings.values
    if(input.moving) tally.walked+=frame.dt
    if(!taught.walk&&tally.walked>1.2) settings.learn('walk')
    if(!taught.drum&&tally.hits>=4) settings.learn('drum')
    wheel??=v.distance
    if(!taught.look&&(Math.abs(tally.yaw)>.35||v.distance!==wheel)) settings.learn('look')
    if(s.hint) {
      const key={drum:'[Space] ',walk:'[W] [A] [S] [D] ',bass:'[1] ',brass:'[2] ',keys:'[3] '}[s.hint.key]??''
      say(key+s.hint.text,s.hint.text,s.hint.text)
    } else if(!taught.walk) say('[W] [A] [S] [D] or the arrows to walk. You can also drag on the left half of the street','Slide your left thumb to walk','Walk with the left stick')
    else if(!taught.drum) say('Press [Space] when the two moons meet','Hit the drum when the two moons meet','Press A when the two moons meet')
    else if(!taught.look) say('Turn the view with [Q] and [F]. The wheel brings it closer','Slide your right thumb to look around','Look around with the right stick')
    else hud.coach('')
  }

  const ui={
    el,ctx,hand:input,open,close,toStreet,settings,onpause:null,ready:null,
    read(dt,now) {
      const out=input.read(dt,now), at=out.stick
      tally.yaw=out.view.yaw
      put(stick,'hidden',!at)
      if(at) { put(stick,'transform',`translate(${at.x.toFixed(0)}px,${at.y.toFixed(0)}px)`); put(knob,'transform',`translate(${at.dx.toFixed(0)}px,${at.dy.toFixed(0)}px)`); put(stick,'.hurry',!!at.hurry) }
      put(el,'.lefty',!!input.settings.values.lefty)
      return out
    },
    get paused() { return !!current },
    // A view may bring a night of its own to show behind the paper.
    get show() { return current?.view.show??null },
    get screen() { return current?.name??'street' },
    notice:hud.notice,
    // The paper is ready before the street is. The street joins when it is built.
    attach(parts) {
      ({world=world,cast=cast,sound=sound}=parts)
      if(current) world?.shot?.(current.view.shot??shots[current.name]??null)
      current?.view.attach?.()
      settings.set('music',settings.music)
    },
    update(next,events=[],at={}) {
      state=next; frame={...frame,...at}; frame.reduced=settings.still
      if(!current) { hud.update(next,frame); speech.update(next,frame); coach(next) }
      current?.view.update?.(next,frame)
      for(const e of events) tell(e,{ctx,hud,speech,state:next})
      // Paying the crew is a page of its own. The rules arrive as a conversation.
      const t=next.talk, paying=t&&(t.who==='crew'||t.who==='board')
      if(paying&&!current&&!openingTalk) { openingTalk=true; open(t.options.some(o=>o.id==='chalk')?'booking':'lineup').finally(()=>{ openingTalk=false }) }
    },
    destroy() { removeEventListener('keydown',keys); removeEventListener('resize',hud.resize); input.destroy(); el.remove() }
  }
  let openingTalk=false
  still()
  // A gift link opens on the window and nothing else.
  const gift=/^#song=([\w-]{8,80})$/.exec(location.hash)
  if(gift) open('window',{id:gift[1]})
  else if(start) open(start)
  addEventListener('hashchange',()=>{ const g=/^#song=([\w-]{8,80})$/.exec(location.hash); if(g) open('window',{id:g[1],instead:true}) })
  put(el,'.ready',true)
  return ui
}
export default mount
