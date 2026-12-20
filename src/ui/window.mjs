// The other end of a serenade. Somebody who has never heard of Night Parade
// opens a link at night. They are in their own room, the shutters are closed,
// and there is a drum outside.
import {h,fill,put,random,hash,clamp} from './dom.mjs'
import {icon} from './icons.mjs'
import {performance} from './notation.mjs'

const leads={bass:'Kai',brass:'Inez',keys:'Sol'}

const light={coral:['#ff8a5c','#7c1f3c','#f4523f'],mint:['#9fe8cf','#0f4854','#16777b'],violet:['#c9a5f0','#3a1f5c','#5a3fa0']}

// What the band throws up to the window. Cut paper, light enough to hang in the air.
function drift(canvas,kind,tint) {
  const c=canvas.getContext('2d'), r=random(hash(kind)), bits=[]
  let w=0,hgt=0,dpr=1,rate=0
  const size=()=>{ dpr=Math.min(1.75,devicePixelRatio||1); w=canvas.clientWidth; hgt=canvas.clientHeight; canvas.width=w*dpr; canvas.height=hgt*dpr }
  const rise=kind==='lanterns'
  const spawn=()=>({x:r()*w,y:rise?hgt+40:-40,z:.45+r()*1.1,t:r()*9,spin:(r()-.5)*2,drift:(r()-.5)*24,c:Math.floor(r()*3)})
  const inks={petals:['#ff8fa0','#f4523f','#ffe9b1'],boats:['#fff3d6','#ffd08a','#bfe6f5'],stars:['#ffe9b1','#ffd873','#fff3d6'],lanterns:['#ffb43f','#f4523f','#ffd873']}[kind]
  const draw={
    petals(b) { c.scale(1,.45+.55*Math.abs(Math.sin(b.t*1.7))); c.beginPath(); c.moveTo(0,-11); c.quadraticCurveTo(11,-5,4,10); c.quadraticCurveTo(-10,6,0,-11); c.fill() },
    boats(b) { c.rotate(Math.sin(b.t*1.3)*.3); c.beginPath(); c.moveTo(-17,2); c.lineTo(-5,4); c.lineTo(0,-13); c.lineTo(6,4); c.lineTo(17,1); c.lineTo(10,12); c.lineTo(-11,12); c.fill(); c.fillStyle='#1b2f6a44'; c.beginPath(); c.moveTo(0,-13); c.lineTo(6,4); c.lineTo(0,5); c.fill() },
    stars(b) { c.rotate(b.t*b.spin); const s=9*(.8+.2*Math.sin(b.t*4)); c.beginPath(); c.moveTo(0,-s*1.4); c.quadraticCurveTo(s*.16,-s*.16,s,0); c.quadraticCurveTo(s*.16,s*.16,0,s*1.4); c.quadraticCurveTo(-s*.16,s*.16,-s,0); c.quadraticCurveTo(-s*.16,-s*.16,0,-s*1.4); c.fill() },
    lanterns(b) { c.rotate(Math.sin(b.t)*.12); c.globalAlpha=.18; c.beginPath(); c.arc(0,0,30,0,7); c.fill(); c.globalAlpha=1; c.beginPath(); c.moveTo(-9,-13); c.lineTo(9,-13); c.lineTo(13,2); c.lineTo(8,14); c.lineTo(-8,14); c.lineTo(-13,2); c.fill(); c.fillStyle='#7c1f3c'; c.fillRect(-9,-16,18,4); c.fillRect(-7,13,14,3); c.fillStyle='#fff3d6'; c.fillRect(-4,-5,8,13) }
  }[kind]??(()=>{})
  return {size,set(n) { rate=n },frame(dt) {
    if(!w) size()
    if(bits.length<(w<700?26:46)*rate&&r()<dt*14) bits.push(spawn())
    c.setTransform(dpr,0,0,dpr,0,0); c.clearRect(0,0,w,hgt)
    for(let i=bits.length;i--;) {
      const b=bits[i]; b.t+=dt; b.y+=(rise?-34:kind==='stars'?26:44)*b.z*dt; b.x+=(b.drift+Math.sin(b.t*1.4)*18)*dt
      if(rise?b.y<-60:b.y>hgt+50) { bits.splice(i,1); continue }
      c.save(); c.translate(b.x,b.y); c.scale(b.z,b.z); c.fillStyle=inks[b.c]; draw(b); c.restore()
    }
  }}
}

