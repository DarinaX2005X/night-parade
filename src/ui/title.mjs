// The first screen, and the page under it for somebody who has never been to
// Bellwater. Everything here is the game itself: a second, borrowed night runs
// behind the paper and answers the visitor's hand. The player's own night is
// not touched until they walk in.
import {h,fill,put,svg,clamp} from './dom.mjs'
import {icon} from './icons.mjs'
import {night as nightLetters,parade as paradeLetters} from './letters.mjs'
import {createDrum} from './drum.mjs'
import {createSpeech} from './speech.mjs'
import {createGame} from '../game/index.mjs'
import {districts} from '../districts.mjs'
import {itemById,placeOf,tagArt,howTo} from './goods.mjs'

// The name in cut letters. `lines` is 1 for a wide sheet and 2 for a tall one.
export function wordmark(lines=1) {
  const spot=lines===1?['translate(-112 8)','translate(752 -195)']:['translate(-22 8)','translate(0 8)']
  const letter=(d,x,y,i,fillWith)=>{ const p=(a,t='')=>`<path fill-rule="evenodd" d="${d}" ${a} ${t?`transform="${t}"`:''}/>`
    return `<g class="ch" style="--i:${i}"><g transform="translate(${x??0} ${y??0})">${p('fill="#0a0f20" stroke="#0a0f20" stroke-width="14" stroke-linejoin="round"','translate(10 15)')}${p('fill="#f4523f" stroke="#f4523f" stroke-width="5"','translate(6 10)')}${p('fill="#101629" stroke="#101629" stroke-width="8" stroke-linejoin="round"')}${p(`fill="${fillWith}"`)}</g></g>` }
  const a=nightLetters.map((d,i)=>letter(d,0,0,i,'#ffefc4')).join(''), b=paradeLetters.map((l,i)=>letter(l.d,l.x,l.y,i+5,'#ffb43f')).join('')
  return svg(`<g transform="${spot[0]}">${a}</g><g transform="${spot[1]}">${b}</g>`,lines===1?'-14 -14 1690 242':'-14 -14 944 442','wordmark')
}

