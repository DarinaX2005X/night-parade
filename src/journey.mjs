import {streetBand} from './rhythm.mjs'
import {stageControls} from './viewControls.mjs'
import {createTour} from './tour.mjs'
import {createLesson} from './lesson.mjs'
import {createCompany} from './company.mjs'
import {ask} from './chapter.mjs'
import {names} from './booking.mjs'
import {atlasPoint} from './districts.mjs'

const $=id=>document.getElementById(id)
export function companyFor(mode,live){
 if(!['tour','chapter'].includes(mode))return null
 return createCompany({chapter:mode==='chapter',saveKey:mode+(live?'.personal':'.local'),ask:live?ask:null})
}
export function journey(g,controls,{startSet,skin,saveLesson,onReplay}){
 let shift=false,rush=false,target=null,wasOpen=false,map=false
 const {company}=g
 const view=stageControls(g)
 const band=company?streetBand(g,g.live&&g.agency?ask:null):null
 const touch=matchMedia('(pointer:coarse)').matches
 const sprint=$('rush'),talk=$('talk')
 const stop=()=>{controls.clear();shift=rush=false}
 const blocked=()=>!!(map||company?.open||g.tour?.blocked)
 function speak(kind){
   if(!company||blocked()||g.concert||g.tour?.showing)return
   stop()
   band?.cancel()
   company.talk(kind,g,stop)
 }
 function press(e){
   if(document.querySelector('dialog[open]'))return
   if(e.code==='ShiftLeft'||e.code==='ShiftRight')shift=true
   if(!e.repeat && e.code==='KeyE' && target)speak(target.kind)
 }
 function lift(e){if(e.key==='Shift')shift=false}
 function cancel(){rush=false}
 function openMap(){
   stop()
   map=true
   const dot=$('position'),pos=atlasPoint(g.lead.x,g.lead.y)
   dot.style.left=pos.x/16.8+'%'
   dot.style.top=pos.y/12+'%'
   $('liveMap').showModal()
   const box=$('chartSurface')
   box.scrollLeft=dot.offsetLeft-box.clientWidth/2+(Math.abs(g.lead.x)<700?12:0)
   box.scrollTop=dot.offsetTop-box.clientHeight/2
 }
 $('closeMap').onclick=()=>$('liveMap').close()
 $('liveMap').onclose=()=>{map=false;stop()}
 $('where').onclick=openMap
 sprint.onpointerdown=e=>{e.preventDefault();sprint.setPointerCapture(e.pointerId);rush=true}
 sprint.onlostpointercapture=sprint.onpointerup=sprint.onpointercancel=cancel
 talk.onclick=()=>target&&speak(target.kind)
 window.addEventListener('keydown',press)
 window.addEventListener('keyup',lift)
 window.addEventListener('blur',stop)
 if(g.lesson) g.guide=createLesson(()=>{
   saveLesson();g.lesson=false;g.guide.destroy();g.guide=null;stop()
 })
 if(company){
   g.tour=createTour({onReplay,streetEncounters:true,chapter:g.mode==='chapter',company,saveKey:'bellwater.'+g.mode+(g.live?'.personal':'.local'),onShow:startSet,onTalk:speak,onCostume:skin})
 }
 function update(dt,beat){
   g.guide?.update(g,dt,beat)
   if(g.tour&&!blocked()&&!g.concert)g.tour.update(g,dt)
   if(wasOpen!==blocked()){stop();wasOpen=blocked()}
   const d=a=>Math.hypot(a.x-g.lead.x,a.y-g.lead.y)
   target=company&&!g.concert?g.players.filter(p=>d(p)<145).sort((a,b)=>Number(a.joined)-Number(b.joined)||d(a)-d(b))[0]:null
   if(target)talk.textContent='Talk to '+names[target.kind]+(touch?'':' · E')
   talk.hidden=!target||!!g.exchange
   band?.update(target,dt,beat)
   view.update()
   sprint.setAttribute('aria-pressed',g.fast?'true':'false')
   $('travel').hidden=!g.city||!!g.concert
 }
 return {steer:view.steer,update,blocked,stop,fast:()=>g.city&&(shift||rush),destroy(){
   stop()
   $('travel').hidden=true
   band?.destroy();view.destroy()
   g.guide?.destroy()
   g.tour?.destroy()
   company?.destroy()
   window.removeEventListener('keydown',press)
   window.removeEventListener('keyup',lift)
   window.removeEventListener('blur',stop)
   if(map)$('liveMap').close()
 }}
}
