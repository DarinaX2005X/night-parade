// Pause, settings, and the page for when something has really gone wrong.
import {h,fill,put} from './dom.mjs'
import {icon} from './icons.mjs'
import {frame} from './sheet.mjs'
import {labels} from '../input/index.mjs'

export function pause(ctx) {
  const go=(name,props)=>()=>ctx.open(name,props)
  const entry=(label,sign,run,first)=>h('li',h('button.entry',{onclick:run,...(first&&{data:{first:''}})},icon(sign),h('span',label)))
  const view=frame(ctx,{name:'pause',label:'Paused'},
    h('div.setpaper.cut.c.on-paper',h('h1.plate','Band on a break'),
      h('ol',entry('Back to the street','drum',()=>ctx.toStreet(),true),entry('Journal','list',go('journal')),entry('City map','map',go('map')),entry('Wardrobe','jacket',go('wardrobe')),
        entry('Send a serenade','letter',go('serenade')),entry('Settings','key',go('settings')),entry('Leave for tonight','window',()=>{ ctx.game?.persist?.(); ctx.open('title',{instead:true}) }))))
  return view
}

function slider(label,{min=0,max=100,step=1,value,say=v=>String(v),change}) {
  const out=h('output',say(value)), id='s'+Math.random().toString(36).slice(2,8)
  const input=h('input.slide',{type:'range',id,min:String(min),max:String(max),step:String(step),value:String(value),style:{'--v':(value-min)/(max-min)*100+'%'}})
  const set=()=>{ const v=Number(input.value); input.style.setProperty('--v',(v-min)/(max-min)*100+'%'); out.textContent=say(v); input.setAttribute('aria-valuetext',say(v)); change(v) }
  input.addEventListener('input',set)
  return {row:h('div.setting',h('label',{for:id},label),out,h('span.slidebox',input)),set(v) { input.value=String(v); set() }}
}
function toggle(label,value,change,detail) {
  const b=h('button.switch',{role:'switch','aria-checked':String(value),onclick:()=>{ value=!value; b.setAttribute('aria-checked',String(value)); change(value) }},h('span.txt',label,detail&&h('small',detail)),h('span.shutter',{'aria-hidden':'true'},h('i'),h('i')))
  return h('div.setting.flip',b)
}

// One of a few words in a row. The chosen one is cut from darker paper.
function choice(label,options,value,change) {
  const box=h('div.trio-choice',{role:'radiogroup','aria-label':label}), say=h('small')
  const paint=focus=>{ for(const b of box.children) { const on=b.dataset.id===value; b.setAttribute('aria-checked',String(on)); b.tabIndex=on?0:-1; if(on&&focus) b.focus() } say.textContent=options.find(o=>o[0]===value)?.[2]??'' }
  const pick=(v,focus)=>{ value=v; change(v); paint(focus) }
  for(const [id,name] of options) box.append(h('button.strip',{role:'radio',data:{id},onclick:()=>pick(id)},name))
  box.addEventListener('keydown',e=>{ const d={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1}[e.key]; if(!d) return; e.preventDefault(); const i=options.findIndex(o=>o[0]===value); pick(options[(i+d+options.length)%options.length][0],true) })
  paint()
  return h('div.setting.flip',h('span.txt',label),box,say)
}

