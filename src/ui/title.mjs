// The first screen, and the page under it for somebody who has never been to
// Bellwater. Everything here is the game itself: a second, borrowed night runs
// behind the paper and answers the visitor's hand. The player's own night is
// not touched until they walk in.
import {h,fill,put,svg,clamp} from './dom.mjs'
import {icon} from './icons.mjs'
import {night as nightLetters,parade as paradeLetters} from './letters.mjs'
import {createDrum} from './drum.mjs'
import {createSpeech,nameOf} from './speech.mjs'
import {createGame} from '../game/index.mjs'
import {districts} from '../districts.mjs'
import {itemById,tagArt} from './goods.mjs'
import {defaults} from '../game/catalog.mjs'

// The name in cut letters. `lines` is 1 for a wide sheet and 2 for a tall one.
// Every letter is a picture of its own, painted once. The beat only moves it.
export function wordmark(lines=1) {
  const [w,hgt,first,second]=lines===1?[1690,242,[-98,22],[766,-181]]:[944,442,[-8,22],[14,22]]
  const cut=(d,x,y,i,ink)=>{
    const n=d.match(/-?\d+(?:\.\d+)?/g).map(Number), xs=n.filter((_,k)=>k%2===0), ys=n.filter((_,k)=>k%2)
    const l=Math.min(...xs)-9, t=Math.min(...ys)-9, bw=Math.max(...xs)+20-l, bh=Math.max(...ys)+26-t
    const p=(a,m='')=>`<path fill-rule="evenodd" d="${d}" ${a} ${m&&`transform="${m}"`}/>`
    const pic=svg(p('fill="#0a0f20" stroke="#0a0f20" stroke-width="14" stroke-linejoin="round"','translate(10 15)')+p('fill="#f4523f" stroke="#f4523f" stroke-width="5"','translate(6 10)')+p('fill="#101629" stroke="#101629" stroke-width="8" stroke-linejoin="round"')+p(`fill="${ink}"`),`${l} ${t} ${bw} ${bh}`)
    return h('span.ch',{style:{'--i':i,left:(l+x)/w*100+'%',top:(t+y)/hgt*100+'%',width:bw/w*100+'%'}},pic)
  }
  return h('span.wordmark',{'aria-hidden':'true',style:{'aspect-ratio':`${w}/${hgt}`}},
    nightLetters.map((d,i)=>cut(d,first[0],first[1],i,'#ffefc4')),paradeLetters.map((l,i)=>cut(l.d,(l.x??0)+second[0],(l.y??0)+second[1],i+5,'#ffb43f')))
}
// The letters jump on the beat. The browser's compositor runs the jump, so a
// resting title asks nothing of the page. Once a second it is set to the music.
function bounce(root,still) {
  const moves=still?[]:[...root.querySelectorAll('.ch svg')].map((e,i)=>e.animate([{transform:`translateY(${i%2?-11:-6}px) rotate(${i%2?1.2:0}deg)`,easing:'cubic-bezier(.1,.7,.3,1)'},{transform:'none',offset:.6},{transform:'none'}],{duration:60000/112,iterations:Infinity}))
  let set=-9, on=true
  return {at(beat,now) { if(!on||now-set<1) return; set=now; const ms=(((beat%1)+1)%1)*60000/112; for(const m of moves) { const d=Math.abs((m.currentTime??0)%(60000/112)-ms); if(d>24&&d<60000/112-24) m.currentTime=ms } },
    run(v) { if(on===v) return; on=v; set=-9; for(const m of moves) v?m.play():m.pause() },stop() { for(const m of moves) m.cancel() }}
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
  const people=h('section.part.people',{data:{scene:'inez'}},
    h('div.say.cut.c.coral',h('h2','Everyone here has a reason to say no'),h('p','Inez wants the first note. Kai wants to hear you keep time. Sol has lost a button. Pick an answer, or on the street say it in your own words, and it changes what they do.')),voices.el)

  // ---- Clothes
  // Only clothes the figure can really put on.
  const rack=['inez-sunburst','kai-velvet','sol-waltz','inez-storm','kai-pilot','sol-cardigan','inez-flight','kai-gala','sol-loft'].map(id=>itemById.get(id)).filter(Boolean)
  const worn=h('div.say.cut.b.on-paper',{'aria-live':'polite'})
  const rail=h('div.rail',rack.map((i,n)=>h('button.tag.on-paper',{data:{id:i.id},'aria-pressed':'false',style:{'--tilt':((n*37%7)-3)*.45+'deg'},onclick:()=>wear(i)},h('span.card',tagArt(i),h('b',i.name)))))
  function wear(i) {
    for(const t of rail.children) { const on=t.dataset.id===i.id; t.setAttribute('aria-pressed',String(on)); t.setAttribute('aria-selected',String(on)) }
    ctx.cast?.hero?.(i.kind,{item:i.id,pose:'stand'})
    fill(worn,h('h2.plate',i.name),h('p',i.blurb),h('p.state',icon('heart'),'Yours when '+nameOf[i.kind]+' trusts you enough'),h('p.small','Clothes never change a score.'))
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

  function undress() { ctx.cast?.hero?.(null); for(const i of rack) { const on=itemById.get(p.equipped?.[i.kind]??defaults[i.kind]); if(on) ctx.cast?.dress?.(on.slot,on.id) } }
  // Whoever was won over further up goes home, so that two people can talk.
  function alone() {
    other.state.echo=null; other.state.crowd.length=0; other.tools.p.members.length=0
    const b=other.state.band.find(m=>m.kind==='bass'); Object.assign(b,{joined:false,way:null,x:0,y:1370})
  }
  // The camera goes where the reader is.
  function stage(name) {
    if(scene===name) return
    scene=name; el.dataset.scene=name; jump?.run(name==='title')
    if(name==='title') { lead.dx=.32; lead.dy=.95; ctx.world?.shot?.('title') }
    if(name==='drum') { other.close?.(); if(lead.y<1300) other.tools.parade.jump({x:0,y:1560},[]); ctx.world?.shot?.(null) }
    if(name==='inez') { const k=other.state.band.find(m=>m.kind==='brass'); if(!k.joined&&!other.state.talk) { alone(); other.tools.parade.jump({x:k.x+72,y:k.y+40},[]); for(let i=0;i<90&&(i<4||other.state.prompt?.kind!=='talk');i++) other.step(.016,{x:0,y:0,beat:beatNow}); other.call() } ctx.world?.shot?.('talk') }
    if(name==='wardrobe') { other.close?.(); ctx.world?.shot?.('wardrobe'); wear(rack[0]) }
    if(name!=='wardrobe') undress()
  }
  // Read on the next frame after a scroll, so a fast flick or a jump still ends at the right scene.
  let moved=true
  scroller.addEventListener('scroll',()=>{ moved=true },{passive:true})
  function look() {
    moved=false
    const middle=scroller.getBoundingClientRect().top+scroller.clientHeight/2
    for(const s of scroller.children) { const r=s.getBoundingClientRect(); if(r.top<=middle&&r.bottom>middle) return stage(s.dataset.scene) }
  }

  let page=null, plain=null
  // Sizes are read once, and again only when the window changes.
  let tall=innerHeight
  const fit=()=>{ moved=true; tall=innerHeight; const w=Math.round(clamp(innerWidth*.3,236,390)); canvas.style.width=canvas.style.height=w+'px'; drum.layout(w,w,true) }
  fit(); addEventListener('resize',fit)
  const jump=bounce(opening,ctx.settings.still)
  return {el,show,attach() { const now=scene; scene=''; stage(now) },shot:'title',focus:start,back:()=>{},
    key(e) { if(e.code==='Space'&&!e.target.closest('button')) { e.preventDefault(); if(scene==='drum') stickIt(e); else if(scene==='title') go() } },
    update(_,f) {
      if(moved) look()
      if(scene==='title') jump.at(f.beat,f.t)
      if(scene==='drum') { drum.draw({beat:f.beat,dt:f.dt,groove:other.state.groove,tier:other.state.tier,reduced:ctx.settings.still}); if(++ticked%12===0) put(woken,'text',String(other.state.awake.reduce((n,a)=>n+(a>=1?1:0),0))) }
      if(scene==='inez') {
        // The written answers only. Typed words belong to the player's own night.
        const t=other.state.talk; if(t!==page) { page=t; plain=t&&{...t,freeText:false} }
        voices.update(Object.assign(Object.create(other.state),{talk:plain}))
      }
      if(scene==='away') { const r=ending.getBoundingClientRect(), k=clamp(1-r.top/tall); put(colour,'--open',(k*105).toFixed(0)+'%') }
    },
    close() { removeEventListener('resize',fit); jump.stop(); undress() }}
}
