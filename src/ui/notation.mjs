// A serenade as sheet music. One line of music for each line of the lyric,
// written from the same notes the band plays.
import {h,svg,put} from './dom.mjs'
import {arrange} from '../sound/tune.mjs'
import {createTurn,GATE} from '../sound/answer.mjs'

const W=400, H=86, L=26, R=14
const X=beat=>L+18+beat/4*(W-L-R-30), Y=degree=>64-degree*4.6
// The head of a note is the small cut star from the drum.
const head=(x,y,long)=>long?`<path d="M${x-9} ${y+1}Q${x-8} ${y-7} ${x+2} ${y-7} ${x+10} ${y-6} ${x+9} ${y} ${x+7} ${y+7} ${x-2} ${y+7} ${x-9} ${y+7} ${x-9} ${y+1}Z"/>`:`<path d="M${x-8} ${y+2}Q${x-6} ${y-7} ${x+3} ${y-6} ${x+9} ${y-5} ${x+7} ${y+1} ${x+4} ${y+7} ${x-3} ${y+6} ${x-8} ${y+6} ${x-8} ${y+2}Z"/>`

export function notation(song,{written=true}={}) {
  const groups=[[],[],[],[]]
  for(const n of song.notes) groups[Math.min(3,Math.floor(n.at/4))].push(n)
  const marks=[]
  const rows=groups.map((notes,i)=>{
    const lines=[0,1,2,3,4].map(k=>`<path class="rule" d="M${L-16} ${28+k*9.2}H${W-R}"/>`).join('')
    const clef=i===0?`<path class="clef" d="M18 78Q10 76 13 69L22 22Q24 8 31 13 34 22 22 38 8 50 12 60 20 68 30 60 33 49 23 48 17 50 19 56" fill="none" stroke-width="3.4" stroke-linecap="round"/>`:''
    const el=svg(lines+`<path class="rule bar" d="M${W-R} 28V65"/>`+clef+notes.map(n=>{
      const at=n.at-i*4, x=X(at), y=Y(n.degree), up=n.degree<6, long=n.len>=2
      return `<g class="note${long?' long':''}" data-at="${n.at}">${head(x,y,long)}<path class="stem" d="${up?`M${x+6.5} ${y}L${x+7.5} ${y-27} ${x+9.5} ${y-27} ${x+9} ${y}Z`:`M${x-8.5} ${y}L${x-9} ${y+26} ${x-7} ${y+26} ${x-6} ${y}Z`}"/>${n.len<1?`<path class="flag" d="${up?`M${x+9} ${y-27}Q${x+18} ${y-20} ${x+15} ${y-9} ${x+13} ${y-17} ${x+9} ${y-19}Z`:`M${x-7} ${y+26}Q${x+3} ${y+19} ${x} ${y+8} ${x-3} ${y+15} ${x-7} ${y+18}Z`}"/>`:''}</g>`
    }).join(''),`0 0 ${W} ${H}`,'stave')
    for(const g of el.querySelectorAll('.note')) marks.push({at:Number(g.dataset.at),g})
    const text=h('p.lyric',song.lines[i]??'')
    return {row:h('div.musicrow',el,text),text}
  })
  const el=h('div.music'+(written?'':'.blank'),{role:'group','aria-label':'The song'},rows.map(r=>r.row))
  return {el,
    // Light everything up to this beat. Below zero clears it.
    at(beat) {
      for(const m of marks) put(m.g,'data-on',beat>=m.at&&beat>=0?'1':null)
      rows.forEach((r,i)=>put(r.row,'.sung',beat>=i*4&&beat<i*4+4))
    },
    // Ink appears as the pen gets there.
    write(beat) { for(const m of marks) put(m.g,'data-ink',beat>=m.at?'1':null); rows.forEach((r,i)=>put(r.row,'.inked',beat>=i*4+.5)) }
  }
}

// Plays a song and reports where the singer is. The band sings the verse
// twice with an introduction, so `beat` is a place in the written music and
// `t` is a place in the whole performance. Silent browsers keep the same time,
// and a speaker that drops out never stops the song.
//
// With `turn`, the song waits after the first verse for somebody to play a bar
// back (see src/sound/answer.mjs). tap(e) is a touch, listen() lets it go on.
export function performance(ctx,song,{beat:each,end,turn:asked=false,judge=0}={}) {
  const tune=arrange(song), turn=asked?createTurn(song,{bpm:tune.bpm}):null
  let run=null, raf=0, stopped=false, t0=0, shift=turn?null:0, seen=-1, still=0, mute=false
  const clock=()=>window.performance.now(), own=at=>(at-t0)/60000*tune.bpm
  function now() {
    if(mute||!run) return own(clock())
    if(run.base===null) { if(clock()-t0>2600) silent(0); return mute?own(clock()):null } // the band is still tuning
    const t=ctx.sound.beat()-run.base
    if(t>seen+1e-4) { seen=t; still=clock() }
    else if(!document.hidden&&clock()-still>1400) silent(Math.max(0,seen))
    return t
  }
  function silent(t) { mute=true; t0=clock()-t*60000/tune.bpm }
  function tick() {
    if(stopped) return
    const t=now()
    if(t!==null) {
      for(const a of turn?.step(t)??[]) {
        if(a.type==='go') { shift=a.at-GATE; if(!mute) run?.go?.(a) } else if(!mute) run?.round?.(a,turn.phrase)
      }
      let i=-1
      tune.lines.forEach((l,k)=>{ if((l.pass>1?l.at+(shift??Infinity):l.at)<=t) i=k })
      const l=tune.lines[i], into=l?t-l.at-(l.pass>1?shift:0):0, sung=!!l&&into<4.6, total=shift===null?Infinity:tune.beats+shift
      each?.(sung?i%4*4+Math.min(into,3.99):-1,{t,total,line:sung?i%4:-1,pass:l?.pass??0})
      if(t>=total) { stopped=true; end?.(); return }
    }
    raf=requestAnimationFrame(tick)
  }
  try { run=ctx.sound?.serenade?.(song,{turn:!!turn})??null } catch(e) { console.error(e); run=null }
  t0=still=clock(); raf=requestAnimationFrame(tick)
  return {
    turn, bpm:tune.bpm,
    // Judged by the moment the finger came down, in the ears of the listener.
    tap(stamp) {
      if(!turn||stopped) return -1
      const t=mute||!run?own(Number.isFinite(stamp)?stamp:clock()):(ctx.sound.beatAt?.(stamp)??ctx.sound.beat())-run.base
      const i=turn.tap(t-judge/1000*tune.bpm/60)
      if(!mute) { ctx.sound?.hit?.({quality:i>=0?'perfect':'good',tier:1,stamp}); if(i>=0) run?.answer?.(turn.phrase.notes[i],turn.phrase) }
      return i
    },
    listen() { turn?.listen() },
    stop() { if(stopped) return; stopped=true; cancelAnimationFrame(raf); run?.stop?.() }
  }
}
