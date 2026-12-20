// Keyboard, mouse and thumbs, turned into one direction and a few verbs.
// The direction is in screen space: y is -1 away from the camera. The caller
// turns it by the camera's yaw before handing it to the game.
import {h,clamp} from './dom.mjs'

const walk={ArrowUp:[0,-1],KeyW:[0,-1],ArrowDown:[0,1],KeyS:[0,1],ArrowLeft:[-1,0],KeyA:[-1,0],ArrowRight:[1,0],KeyD:[1,0]}
export function createInput(field,{live,verb}) {
  const held=new Set(), out={x:0,y:0,hurry:false}
  let shift=false, stick=null
  const knob=h('div.knob'), base=h('div.stick',{hidden:true,'aria-hidden':'true'},h('i'),knob)
  field.append(base)
  const typing=t=>t?.closest?.('input,textarea,select,[contenteditable]')

  function keydown(e) {
    if(e.ctrlKey||e.metaKey||e.altKey||typing(e.target)) return
    if(!live()) return
    if(walk[e.code]) { held.add(e.code); e.preventDefault(); return }
    if(e.key==='Shift') { shift=true; return }
    if(e.repeat) return
    const onButton=e.target?.closest?.('button,a')&&e.target.matches(':focus-visible')
    const name={Space:'hit',KeyE:'call',Digit1:'bass',Digit2:'brass',Digit3:'keys',Numpad1:'bass',Numpad2:'brass',Numpad3:'keys',KeyJ:'journal',KeyM:'map',KeyC:'wardrobe',Escape:'pause',KeyQ:'left',KeyF:'right'}[e.code]
    if(!name||(onButton&&name==='hit'&&!e.target.classList.contains('drum'))) return
    e.preventDefault()
    verb(name,e)
  }
  function keyup(e) { held.delete(e.code); if(e.key==='Shift') shift=false }
  function drop() { held.clear(); shift=false; release() }
  function release() { stick=null; base.hidden=true }

  field.addEventListener('pointerdown',e=>{
    if(!live()||e.button>0||stick||e.target.closest('button')) return
    const touch=e.pointerType!=='mouse'
    // On glass the right half of the street is drum skin too.
    if(touch&&e.clientX>innerWidth*.58) { verb('hit',e); return }
    stick={id:e.pointerId,x:e.clientX,y:e.clientY,dx:0,dy:0,at:performance.now(),moved:false,touch}
    field.setPointerCapture?.(e.pointerId)
    if(touch) show()
  })
  function show() {
    base.hidden=false
    base.style.transform=`translate(${stick.x}px,${stick.y}px)`
    knob.style.transform=`translate(${stick.dx}px,${stick.dy}px)`
  }
  field.addEventListener('pointermove',e=>{
    if(stick?.id!==e.pointerId) return
    let dx=e.clientX-stick.x, dy=e.clientY-stick.y
    const r=Math.hypot(dx,dy), reach=56
    if(r>9) stick.moved=true
    // The base follows a thumb that travels past its rim.
    if(r>reach) { const k=(r-reach)/r; stick.x+=dx*k; stick.y+=dy*k; dx-=dx*k; dy-=dy*k }
    stick.dx=dx; stick.dy=dy
    if(stick.moved) show()
  })
  const up=e=>{
    if(stick?.id!==e.pointerId) return
    const tap=!stick.moved&&performance.now()-stick.at<260
    release()
    if(tap&&e.type==='pointerup') verb('hit',e)
  }
  field.addEventListener('pointerup',up); field.addEventListener('pointercancel',up)
  field.addEventListener('contextmenu',e=>e.preventDefault())
  addEventListener('keydown',keydown); addEventListener('keyup',keyup); addEventListener('blur',drop)
  return {
    read() {
      let x=0,y=0
      if(!live()) { if(held.size||stick) drop(); out.x=out.y=0; out.hurry=false; return out }
      for(const k of held) { x+=walk[k][0]; y+=walk[k][1] }
      let hurry=shift
      const n=Math.hypot(x,y)
      if(n>1) { x/=n; y/=n }
      if(stick?.moved) {
        const r=Math.hypot(stick.dx,stick.dy)
        if(r>8) { const force=clamp((r-8)/30); x=stick.dx/r*force; y=stick.dy/r*force; hurry=r>50 }
      }
      out.x=x; out.y=y; out.hurry=hurry
      return out
    },
    get moved() { return held.size>0||!!stick?.moved },
    drop,
    destroy() { removeEventListener('keydown',keydown); removeEventListener('keyup',keyup); removeEventListener('blur',drop) }
  }
}
