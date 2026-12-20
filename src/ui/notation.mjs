// A serenade as sheet music. One line of music for each line of the lyric,
// written from the same notes the band plays.
import {h,svg,put} from './dom.mjs'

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
// `t` is a place in the whole performance. Silent browsers keep the same time.
export function performance(ctx,song,{beat:each,end}={}) {
  let run=null, raf=0, stopped=false, t0=0
  const plan={bpm:{tender:84,bright:112,wild:132}[song.mood]??112,beats:20,lines:[0,1,2,3].map(i=>({at:2+i*4,pass:1}))}
  function now() {
    if(run?.base!=null) return ctx.sound.beat()-run.base
    if(run?.lines) return null // the band is still tuning
    return (window.performance.now()-t0)/60000*plan.bpm
  }
  function tick() {
    if(stopped) return
    const t=now()
    if(t!==null) {
      const lines=run?.lines??plan.lines, base=run?.base??0, total=run?.beats??plan.beats
      let i=-1
      lines.forEach((l,k)=>{ if(l.at-base<=t) i=k })
      const into=i<0?0:t-(lines[i].at-base), sung=i>=0&&into<4.6
      each?.(sung?i%4*4+Math.min(into,3.99):-1,{t,total,line:sung?i%4:-1,pass:i<0?0:lines[i].pass??1})
      if(t>=total) { stopped=true; end?.(); return }
    }
    raf=requestAnimationFrame(tick)
  }
  try { run=ctx.sound?.serenade?.(song)??null } catch(e) { console.error(e); run=null }
  t0=window.performance.now(); raf=requestAnimationFrame(tick)
  return {stop() { if(stopped) return; stopped=true; cancelAnimationFrame(raf); run?.stop?.() }}
}