export function title(ctx,{at=null}={}) {
  const p=ctx.state?.profile??ctx.game?.state?.profile??{}, been=(p.woken??0)>0||(p.xp??0)>0
  // ---- The borrowed night
  const other=createGame({storage:null,seed:11,now:()=>Date.UTC(2026,11,20,20)}); other.skipIntro?.()
  const lead=other.state.lead
  let scene='title', beatNow=0, lastSlot=-1, mine=0, walking=0, ticked=0
  const show={game:other,step(dt,beat) {
    beatNow=beat
    const slot=Math.floor(beat+.02)
    let move={x:0,y:0}
    if(scene==='title') { lead.dx=.32; lead.dy=.95 }
    if(scene==='drum') {
      // She strolls up the lane and keeps time until the visitor takes the sticks.
      if(lead.y>1235) { move={x:0,y:-.42}; walking=dt }
      if(slot!==lastSlot&&performance.now()-mine>2600) strike(slot,false)
    }
    lastSlot=slot
    other.step(dt,{...move,beat})
  }}
  function strike(beat,hand) {
    const r=other.hit(beat); if(!r) return
    drum.hit(r.quality,r.tier)
    if(hand) { mine=performance.now(); ctx.sound?.hit?.(r) }
  }

  // ---- Opening
  const label=been?'Back to your night':'Start the parade'
  let waiting=false
  async function go() {
    if(waiting) return
    waiting=true
    const late=setTimeout(()=>{ for(const b of el.querySelectorAll('.start,.lastcall .ticket')) { b.textContent='Lighting the lamps'; b.setAttribute('aria-busy','true') } },120)
    await ctx.ready; clearTimeout(late)
    if(el.isConnected) ctx.toStreet()
  }
  const near=ctx.game?.state?.journal?.near?.title
  const start=h('button.ticket.red.start',{data:{first:''},onclick:go},label)
  const opening=h('section.opening',{data:{scene:'title'}},
    h('div.marquee',h('h1',h('span.sr','Night Parade'),h('span.wide',wordmark(1)),h('span.tall',wordmark(2))),
      been?h('p.tagline',h('b',`Night ${p.night??1}`),near&&h('span',near)):h('p.tagline','The city is asleep and you have a drum'),start))
  const topbar=h('nav.topbar',{'aria-label':'Night Parade'},h('button.word',{onclick:()=>ctx.open('serenade')},'Send a serenade'),h('button.word',{onclick:()=>ctx.open('settings')},'Settings'))

  // ---- A drum you can hit
  const canvas=h('canvas',{'aria-hidden':'true'}), drum=createDrum(canvas)
  const stickIt=e=>{ e.preventDefault?.(); const live=ctx.sound?.beatAt?.(e.timeStamp); strike(Number.isFinite(live)&&live>0?live:beatNow,true) }
  const drumButton=h('button.bigdrum',{'aria-label':'Hit the drum','data-drum':'',onpointerdown:stickIt,onclick:e=>{ if(e.detail===0) stickIt(e) }},canvas)
  const woken=h('b','0')
  const drumming=h('section.part.drumming',{data:{scene:'drum'}},
    h('div.say.cut.b.on-paper',h('h2.plate','One drum wakes the whole street'),h('p','Hit it when the two moons meet. A ring of light runs along the houses, shutters open, lamps catch, and people come out in their coats and follow you.'),h('p.tally',woken,h('span','homes awake on this street'))),drumButton)

  // ---- Somebody to win over
  const voices=createSpeech({project:ctx.project,choose:id=>{ other.choose(id) },say:text=>other.say(text),leave:()=>other.close?.()})
  const people=h('section.part.people',{data:{scene:'kai'}},
    h('div.say.cut.c.coral',h('h2','Everyone here has a reason to say no'),h('p','Kai wants to hear you keep time. Inez wants the first note. Sol has lost a button. Talk to them in the street, in your own words if you like, and what you say changes what they do.')),voices.el)

  // ---- Clothes
  const rack=['mara-ferry','mara-oilskin','mara-baker','mara-tram','mara-tails','mara-skylight','mara-copper-moon','mara-firebird'].map(id=>itemById.get(id)).filter(Boolean)
  const worn=h('div.say.cut.b.on-paper',{'aria-live':'polite'})
  const rail=h('div.rail',rack.map((i,n)=>h('button.tag.on-paper'+(i.how==='sealed'?'.sealed':''),{data:{id:i.id},'aria-pressed':'false',style:{'--tilt':((n*37%7)-3)*.45+'deg'},onclick:()=>wear(i)},h('span.card',tagArt(i),i.how==='sealed'&&h('span.waxdot',icon('seal')),h('b',i.name)))))
  function wear(i) {
    for(const t of rail.children) { const on=t.dataset.id===i.id; t.setAttribute('aria-pressed',String(on)); t.setAttribute('aria-selected',String(on)) }
    ctx.cast?.dress?.(i.slot,i.id)
    fill(worn,h('h2.plate',i.name),h('p',i.blurb),h('p.state',icon(i.how==='sealed'?'seal':i.how==='rank'?'drum':'star'),i.how==='sealed'?'Sold for shielded Zcash. It looks different and plays the same.':i.how==='free'?'Yours from the first night':howTo(i,null)))
  }
  const clothes=h('section.part.clothes',{data:{scene:'wardrobe'}},worn,rail)

  // ---- A serenade
  const name=h('input.field',{id:'someone',type:'text',maxLength:24,autocomplete:'off',placeholder:'Their name'}), to=h('b','somebody')
  name.addEventListener('input',()=>{ to.textContent=name.value.trim()||'somebody' })
  const writeTo=()=>{ try { const d=JSON.parse(localStorage.getItem('parade.letter.v1'))??{}; localStorage.setItem('parade.letter.v1',JSON.stringify({...d,for:name.value.trim()||d.for||''})) } catch {} ctx.open('serenade') }
  const letter=h('section.part.letter',{data:{scene:'away'}},
    h('div.mini',{'aria-hidden':'true'},h('div.casement',h('div.leaf.west'),h('div.leaf.east')),h('div.envelope.cut.b.on-paper',h('span.to','For'),to,h('span.stampseal',icon('seal')))),
    h('form.lettertext',{onsubmit:e=>{ e.preventDefault(); writeTo() }},h('h2.plate','Send the parade to a real window'),
      h('p','Write one line to somebody. Inez turns it into a new song, and they get a link that opens on their own shutters with the band outside.'),
      h('p','You pay in shielded Zcash and there is no account, so it can stay a secret who sent it.'),
      h('div.nameline',h('label',{for:'someone'},'Who would you wake?'),name),h('button.ticket',{type:'submit'},'Write the line')))

  // ---- The city
  const colour=h('img.colourplate',{src:'art/ui-city.svg',alt:'',draggable:'false',loading:'lazy'})
  const ending=h('section.part.ending',{data:{scene:'away'}},
    h('div.city.cut.b',{'aria-hidden':'true'},h('div.plates',h('img.blueplate',{src:'art/ui-city.svg',alt:'',draggable:'false',loading:'lazy'}),colour)),
    h('div.lastcall',h('h2.plate',`${['','One','Two','Three','Four','Five','Six','Seven','Eight'][districts.length]??districts.length} districts are still dark`),h('button.ticket.red',{onclick:go},label)))

  const scroller=h('div.sheetbody',opening,drumming,people,clothes,letter,ending)
  const el=h('section.sheet.title'+(been?'.back':''),{role:'region','aria-label':'Night Parade'},h('div.vignette',{'aria-hidden':'true'}),topbar,scroller,
    h('button.word.more',{onclick:()=>drumming.scrollIntoView({behavior:ctx.settings.still?'auto':'smooth'})},'See how a night goes'))

  // The camera goes where the reader is.
  function stage(name) {
    if(scene===name) return
    scene=name; el.dataset.scene=name
    if(name==='title') { lead.dx=.32; lead.dy=.95; ctx.world?.shot?.('title') }
    if(name==='drum') { other.close?.(); if(lead.y<1300) other.tools.parade.jump({x:0,y:1560},[]); ctx.world?.shot?.(null) }
    if(name==='kai') { const k=other.state.band.find(m=>m.kind==='bass'); if(!k.joined) { other.tools.parade.jump({x:k.x-58,y:k.y+46},[]); other.step(.016,{x:0,y:0,beat:beatNow}); other.call() } ctx.world?.shot?.('talk') }
    if(name==='wardrobe') { other.close?.(); ctx.world?.shot?.('wardrobe'); wear(rack[6]??rack[0]) }
    if(name!=='wardrobe'&&ctx.cast) ctx.cast.dress?.('mara',itemById.get(p.equipped?.mara)?.id??'mara-ferry')
  }
  const eye=new IntersectionObserver(list=>{ for(const e of list) if(e.isIntersecting) stage(e.target.dataset.scene) },{root:scroller,rootMargin:'-49% 0px -49% 0px'})
  for(const s of scroller.children) eye.observe(s)

  let size=''
  return {el,show,attach() { const now=scene; scene=''; stage(now) },shot:'title',focus:start,back:()=>{},
    key(e) { if(e.code==='Space'&&!e.target.closest('button')) { e.preventDefault(); if(scene==='drum') stickIt(e); else if(scene==='title') go() } },
    update(_,f) {
      const phase=((f.beat%1)+1)%1
      put(el,'--beat',Math.exp(-phase*5).toFixed(2)); put(el,'--odd',Math.floor(f.beat)%2?'1':'0')
      const w=Math.round(clamp(innerWidth*.3,236,390)); if(size!==w) { size=w; canvas.style.width=canvas.style.height=w+'px'; drum.layout(w,w,true) }
      if(scene==='drum') { drum.draw({beat:f.beat,dt:f.dt,groove:other.state.groove,tier:other.state.tier,reduced:ctx.settings.still}); if(++ticked%12===0) put(woken,'text',String(other.state.awake.reduce((n,a)=>n+(a>=1?1:0),0))) }
      if(scene==='kai') voices.update(other.state)
      if(scene==='away') { const r=ending.getBoundingClientRect(), k=clamp(1-r.top/innerHeight); put(colour,'--open',(k*105).toFixed(0)+'%') }
    },
    close() { eye.disconnect(); ctx.cast?.dress?.('mara',p.equipped?.mara??'mara-ferry') }}
}
