import {exchangeBeats} from './music.mjs'
import {names} from './booking.mjs'
import {instincts,matchTap} from './instinct.mjs'

let serial=0
export function streetBand(g,ask){
 const dialog=instincts(g,ask)
 const card=document.createElement('div')
 card.className='phrase'
 card.innerHTML=`<div class="barcopy"><strong></strong><span></span></div>
  <div class="rhythm" hidden><div class="taps"></div><b></b></div>
  <button type="button" class="replyPad">Play back</button>`
 card.hidden=true
 document.getElementById('walk').append(card)
 const label=card.querySelector('strong'),line=card.querySelector('span'),pad=card.querySelector('button')
 const rail=card.querySelector('.rhythm'),chart=card.querySelector('.taps'),cursor=rail.querySelector('b')
 const touch=matchMedia('(pointer:coarse)').matches
 const hints={bass:'Give me a steady pulse.',brass:'Three taps. Breathe. One more.',keys:'Leave a gap for the reeds.'}
 let target=null,beat=0,extra=0,hits=[],pattern=[],offset=0
 function text(el,message){if(el.textContent!==message)el.textContent=message}
 function cancel(){
   dialog.cancel();g.exchange=null;rail.hidden=true;card.hidden=true
 }
 function tap(){
   if(!target||card.hidden||g.concert||g.tour.blocked||g.company.open||document.querySelector('dialog[open]'))return
   const live=g.exchange
   if(live?.phase==='call'){
     const elapsed=(g.audioBeat?.()??beat)-live.start-4
     if(elapsed<-.28||elapsed>=4)return
     g.strike++
     // Calibrate one small reaction delay on the first attack. The
     // remaining intervals must still match this musician's own pattern.
     if(!hits.some(Boolean)&&!extra&&elapsed<.72)offset=Math.min(.43,Math.max(-.16,elapsed))
     const i=matchTap(pattern,hits,elapsed-offset)
     if(i===-1)extra++
     else chart.children[i].classList.add('hit')
     pad.classList.add('struck')
     setTimeout(()=>pad.classList.remove('struck'),110)
     return
   }
   if(live)return
   dialog.cancel()
   const kind=target.kind
   g.exchange={id:++serial,kind,start:Math.ceil(beat+.40),phase:'call'}
   pattern=exchangeBeats[kind]
   extra=0;offset=0;hits=pattern.map(()=>false)
   chart.replaceChildren()
   for(const offset of pattern){
     const tick=document.createElement('i')
     tick.style.left=offset*25+'%';chart.append(tick)
   }
   target.expression='listen';target.actingUntil=g.exchange.start+8
   rail.hidden=false
 }
 function key(e){
   if(e.code!=='Space'||e.repeat||card.hidden||document.querySelector('dialog[open]'))return
   e.preventDefault();tap()
 }
 pad.onpointerdown=e=>{e.preventDefault();tap()}
 pad.onclick=e=>{if(!e.detail)tap()}
 window.addEventListener('keydown',key)
 function update(candidate,dt,now){
   beat=now
   dialog.tick(beat,dt)
   const near=g.players.filter(a=>Math.hypot(a.x-g.lead.x,a.y-g.lead.y)<150)
   const active=g.exchange
   target=active?near.find(a=>a.kind===active.kind):candidate
   if(g.concert||g.tour.completed||g.company.open||g.tour.blocked||!target){
     if(!card.hidden||active)cancel()
     return
   }
   const kind=target.kind
   const note=dialog.notice?.kind===kind?dialog.notice:null
   if(active){
     const elapsed=beat-active.start
     card.hidden=false
     if(active.phase==='call'){
       const turn=elapsed>=3.54
       const phase=Math.max(0,turn?elapsed-4:elapsed)
       const progress=Math.min(1,phase/4)
       cursor.style.left=(9+progress*82)+'%'
       rail.classList.toggle('yourTurn',turn)
       text(label,turn?'Your turn':names[kind]+' plays')
       text(line,turn?(touch?'Tap the drum on the marks':'Hit Space on the marks'):'Listen, then copy the four notes')
       text(pad,turn?'Drum':elapsed>2.5?'Ready':'Listen')
       for(let i=0;i<4;i++)chart.children[i].classList.toggle('pulse',Math.abs(phase-pattern[i])<.20)
       if(elapsed>=8){
         const success=hits.filter(Boolean).length>=3&&extra<=1
         g.exchange={...active,phase:success?'answer':'decline',start:Math.ceil(beat+.14)}
         target.expression=success?'answer':'wait';target.actingUntil=beat+4
         if(!target.joined)dialog.choose(target,'reply',beat,success?'matched':'missed')
         else if(success)g.company.act(kind,'rehearse')
         rail.hidden=true
       }
     }else{
       const success=active.phase==='answer'
       text(label,(success?'In time':'Try again')+(note?.live?' · AI':''))
       text(line,note?.line|| (success?'Listen to the two parts together.':'Wait for the second bar, then tap.'))
       text(pad,hits.filter(Boolean).length+' of 4')
       if(elapsed>3.7)g.exchange=null
     }
     return
   }
   // Leave the street free once the musician has taken a place.
   card.hidden=target.joined&&!note
   if(card.hidden)return
   text(label,names[kind]+(note?.live?' · AI':''))
   text(line,note?.line||hints[kind])
   text(pad,target.joined?'Rehearse':touch?'Echo':'Echo · Space')
 }
 return {update,cancel,destroy(){cancel();dialog.destroy();card.remove();window.removeEventListener('keydown',key)}}
}
