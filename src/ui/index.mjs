// The whole interface of Night Parade. Give it the running modules and call
// update() once a frame. It never draws the world and never keeps score.
//
//   const ui=mount(root,{game,world,cast,sound,server})
//   ui.input    {x,y,hurry} in screen space, y = -1 is away from the camera
//   ui.paused   true while a sheet of paper covers the street
//   ui.update(state,events,{dt,beat,t,reduced})
import {h,put} from './dom.mjs'
import {createHud} from './hud.mjs'
import {createSpeech} from './speech.mjs'
import {createInput} from './input.mjs'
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
  const street=()=>!current&&!state?.talk
  // The sound module knows which beat was in the player's ears at that moment.
  const beatNow=e=>(e?.timeStamp&&sound?.beatAt?.(e.timeStamp)||sound?.beat?.()||frame.beat)-settings.nudge/1000*112/60

  function act(verb,e) {
    if(current) return
    if(verb==='hit') {
      if(state?.talk||!game) return
      const r=game.hit(beatNow(e))
      if(r) hud.hit(r.quality,r.tier)
      sound?.hit?.({...r,stamp:e?.timeStamp})
      if(navigator.vibrate&&settings.buzz&&r?.quality==='perfect') navigator.vibrate(9)
      tally.hits++
    } else if(verb==='call') game?.call()
    else {
      const r=game?.power(verb,beatNow(e))
      r?.ok===false?hud.refuse(verb):hud.flash(verb)
    }
  }
  const play=h('div.play')
  const hud=createHud({act,open:name=>open(name),project,yaw:()=>world?.yaw??0})
  const speech=createSpeech({project,choose:id=>game?.choose(id),say:text=>game?.say(text),leave:()=>leave()})
  const desk=h('div.desk')
  const alarm=h('p.sr',{role:'alert'})
  const el=h('div',{id:'np'},play,hud.el,speech.el,desk,alarm)
  root.append(el)
  const tally={hits:0,walked:0,coach:0}

  function leave() {
    const bye=state?.talk?.options?.find(o=>o.id==='bye'||o.id==='later')
    if(game?.close) game.close(); else if(bye) game?.choose(bye.id)
  }
  const input=createInput(play,{
    live:()=>!current,
    verb(name,e) {
      if(state?.talk) {
        const n=e?.code?.startsWith('Digit')||e?.code?.startsWith('Numpad')?Number(e.code.at(-1)):0
        if(n) speech.key(n)
        else if(name==='pause') leave()
        else if(name==='call') game?.call()
        return
      }
      if(['hit','call','bass','brass','keys'].includes(name)) act(name,e)
      else if(name==='left'||name==='right') world?.orbit?.(name==='left'?-Math.PI/8:Math.PI/8)
      else open(name)
    }
  })
  // While someone is talking, any number answers and Enter picks up the pen.
  function keys(e) {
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
    hud.el.inert=on; play.inert=on; speech.el.inert=on; speech.el.hidden=on
    el.classList.toggle('covered',on)
    document.documentElement.classList.toggle('np-covered',on)
    ui.onpause?.(on)
  }
  const ctx={
    game,world,cast,sound,server,settings,open,close,toStreet,project,
    get state() { return state }, get frame() { return frame },
    notice:hud.notice, alert(text) { alarm.textContent=''; requestAnimationFrame(()=>{ alarm.textContent=text }) }
  }

  function still() { el.classList.toggle('still',settings.still) }
  settings.watch(()=>{ still(); sound?.volumes?.({music:settings.music/100,street:settings.street/100}); el.classList.toggle('large',settings.large); el.classList.toggle('lefty',settings.lefty) })
  addEventListener('resize',hud.resize)

  // A few words for someone who has never held the sticks. Each goes away for
  // good once they have done the thing.
  function coach(s) {
    if(s.talk||s.set) { hud.coach(''); return }
    if(s.hint!==undefined) { hud.coach(s.hint?(s.hint.text??s.hint):''); return }
    const touch=matchMedia('(pointer:coarse)').matches
    if(!settings.taught.walk) {
      if(input.moved) tally.walked+=frame.dt
      if(tally.walked>1.2) settings.learn('walk')
      hud.coach(touch?'Slide your left thumb to walk':'Walk with the arrow keys, or drag the street')
    } else if(!settings.taught.drum) {
      if(tally.hits>=4) settings.learn('drum')
      hud.coach(touch?'Hit the drum when the two moons meet':'Press [Space] when the two moons meet')
    } else hud.coach('')
  }

  const ui={
    el,ctx,open,close,toStreet,settings,onpause:null,
    get input() { return input.read() },
    get paused() { return !!current },
    get screen() { return current?.name??'street' },
    notice:hud.notice,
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
