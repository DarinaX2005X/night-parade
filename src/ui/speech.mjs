// People talk where they stand. What they say is printed on a slip of paper
// that hangs over their head. Mara answers in her own handwriting, from the
// place where her drum was.
import {h,put,fill,clamp,hash} from './dom.mjs'
import {icon} from './icons.mjs'

export const nameOf={drum:'Mara',bass:'Kai',brass:'Inez',keys:'Sol',registrar:'Amos Ledger',mara:'Mara',kai:'Kai',inez:'Inez',sol:'Sol'}
export function find(s,who) {
  if(!who) return null
  if(typeof who==='object') return who
  if(who==='mara'||who==='drum') return s.lead
  const kind={kai:'bass',inez:'brass',sol:'keys'}[who]??who
  const b=s.band?.find(m=>m.kind===kind); if(b) return b
  if(who==='registrar'||who==='ledger') return s.registrar??null
  for(const scene of s.scenes??[]) {
    const p=scene.cast?.find(c=>c.id===who||c.name===who); if(p) return p
    if(scene.id===who||scene.type===who) return scene.cast?.[0]??scene
  }
  return s.clerks?.find(c=>c.id===who)??s.crowd?.find(c=>c.id===who)??null
}
export function createSpeech({project,choose,say,leave}) {
  const box=h('div.voices')
  const replies=h('div.replies',{hidden:true,role:'group','aria-label':'Your answer'})
  const live=h('p.sr',{'aria-live':'polite'})
  const bubbles=new Map()
  let key='', sent=null, deep=0
  const view={w:innerWidth,h:innerHeight}
  // Measured when something changes, never while the frame is being drawn.
  const measure=()=>{ view.w=innerWidth; view.h=innerHeight; deep=replies.offsetHeight; for(const b of bubbles.values()) b.w=0 }
  addEventListener('resize',measure)

  function bubble(id,small) {
    const tail=h('i.tail'), name=h('b.who'), text=h('p.said'), wait=h('span.thinking',{hidden:true,role:'img','aria-label':'Thinking'},h('i'),h('i'),h('i'))
    const el=h('div.bubble.cut.on-paper'+(small?'.aside':'')+(hash(id)&1?'.b':''),tail,!small&&name,text,wait)
    box.append(el)
    const b={el,tail,name,text,wait,born:performance.now(),w:0,hgt:0}
    bubbles.set(id,b)
    return b
  }
  function place(b,point,small) {
    if(!b.w) { b.w=b.el.offsetWidth; b.hgt=b.el.offsetHeight }
    const W=view.w, H=view.h, roof=W<720?128:92, seen=point&&point.visible!==false
    const px=seen?point.x:W/2, py=seen?point.y:H*.46
    const left=clamp(px-b.w*.42,14,Math.max(14,W-b.w-14))
    // Never on top of the tickets, never under the answers.
    const floor=small?H*.72:H-(replies.hidden?180:deep+30)
    const top=clamp(py-b.hgt-26,roof,Math.max(roof,floor-b.hgt))
    put(b.el,'transform',`translate(${left.toFixed(1)}px,${top.toFixed(1)}px)`)
    const tx=clamp(px-left,24,b.w-34)
    put(b.tail,'transform',`translateX(${tx.toFixed(0)}px)`); put(b.el,'.loose',!seen||py<top+b.hgt-6)
    put(b.tail,'--lean',clamp((px-left-tx)/90,-1,1).toFixed(2))
  }
  function drop(id) {
    const b=bubbles.get(id); if(!b) return
    bubbles.delete(id); b.el.classList.add('gone'); setTimeout(()=>b.el.remove(),200)
  }
  // `spot` is for voices with no body in the state: a window, a stranger.
  function aside(who,line,spot={}) {
    const id='aside:'+who
    drop(id)
    const others=[...bubbles.keys()].filter(k=>k.startsWith('aside'))
    if(others.length>2) drop(others[0])
    const b=bubble(id,true); b.who=who; b.spot=spot.x==null?null:spot; b.until=performance.now()+clamp(line.length*62,1900,5200)
    b.text.textContent=line; live.textContent=((spot.name??nameOf[who])?(spot.name??nameOf[who])+': ':'')+line
  }
  function answers(t) {
    const options=t.options??[]
    const list=options.map((o,i)=>h('button.reply.cut.on-paper'+(i%2?'.b':'.c'),{onclick:()=>{ if(!sent) choose(o.id) },style:{'--i':i}},h('kbd',String(i+1)),h('span',o.label)))
    let form=null
    if(t.freeText) {
      const input=h('input.field',{type:'text',maxLength:180,autocomplete:'off',enterkeyhint:'send','aria-label':`Say something to ${t.name??nameOf[t.who]??'them'}`,placeholder:'Say it your way'})
      form=h('form.ownwords.cut.c.on-paper',{style:{'--i':list.length},onsubmit:e=>{ e.preventDefault(); const v=input.value.trim(); if(!v||sent) { input.focus(); return } speak(v,input) }},input,h('button.round.gold',{type:'submit','aria-label':'Say it'},icon('horn')))
      input.addEventListener('keydown',e=>{ if(e.key==='Escape') { e.stopPropagation(); input.blur() } })
    }
    const out=options.some(o=>o.id==='bye'||o.id==='later'||options.length===1)
    fill(replies,list,form,form&&h('p.sentto',`What you type goes to the AI service that plays ${t.name??nameOf[t.who]??'them'}. Leave out real names and private things.`),!out&&h('button.word.bye',{onclick:()=>leave()},'Walk on'))
    replies.hidden=false; deep=replies.offsetHeight
  }
  function speak(text,input) {
    sent={line:key,at:performance.now(),text,input}
    input.value=''
    replies.classList.add('sent'); aside('mara',text)
    const done=failed=>{ if(sent?.text!==text) return; sent.done=true; if(failed) { input.value=text; input.focus() } }
    Promise.resolve(say(text)).then(()=>done(false),()=>done(true))
  }
  return {
    el:h('div.speech',box,replies,live),
    // 1 to 9 choose an answer, T moves the pen to the empty line.
    key(n) { const b=replies.querySelectorAll('.reply')[n-1]; b?.click(); return !!b },
    write() { const i=replies.querySelector('input'); i?.focus(); return !!i },
    aside,
    update(s) {
      const t=s.talk, now=performance.now()
      if(!t) {
        if(key) { const held=replies.contains(document.activeElement); drop('talk'); key=''; replies.hidden=true; replies.classList.remove('sent'); sent=null; if(held) document.activeElement?.blur() }
      } else {
        const next=t.who+'|'+t.line+'|'+(t.options??[]).map(o=>o.id+o.label).join('|')+!!t.freeText
        if(next!==key) {
          if(bubbles.get('talk')?.whoKey!==t.who) drop('talk')
          const b=bubbles.get('talk')??bubble('talk')
          b.whoKey=t.who; b.name.textContent=t.name??nameOf[t.who]??''; b.text.textContent=t.line; b.w=0
          b.el.classList.remove('turn'); void b.el.offsetWidth; b.el.classList.add('turn')
          live.textContent=`${b.name.textContent}: ${t.line}`
          const had=replies.contains(document.activeElement)
          key=next; sent=null; replies.classList.remove('sent'); answers(t)
          if(had) replies.querySelector('button,input')?.focus()
        }
        const b=bubbles.get('talk'), thinking=!!(t.pending||t.waiting)||!!(sent&&!sent.done)
        if(put(b.wait,'hidden',!thinking)) { b.text.hidden=thinking; b.w=0 }
        if(sent?.done&&now-sent.at>400) { sent=null; replies.classList.remove('sent') }
        const at=find(s,t.who)
        place(b,at&&project?.(at.x,at.y,(at.z??0)+92))
      }
      for(const [id,b] of bubbles) if(b.until) {
        if(now>b.until) { drop(id); continue }
        const at=find(s,b.who)??b.spot
        place(b,at&&project?.(at.x,at.y,(at.z??0)+90),true)
      }
    }
  }
}
