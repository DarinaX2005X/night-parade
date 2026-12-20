import {loadBand,closeLayer} from './live.mjs'
import {setupChapter} from './chapter.mjs'
import {journey,companyFor} from './journey.mjs'
import {demoLetter} from './dedication.mjs'
import {createMusic} from './music.mjs'
import {createFoley} from './foley.mjs'
import {lenses,snapshot,testTurn} from './turn.mjs'
import {createInput} from './camera.mjs'
import {booking,beatLength,names,instruments,gigs} from './booking.mjs'
import {zones} from './map.mjs'
import {paintWorld,warmStage} from './scene.mjs'
import {studio} from './studio.mjs'

const $=id=>document.getElementById(id)
const panel=$('panel'),canvas=$('city')
let current='home', g, cam, input, time=0, last=0, lag=0, endBeat=0
let context,scoreGain,fxGain,music,foley,blind=false,silentOrigin=0
let trip,turn,depth=true,frozen=false
let msg='',until=-1,paused=false
function load(key,fallback) {
 try{return JSON.parse(localStorage.getItem('parade.v1.'+key))??fallback}catch{return fallback}
}
function save(key,value) {
 try{localStorage.setItem('parade.v1.'+key,JSON.stringify(value))}catch{}
}
const best=load('best',{})
for(const id of ['score','fx','calm','layer']){
 const el=$(id),prop=['calm','layer'].includes(id)?'checked':'value'
 el[prop]=load(id,id==='layer'?true:id==='calm'?matchMedia('(prefers-reduced-motion:reduce)').matches:el.value)
 el.oninput=()=>{save(id,el[prop]);volumes();dressControls()}
}
function dressControls(){
 for(const id of ['score','fx']){
   $(id).style.setProperty('--level',$(id).value+'%')
   $(id+'Out').value=$(id).value
 }
 $('viewName').textContent=$('layer').checked?'3D · Street camera':'2D · Paper cut'
 $('calmName').textContent=$('calm').checked?'Steady camera':'Follow the band'
}
dressControls()
function volumes(){
 if(!context)return
 scoreGain.gain.setTargetAtTime(+$('score').value*.0087,context.currentTime,.018)
 fxGain.gain.setTargetAtTime(+$('fx').value*.01875,context.currentTime,.018)
}
function stop(){
 music?.stop();foley?.stop()
 music=foley=null;blind=false
}
function play(mix){
 stop()
 silentOrigin=time
 try {
   if(!context){
     context=new AudioContext()
     scoreGain=context.createGain();scoreGain.connect(context.destination)
     fxGain=context.createGain();fxGain.connect(context.destination)
     volumes()
   }
   context.resume().catch(()=>{blind=true})
   music=createMusic(context,scoreGain)
   if(current==='walk')foley=createFoley(context,fxGain)
   music.update(mix);music.start()
   foley?.cue('go')
 }catch(e){
   console.warn('Audio unavailable',e)
   stop();blind=true
 }
}
const room=studio(play,stop,()=>!!music,best)
function show(next){
 closeLayer()
 if(panel.open)panel.close()
 if($('mail').open)$('mail').close()
 paused=false;turn=null;frozen=false
 $('compare').hidden=true
 trip?.destroy();trip=null
 input?.destroy();input=null
 stop()
 $(current).hidden=true
 current=next;$(current).hidden=false
 last=0;lag=0
 $(next).scrollTop=0
 if(next==='room'){room.warm();room.sync()}
}
function home(){
 show('home')
 const list=[]
 if(best.full)list.push('Best crowd · '+best.full)
 if(best.brass)list.push('Fastest brass · '+best.brass.toFixed(1)+'s')
 $('record').textContent=list.join('   ·   ')
 $('record').hidden=!list.length
}
function begin(mode,{lesson=false,live=false,agency=false}={}){
 show('walk')
 const company=companyFor(mode,live)
 g=booking(mode,{company,lesson,damaged:mode==='full'})
 g.live=live;g.agency=agency;g.audioBeat=()=>music&&!blind?music.beat():g.beat;cam=lenses();input=createInput(canvas)
 trip=journey(g,input,{startSet,onReplay:()=>queueMicrotask(repeat),skin:s=>g.costume=s,saveLesson:()=>save('lesson',true)})
 trip.update(0,0)
 msg='';until=-1;endBeat=0
 $('aim').textContent=mode==='roam'?'Find the band in Low Moon':mode==='full'?'Take 12 listeners north to Moon Shell':'Bring Inez and 3 listeners to Moon Shell'
 if(g.gig.letter)$('aim').textContent='Find the '+instruments[g.gig.letter].toLowerCase()+' and stop for two beats'
 $('steerHelp').textContent=matchMedia('(pointer:coarse)').matches?'Drag and hold to walk. Lift to stop.':'Move with arrows, WASD or drag anywhere'
 $('startHelp').hidden=!!company||lesson
 timeDone=false
 $('lastSong').hidden=true
 play(g.mix())
 hud()
}
function startSet(show){
 input.clear()
 g.concert={...show,time:0}
 const mix=g.mix()
 music?.update({...mix,opener:show.opener,letter:show.letter,rehearsal:show.rehearsal})
 endBeat=music?.finale()??(time-silentOrigin)/beatLength+17
 foley?.cue('finale',endBeat)
}
function startFirst(){begin('full',{lesson:!load('lesson',false)})}
function repeat(){begin(g.mode,{lesson:!!g.lesson,live:g.live,agency:g.agency})}
setupChapter((live,agency=false)=>begin('chapter',{live,agency}))
$('tour').onclick=()=>begin('tour')
function openPanel(title,settings,buttons,detail=''){
 $('headline').textContent=title
 $('settings').hidden=!settings
 $('outcome').hidden=!detail
 $('outcome').innerHTML=detail
 $('responses').replaceChildren()
 for(const [i,[label,fn]] of buttons.entries()){
   const b=document.createElement('button')
   if(i===0)b.className='ticket'
   b.textContent=label;b.onclick=fn
   $('responses').append(b)
 }
 panel.showModal()
}
function resume(){
 panel.close()
 input?.clear()
 paused=false;last=0
 if(music)context.resume().catch(()=>{blind=true})
}
function pause(){
 if(current!=='walk'||paused||panel.open||trip?.blocked())return
 if(turn){if(!frozen)toggleFreeze();return}
 paused=true;input.clear();trip?.stop()
 context?.suspend()
 const buttons=[['Resume',resume],['Restart walk',repeat],['Replay lesson',()=>begin('full',{lesson:true})]]
 if(g.mode!=='brass'&&!g.company)buttons.push(['Play Brass at Midnight',()=>begin('brass')])
 if(g.mode!=='full'&&!g.company)buttons.push(['Play Full House',()=>begin('full')])
 buttons.push(['Back to title',home])
 openPanel(g.gig.title,true,buttons)
}
function finish(){
 paused=true
 stop()
 if(g.phase==='lost'){
   openPanel('Copper gave way',false,[['Try the wide quay',repeat],['Back to title',home]],
     '<p>The band and crowd overloaded the cracked boards. The ferry crew got everyone out.</p><p>Take the right crossing, or turn back as the strain builds.</p>')
   return
 }
 if(g.lesson)save('lesson',true)
 const stage=g.lead.arrived
 const count=stage?g.arrived:0
 const crew=g.players.filter(p=>p.arrived).map(p=>names[p.kind])
 if(g.gig.letter){
   const target=g.gig.letter,performer=names[target]
   const hint=(!stage?'Reach Moon Shell before the clock runs out.':!g.answered?'Stop for two beats after '+performer+' joins. Then lead the band to the stage.':performer+' was still on the road. Let the group catch up before you go on.')
   if(g.success){
     best[target]=true;save('best',best)
   }
   const line=g.success?'You brought '+performer+'’s answer to the stage. Play it again in Soundcheck with a new band.':hint
   const buttons=[['Try again',()=>begin(g.mode)],['Next letter',()=>{home();openLetters(target==='brass'?'keys':'brass')}],['Back to title',home]]
   if(g.success)buttons.unshift(['Mix the answer',()=>{room.arrange(target);show('room')}])
   openPanel(g.success?g.gig.title:'Unanswered',false,buttons,'<p><b>'+count+' listeners at Moon Shell</b></p><p>'+line+'</p>')
   return
 }
 const brass=g.mode==='brass'
 let title=g.success?(brass?'Brass at Midnight':'Full House'):!stage?'Missed the curtain':brass&&!crew.includes('Inez')?'Missing trumpet':'A smaller crowd'
 const text=!stage?'Follow the river to a crossing, then turn toward the lit shell.':
   !g.success?(brass&&!crew.includes('Inez')?'Inez plays by the narrow bridge. Walk close to bring her along.':
   g.route==='copper'?'The bridge held up your crowd. Try the wide quay or wait before stepping on stage.':'Stay near your listeners. Give the last few time to catch up before going on stage.'):
   brass?'You caught the trumpet call in time. Can a wider route bring a bigger house?':
   crew.includes('Inez')?'Try a faster set with Inez. Her next show needs just three listeners.':'Inez is playing by the narrow bridge. Bring her to the next show.'
 const other=brass?'full':'brass'
 const next=[['Try again',()=>begin(g.mode)],['Play '+gigs[other].title,()=>begin(other)]]
 if(g.success)next.reverse()
 const buttons=[...next,['Free walk',()=>begin('roam')],['Back to title',home]]
 if(g.success&&!g.lesson){
   if(brass)best.brass=Math.min(best.brass||Infinity,g.atStage)
   else best.full=Math.max(count,best.full||0)
   save('best',best)
 }
 const breakdown=stage?'<p><b>'+count+' of '+g.count+' listeners made it</b><br>'+['Mara',...crew].join(' · ')+'<br>'+zones[g.route||'stage']+' in '+g.atStage.toFixed(1)+'s</p>':''
 openPanel(title,false,buttons,breakdown+'<p>'+text+'</p>')
}
panel.oncancel=e=>{
 e.preventDefault()
 if(current==='home')panel.close()
 else if(g.phase==='lost'||(g.phase==='finale'&&endBeat&&timeDone))home()
 else resume()
}
$('pause').onclick=pause
$('options').onclick=()=>openPanel('Settings',true,[['Done',()=>panel.close()],['Replay lesson',()=>begin('full',{lesson:true})]])
$('go').onclick=startFirst
$('explore').onclick=()=>begin('roam')
$('band').onclick=()=>show('room')
const releases=new Map()
let request='brass'
function refreshLetter(){
 const brass=request==='brass', released=releases.has(request)
 for(const b of $('editions').children)b.setAttribute('aria-pressed',b.dataset.part===request)
 $('from').textContent=brass?'Inez · Trumpet':'Sol · Accordion'
 $('phrase').textContent=brass?'Two taps, then a leap':'Down the tide and back'
 $('clue').textContent=music?'Stop':'Listen'
 $('access').textContent=released?'The tune is open to the city. The public score leaves out the order. Walk up to '+names[request]+', stop for two beats, then reach Moon Shell.':
   'One patron pays the artist 0.01 testnet TAZ. Everyone gets the gig with no buyer name on the score. Test coins have no value.'
 $('commission').textContent=released?'Play as a listener':'Simulate a commission'
}
function openLetters(part='brass'){
 request=part
 refreshLetter()
 $('mail').showModal()
}
$('letters').onclick=()=>{$('chapterDoor').close();openLetters()}
$('mailBack').onclick=()=>$('mail').close()
$('mail').onclose=()=>{if(current==='home')stop()}
for(const b of $('editions').children)b.onclick=()=>{stop();request=b.dataset.part;refreshLetter()}
$('clue').onclick=()=>{
 if(music)stop()
 else play({letter:request,brass:request==='brass',keys:request==='keys',bass:false,zone:'lane',crowd:0,previews:{}})
 refreshLetter()
}
$('commission').onclick=()=>{
 stop()
 if(releases.has(request)){
   const score=releases.get(request)
   begin(score.part==='brass'?'knocks':'tide')
 }else{
   const score=demoLetter(request)
   releases.set(score.part,score)
   refreshLetter()
 }
}
$('atlas').onclick=()=>show('chart')
for(const el of document.querySelectorAll('[data-home]'))el.onclick=home
const map=$('scrollmap')
$('zoom').onclick=()=>{
 const big=map.classList.toggle('zoomed')
 $('zoom').textContent=big?'Fit map':'Zoom in'
 map.scrollLeft=(map.scrollWidth-map.clientWidth)/2;map.scrollTop=(map.scrollHeight-map.clientHeight)/2
}
let drag
map.onpointerdown=e=>{
 if(!map.matches('.zoomed')||e.pointerType!=='mouse')return
 map.setPointerCapture(e.pointerId)
 drag=[e.clientX+map.scrollLeft,e.clientY+map.scrollTop]
}
map.onpointermove=e=>{if(drag){map.scrollLeft=drag[0]-e.clientX;map.scrollTop=drag[1]-e.clientY}}
map.onlostpointercapture=()=>{drag=null}
window.addEventListener('keydown',e=>{
 if(document.querySelector('dialog[open]')||e.repeat)return
 if(e.key==='Escape'){
   e.preventDefault()
   current==='walk'&&!turn?pause():home()
 }
 if(current==='walk'&&e.code==='KeyR')turn?resetTurn():repeat()
 if(current==='home'&&e.key==='Enter'&&e.target===document.body)startFirst()
})
function interrupt(){
 if(current==='walk'){
   if(trip?.blocked()){trip.stop();context?.suspend()}
   else pause()
 }
 if(current==='room'){stop();room.sync()}
 if($('mail').open){stop();refreshLetter()}
}
window.addEventListener('focus',()=>{if(current==='walk'&&!paused&&music)context?.resume().catch(()=>{blind=true})})
window.addEventListener('blur',interrupt)
window.addEventListener('pagehide',interrupt)
document.addEventListener('freeze',interrupt)
document.addEventListener('visibilitychange',()=>{if(document.hidden)interrupt()})