// One bar for the listener. The lead plays a phrase, and each stroke given back
// lights a pane. All it ever says about a miss is that the phrase comes again.
function answerBar(song,{tap,listen}) {
  const said=h('h2.ask',{'aria-live':'polite'}), panes=h('div.panes',{'aria-hidden':'true'}), drum=h('button.tapdrum',{'aria-label':'Drum'},icon('drum'))
  const el=h('div.answer',{hidden:true},said,panes,h('div.row',drum,h('button.strip',{onclick:listen},'Just listen')))
  // A finger and the space bar are timed from the moment they come down. A click
  // without either comes from an assistive tool.
  drum.addEventListener('click',e=>{ if(e.detail===0) tap(e) })
  const name=leads[song.lead]??'Inez'
  let drawn=[], words=''
  return {el,drum,show(turn,t) {
    const on=turn.phase!=='before'&&!(turn.phase==='on'&&t>turn.on+3)
    el.hidden=!on
    if(!on) return
    if(drawn.length!==turn.phrase.notes.length) { drawn=turn.phrase.notes.map(n=>h('i.pane'+(n.len>=1?'.wide':''),{style:{'--at':n.at/4}})); fill(panes,drawn) }
    const all=turn.phase==='on'&&turn.good, calling=turn.phase==='call', into=((t-turn.start)%4+4)%4
    const now=all?'The band has your part':turn.phase==='on'?'The band goes on':turn.phase==='turn'?'Your turn':turn.round>1?name+' plays it again':name+' has a bar for you'
    if(now!==words) { words=now; said.textContent=now }
    put(el,'.yours',turn.phase==='turn'); put(el,'.all',all)
    turn.phrase.notes.forEach((n,i)=>{ put(drawn[i],'.lit',turn.hits[i]||all); put(drawn[i],'.called',calling&&t>=turn.start&&into>=n.at&&into<n.at+.45) })
  }}
}