export function settings(ctx) {
  const s=ctx.settings, hand=ctx.hand
  const timing=slider('Drum timing',{min:-200,max:200,step:5,value:s.nudge,say:n=>n===0?'As it is':n>0?`${n} ms later`:`${-n} ms earlier`,change:n=>s.set('nudge',n)})
  // Eight taps along with the music tell us how late this pair of headphones is.
  let taps=[]
  const tapNote=h('p.tapnote',{'aria-live':'polite'},'With wireless headphones the beat can arrive late. Tap along with the music eight times and the drum will adjust.')
  const pad=h('button.ticket.pale',{onpointerdown:e=>{ e.preventDefault(); tap() },onclick:e=>{ if(e.detail===0) tap() }},icon('drum'),'Tap along')
  function tap() {
    const beat=ctx.sound?.beat?.()??ctx.frame.beat, off=beat-Math.round(beat)
    taps.push(off)
    pad.classList.remove('struck'); void pad.offsetWidth; pad.classList.add('struck')
    if(taps.length<8) { tapNote.textContent=`${8-taps.length} more`; return }
    const sorted=[...taps].sort((a,b)=>a-b).slice(2,6), mean=sorted.reduce((a,b)=>a+b)/4, ms=Math.round(mean*60000/112/5)*5
    const steady=sorted[3]-sorted[0]<.22
    taps=[]
    if(steady) { timing.set(Math.max(-200,Math.min(200,ms))); tapNote.textContent='Done. The drum now listens when you do.' }
    else tapNote.textContent='Those were all over the place. Try eight steady taps once more.'
  }
  // The keys as they are printed on this keyboard, or the thumbs on glass.
  const touch=matchMedia('(pointer:coarse)').matches, guide=h('dl.keylist')
  labels().then(list=>fill(guide,list.filter(b=>touch?b.touch:b.keys.length||b.mouse).map(b=>h('div',h('dt',b.label),h('dd',touch?b.touch:b.keys.length?b.keys.map(k=>h('kbd',k)):b.mouse)))))
  return frame(ctx,{name:'settings',label:'Settings'},
    h('h1.plate','Settings'),
    h('div.two',
      h('div.knobs.cut.b.on-paper',h('h2','Sound'),
        slider('Music',{value:s.music,say:n=>n?n+'%':'Off',change:n=>s.set('music',n)}).row,
        slider('Street',{value:s.street,say:n=>n?n+'%':'Off',change:n=>s.set('street',n)}).row,
        timing.row,tapNote,pad),
      h('div.knobs.cut.c.on-paper',h('h2','Camera and hands'),
        slider('Camera distance',{value:Math.round(hand.values.distance*100),say:n=>n<30?'Close':n<65?'Street':'High',change:n=>hand.set('distance',n/100)}).row,
        slider('Turning speed',{min:40,max:200,step:10,value:Math.round(hand.values.turn*100),say:n=>n===100?'Normal':n<100?'Slower':'Faster',change:n=>hand.set('turn',n/100)}).row,
        toggle('Camera follows Mara',hand.values.follow,n=>hand.set('follow',n),'It swings round behind her as she walks'),
        toggle('Look up by dragging down',hand.values.invert,n=>hand.set('invert',n)),
        !touch&&toggle('Walk with the mouse',hand.values.split,n=>hand.set('split',n),'Drag on the left half to walk, on the right half to look'),
        touch&&toggle('Drum under the left thumb',hand.values.lefty,n=>hand.set('lefty',n))),
      h('div.knobs.cut.b.on-paper',h('h2','Comfort'),
        ctx.world?.setQuality&&choice('Picture',[['auto','Auto','Keeps the street smooth and as sharp as this computer allows'],['smooth','Smooth','Softer picture, steadier movement'],['sharp','Sharp','Every detail, for a strong graphics card']],ctx.world.quality??'auto',q=>ctx.world.setQuality(q)),
        toggle('Less movement',s.still,n=>s.set('still',n),'The camera and the paper stay calm'),
        toggle('Larger words',s.large,n=>s.set('large',n)),
        touch&&'vibrate' in navigator&&toggle('Tick on a perfect hit',s.buzz,n=>s.set('buzz',n)),
        h('div.foot',h('button.word',{onclick:()=>{ s.again(); ctx.toStreet() }},'Show me how to play again'),h('button.word',{onclick:()=>ctx.open('orders')},'My orders and key'),h('button.word',{onclick:()=>ctx.open('service')},'Service status'))),
      h('div.knobs.cut.c.on-paper',h('h2',touch?'What your thumbs do':'What the keys do'),guide)))
}

const troubles={
  webgl:{title:'The lamps will not light',text:'This browser could not start 3D graphics. Turn on hardware acceleration in its settings, or open Night Parade in another browser.',act:'Try again'},
  lost:{title:'The lights went out',text:'The graphics card let go of the picture. Your night is saved.',act:'Switch them back on'},
  load:{title:'Part of the street is missing',text:'A piece of the game did not arrive. Your night is saved in this browser.',act:'Load it again'},
  save:{title:'This browser is not keeping notes',text:'Storage is full or switched off, so tonight will be forgotten when you close the page.',act:'Play anyway',stay:true}
}
export function trouble(ctx,{code='load',retry}={}) {
  const t=troubles[code]??troubles.load
  return frame(ctx,{name:'trouble',label:t.title},h('div.setpaper.cut.b.on-paper',icon('crack','huge'),h('h1.plate',t.title),h('p',t.text),
    h('button.ticket.wide.red',{data:{first:''},onclick:()=>t.stay?ctx.toStreet():retry?retry():location.reload()},t.act)))
}