function set(id,s){if($(id).textContent!==s)$(id).textContent=s}
function hud(){
 const final=g.phase==='finale', grace=g.phase==='grace', roam=g.city
 if(g.tour){
   $('hud').hidden=!!g.concert
   $('startHelp').hidden=$('countbox').hidden=true
   $('lastSong').hidden=!g.concert
   if(g.concert)set('lastSong',g.concert.title+' · '+names[g.concert.opener]+' opens')
   set('task',g.tour.task);set('progress',g.tour.progress);set('prompt','')
   return
 }
 if(g.phase==='breaking'||g.phase==='lost'){
   $('hud').hidden=$('lastSong').hidden=$('startHelp').hidden=true
   set('prompt','');return
 }
 $('hud').hidden=final||!!turn
 $('startHelp').hidden=g.clock||g.lesson
 $('countbox').hidden=roam||g.lesson&&!grace
 const got=g.players.some(a=>a.kind==='brass'&&a.joined)
 set('task',roam?g.district?.name||'Low Moon':grace?'Last call':g.mode==='brass'?(got?'Inez + 3 to Moon Shell':'Find Inez + 3 listeners'):'12 listeners to Moon Shell')
 const info=grace?g.arrived+' of '+g.count+' on stage':g.count+' following'+(g.queued?' · '+g.queued+' waiting':roam?' · '+g.players.filter(a=>a.joined).length+' of 3 players':' · '+zones[g.zone])
 set('progress',info)
 if(!roam){
   set('clock',Math.ceil(g.remaining)+'s')
   $('clock').style.color=g.remaining<=6?'#ff8970':''
 }
 const atFork=g.lead.y<=1130 && g.lead.y>=825
 const steer=atFork?(g.mode==='brass'&&!got?'Go left for Inez':g.bridge?'Heavy crowd? Take the wide quay':'Left for speed, right for a crowd'):g.zone==='stage'?'Wait for the crowd or go on stage':''
 if(g.bridge?.state==='strain'){
   set('progress','Bridge strain · '+Math.round(g.bridge.load*100)+'%')
   set('prompt',g.bridge.load>.38?'Turn back! The boards are cracking':'Weak timber · Watch the load')
   return
 }
 if(g.gig.letter&&!grace){
   const target=g.gig.letter
   const joined=g.players.some(a=>a.kind===target&&a.joined)
   set('task',g.answered?'To Moon Shell':joined?'Stop for two beats':'Find the '+instruments[target].toLowerCase())
   const hint=g.answered?'Take '+names[target]+' to the stage':joined?(g.hold>beatLength?'One more beat':'Release to answer the call'):names[target]+' plays by the '+(target==='brass'?'narrow bridge':'wide quay')
   if(!final && g.clock && time>=until){set('prompt',hint);return}
 }
 set('prompt',final||!g.clock?'':time<until?msg:grace?(g.arrived===g.count?'Everyone made it':'Waiting for the last listeners'):roam?'':steer)
 $('lastSong').hidden=!final
 if(final)set('lastSong',g.lead.arrived?'Moon Shell  ·  '+g.arrived+' in the crowd':'The curtain fell')
}
let timeDone=false
function selectView(on){
 depth=on
 $('original').setAttribute('aria-pressed',!on)
 $('depth').setAttribute('aria-pressed',on)
 if(frozen) drawTurn(0)
}
function toggleFreeze(){
 frozen=!frozen
 $('hold').textContent=frozen?'Continue':'Freeze'
 last=0
}
function resetTurn(){
 turn=testTurn()
 g=turn.game;g.study=true
 cam=lenses()
 frozen=false;lag=0;last=0
 $('hold').textContent='Freeze'
}
function motion(){
 show('walk')
 resetTurn()
 $('prompt').textContent=''
 $('startHelp').hidden=$('hud').hidden=$('lastSong').hidden=true
 $('compare').hidden=false
 selectView(true)
}
function drawTurn(dt){
 lag+=dt
 while(lag>=1/60){
   snapshot(g);turn.walk();lag-=1/60
 }
 if(turn.done())resetTurn()
 const t=g.t+lag
 paintWorld(canvas,g,cam,t/beatLength,t,dt,false,room.skin,null,depth,lag*60)
}
$('turn').onclick=motion
$('again').onclick=resetTurn
$('hold').onclick=toggleFreeze
$('original').onclick=()=>selectView(false)
$('depth').onclick=()=>selectView(true)
function scene(dt,beat,reduced){
 const {ix,iy,stick}=trip.steer(input.read(),dt,$('calm').checked)
 if(trip.blocked()){input.clear();return}
 g.fast=trip.fast()&&!!(ix||iy)
 if(!g.concert){
   lag+=dt*(g.fast?2.6:1)
   while(lag>=1/60){snapshot(g);g.advance(ix,iy);lag-=1/60}
 }else g.concert.time+=dt
 trip.update(dt,beat)
 if(g.phase==='finale')g.showTime=(g.showTime||0)+dt
 const mix=g.mix()
 if(g.concert)Object.assign(mix,{opener:g.concert.opener,letter:g.concert.letter,rehearsal:g.concert.rehearsal})
 else if(g.company)mix.rehearsal=!!g.tour.rehearsal||g.company.snapshot().rehearsed.length>0
 music?.update(mix)
 foley?.update({bridge:g.bridge,district:mix.district,shift:g.tour?.shift??0,zone:g.zone,crowd:g.phase==='finale'?mix.crowd:g.count,beat,queue:g.phase==='finale'?0:g.queued,speed:g.lead.speed,stride:g.lead.stride})
 for(const e of g.events){
   if(e.kind==='join'){
     msg=names[e.data]+' joins on '+instruments[e.data].toLowerCase()
     until=time+1.55
     foley?.cue('join')
   }
   if(e.kind==='answer'){msg=g.gig.title+' · Answer learned';until=time+1.6;foley?.cue('join')}
   if(e.kind==='split'){msg='The crowd is queuing';until=time+1.6;foley?.cue('split')}
   if(e.kind==='stage'){g.atStage=e.time;until=-1}
   if(e.kind==='end'){
     timeDone=false
     if(g.lead.arrived){
       endBeat=music?.finale()??beat+17
       foley?.cue('finale',endBeat)
     }else{
       endBeat=beat+2.5;foley?.cue('miss')
     }
   }
 }
 g.events.length=0
 paintWorld(canvas,g,cam,beat,time,dt,reduced,g.costume||room.skin,stick,$('layer').checked,lag*60)
 const beatIndex=Math.floor(beat)%4
 if($('lightsBeat').dataset.beat!=beatIndex){
   $('lightsBeat').dataset.beat=beatIndex
   Array.from($('lightsBeat').children).forEach((el,i)=>el.classList.toggle('on',reduced||i===beatIndex))
 }
 hud()
 if(g.phase==='lost'){finish();return}
 if(g.concert && (beat>=endBeat||g.concert.time>13)){
    g.concert=null
    play(g.mix())
    g.tour.resume()
    hud()
 }
 if(g.phase==='finale' && (beat>=endBeat||g.showTime>13)){timeDone=true;finish()}
}
function frame(now){
 const dt=last?Math.min(.2,(now-last)/1000):0
 last=now
 if(!paused && (current==='room'||current==='walk')){
   time+=dt
   const beat=music&&!blind?music.beat():(time-silentOrigin)/beatLength
   if(current==='room'){
     music?.update(room.mix)
     room.paint(time,beat,$('calm').checked)
   }else if(turn){if(!frozen)drawTurn(dt)}else scene(dt,beat,$('calm').checked)
 }
 requestAnimationFrame(frame)
}
home()
loadBand()
if(location.search==='?motion')motion()
else if(location.search==='') {
   // Do expensive static painting once while the menu is idle.
   const warm=()=>{if(current==='home'){lenses();warmStage()}}
   if('requestIdleCallback' in window)requestIdleCallback(warm,{timeout:2400})
   else setTimeout(warm,450)
}
if(location.search==='?band')show('room')
if(location.search==='?map')show('chart')
if(location.search==='?story')$('story').click()
if(location.search==='?tour')$('tour').focus()
if(location.search==='?letters')openLetters()
requestAnimationFrame(frame)