export function window(ctx,{id=null,song:given=null,preview=false}={}) {
  let song=given, playing=null, raf=0, last=0, opened=false, air=null, gone=false
  const card=h('div.forcard'), sky=h('canvas.drift',{'aria-hidden':'true'}), banner=h('div.banner',{'aria-live':'polite'}), after=h('div.afterwards',{hidden:true})
  const leaf=side=>h('div.leaf.'+side,{'aria-hidden':'true'},h('i'),h('i'),h('i'))
  const room=h('div.room',{'aria-hidden':'true'},h('i.wall.up'),h('i.wall.low'),h('i.wall.west'),h('i.wall.east'),h('div.casement',leaf('west'),leaf('east')),h('div.sill',h('span.plant',icon('lantern'))))
  const reply=h('div.reply')
  const el=h('section.sheet.window',{'aria-label':'A serenade'},h('div.night',{'aria-hidden':'true'}),sky,room,banner,reply,card,after,preview&&h('button.round.leave',{'aria-label':'Back',onclick:()=>ctx.close()},icon('back')))

  function tint() { const [a,b,c]=light[song?.window]??light.violet; el.style.setProperty('--glow',a); el.style.setProperty('--wall',b); el.style.setProperty('--shutter',c) }
  function knock() {
    fill(card,h('div.envelope.cut.b.on-paper',h('p.to','For'),h('h1',song.for),h('span.stampseal',icon('seal'))),
      h('p.hush','There is a band outside your window'),
      h('button.ticket.red',{data:{first:''},onclick:open},'Open the shutters'))
    el.classList.add('knocking'); tint()
    card.querySelector('button').focus({preventScroll:true})
  }
  function dark(code) {
    el.classList.add('dark')
    const missing=code==='no_song'
    fill(card,h('h1.plate',missing?'Nobody is outside tonight':'The street is out of reach'),
      h('p.hush',missing?'This serenade was taken back, or the link lost a letter on the way. Ask the person who sent it.':'We could not fetch the song. It is still there. Check your connection and try again.'),
      missing?h('button.ticket',{onclick:into},'Walk into Bellwater'):h('button.ticket',{onclick:()=>{ el.classList.remove('dark'); fetchSong() }},'Try again'))
  }
  async function fetchSong() {
    fill(card,h('p.hush','Somebody is coming down the street'))
    try { const r=await ctx.server.song(id); if(gone) return; song=r.song; knock() } catch(e) { if(!gone) dark(e.code) }
  }
  async function open() {
    if(opened) return
    opened=true
    ctx.sound?.unlock?.()
    el.classList.remove('knocking'); el.classList.add('open')
    ctx.world?.shot?.('serenade')
    ctx.world?.serenade?.(song)
    air=drift(sky,song.gift,song.window); if(ctx.settings.still) air=null
    setTimeout(sing,ctx.settings.still?100:1500)
  }
  // Someone who was given a song may play one bar of it. So may anyone who tries the sample.
  const answers=!preview||preview==='sample'
  let sung=-2, bar=null
  const waiting=()=>playing?.turn&&(playing.turn.phase==='call'||playing.turn.phase==='turn')
  function strike(e) {
    if(!waiting()) return
    playing.tap(e.timeStamp)
    if(bar) { bar.drum.classList.remove('struck'); void bar.drum.offsetWidth; bar.drum.classList.add('struck') }
  }
  const key=e=>{ if(e.code!=='Space'||!waiting()) return; e.preventDefault(); e.stopPropagation(); if(!e.repeat) strike(e) }
  el.addEventListener('pointerdown',e=>{ if(waiting()&&!e.target.closest?.('.strip,.leave')) { e.preventDefault(); strike(e) } })
  if(answers) addEventListener('keydown',key,true)
  function sing() {
    if(gone) return
    after.hidden=true; sung=-2; el.classList.remove('over')
    bar=answers?answerBar(song,{tap:strike,listen:()=>playing?.listen()}):null
    fill(reply,bar?.el)
    playing=performance(ctx,song,{turn:answers,beat(_,{line,t,pass}) {
      if(bar&&playing?.turn) bar.show(playing.turn,t)
      air?.set(clamp(t/12)*.6+(pass>1?.4:0))
      const now=pass?line:-1
      if(now===sung) return
      sung=now
      if(now<0) fill(banner,pass?null:h('h2.titleline',song.title))
      else fill(banner,h('p.sungline',song.lines[now].split(' ').map((w,i)=>h('span',{style:{'--i':i}},w+' '))))
    },end:finish})
  }
  function finish() {
    playing=null; fill(banner); fill(reply); el.classList.add('over'); air?.set(.5)
    fill(after,h('div.keepsake.cut.b.on-paper',h('h2',song.title),h('ol',song.lines.map(l=>h('li',l))),
        h('p.unsigned',preview?song.for+' will not be told who sent it.':'Whoever sent this did not sign it, and we do not know who they are either.')),
      h('div.row',h('button.ticket.red',{onclick:sing},icon('horn'),'Play it again'),
        preview?h('button.strip',{onclick:()=>ctx.close()},preview==='sample'?'Write one of your own':'Back to the link')
        :[h('button.strip',{onclick:()=>{ clean(); ctx.open('serenade',{instead:true}) }},icon('letter'),'Send one to somebody'),h('button.strip',{onclick:into},icon('drum'),'Walk these streets yourself')]))
    after.hidden=false
  }
  const clean=()=>{ if(location.hash.startsWith('#song=')) history.replaceState(null,'',location.pathname+location.search) }
  function into() { clean(); ctx.open('title',{instead:true}) }
  function frame(now) {
    if(gone) return
    const dt=Math.min(.05,(now-last)/1000); last=now
    if(opened) air?.frame(dt)
    raf=requestAnimationFrame(frame)
  }
  raf=requestAnimationFrame(frame)
  const resize=()=>air?.size()
  addEventListener('resize',resize)
  song?knock():fetchSong()
  return {el,focus:el.querySelector('button'),shot:'serenade',back:preview?()=>ctx.close():()=>{},
    close() { gone=true; cancelAnimationFrame(raf); removeEventListener('resize',resize); removeEventListener('keydown',key,true); playing?.stop(); ctx.world?.serenade?.(null) }}
}
