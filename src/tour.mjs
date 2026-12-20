import { districts, districtAt } from './districts.mjs'
import { walkRoute } from './map.mjs'

const shifts = ['Last ferry', 'Rain watch', 'First shift']
const venues = new Map(districts.map(d => [d.id, d]))
const voices = { drum:'Mara', bass:'Kai', brass:'Inez', keys:'Sol' }
const distance = (a,b) => Math.hypot(a.x-b.x,a.y-b.y)
const still = p => (p.speed || 0) < 10
const moon = districts[0]
const step = (x,y,label,action='stop') => ({x,y,label,action})

// A call asks for a physical situation. Side streets change with the shift.
// Each stop is inside a street or venue seam, never an off-road marker.
export function requests(id,shift) {
  switch (id) {
    case 'moon': return []
    case 'glass': return shift === 1
      ? [step(0,-3820,'Meet Tess under glass'),step(-1180,-3330,'Answer at the terrace')]
      : [step(-1180,-4570,'Call Orry on the ramp'),step(-245,-4570,'Bring 5 up the hill','rally')]
    case 'rail': return [shift === 2 ? step(3780,-3130,'Take the high viaduct','pass')
      : step(3730,-1070,'Follow the clock road','pass'),step(4300,-2260,'Wait for the whistle','signal')]
    case 'ferry': return [step(3960,2430,'Meet the first boat'),step(4640,shift === 0 ? 1560 : 2430,'Hold for Pilar’s boat','tide')]
    case 'salt': return [shift === 0 ? step(0,5240,'Cross the low stones','pass')
      : step(1350,5240,'Follow the dry rim','pass'),step(-660,5990,'Answer the tide pipes','tide')]
    case 'rain': return shift === 1 ? [step(-2330,1760,'Call under canvas','rally')]
      : [step(-1700,1760,'Call the dyers'),step(-3030,1760,'Cross to the weavers','pass')]
    case 'rope': return [step(-4380,-875,'Gather at the wheel','rally'),step(-4810,-1700,'Trace the winding stair','pass')]
  }
}

function initial() {
  return {marks:0,stops:[],sleeve:[],stamps:[],friends:[],night:1,venue:'moon',leg:0,
    cart:false,chart:false,skin:null,last:null,complete:false}
}
function restore(store,key) {
  try {
    const s=JSON.parse(store?.getItem(key))
    if(!s || !Number.isSafeInteger(s.marks) || s.marks<0 || !venues.has(s.venue)
      || !Array.isArray(s.stops) || s.stops.length>2 || s.stops.some(t=>!venues.has(t.venue))
      || s.stops.some(t=>t.venue===s.venue) || !Array.isArray(s.stamps)
      || !Array.isArray(s.sleeve) || !Number.isInteger(s.leg) || s.leg<0) return initial()
    if((s.complete && (!s.last || !voices[s.last.opener])) ||
      (s.friends && !Array.isArray(s.friends)) || fee(s)>s.marks)return initial()
    return {...initial(),...s}
  } catch { return initial() }
}
// A crew met on foot will bring the instruments next time, even after a reload.
const cartPrice=s=>s.friends?.includes(s.venue)?0:3
const fee=s=>(s.cart?cartPrice(s):0)+(s.chart?2:0)
const performed=(s,id)=>s.stops.some(r=>r.venue===id)
function near(g,p,radius=450) {
  const here=a=>a.joined && distance(a,p)<radius && !a.queued
  return {listeners:g.followers.filter(here).length, band:g.players.filter(here).map(a=>a.kind)}
}
function localStore() {
  try {return globalThis.localStorage} catch {return null}
}

export function createTour({chapter=false,streetEncounters=false,onReplay,company,saveKey='parade.v1',onShow=()=>{},
  onTalk=()=>{},onCostume=()=>{},storage=localStore(),root=globalThis.document?.getElementById('walk')}={}) {
  const key=saveKey+(chapter?'.promise.1':'.tour.1')
  let s=restore(storage,key)
  let g,ui,elapsed=0,hold=0,guideAt=0,lastTarget,auto=true,talking='',notice='',until=0
  let route='',destroyed=false,persistent=!!storage
  const snapshot=()=>company?.snapshot() || {joined:[],rehearsed:[]}
  const tour={
    update,paint,resume,destroy,select,perform,prepare,wear,replay,
    get blocked(){return !!ui?.panel.open},
    get shift(){return s.stops.length},
    get rehearsal(){return !!s.chart},
    get completed(){return chapter && s.complete},
    get lastShow(){return s.last},
    get career(){return structuredClone(s)},
    showing:false,task:chapter?'Find Inez':'Lead the crowd to Moon Shell',
    progress:chapter?'Last Ferry, One Promise':'Last ferry · Tour book',
    district:moon,target:null,waypoint:null,guide:[]
  }
  if(root) ui=mount(root,book)
  if(s.skin)onCostume(s.skin)
  function save(){
    try {storage?.setItem(key,JSON.stringify(s))} catch {persistent=false}
  }
  function note(text) {notice=text;until=elapsed+3.5}
  function select(id){
    if(chapter || tour.showing || !venues.has(id) || performed(s,id))return false
    if(s.venue!==id) {
      Object.assign(s,{venue:id,leg:0,cart:false,chart:false})
      hold=0
    }
    auto=true
    save()
    ui?.close()
    return true
  }
  function prepare(item){
    if(chapter || tour.showing || !['cart','chart'].includes(item)) return false
    if(item==='cart' && !requests(s.venue,tour.shift).length)return false
    if(fee({...s,[item]:!s[item]})>s.marks) return false
    s[item]=!s[item]
    save()
    return true
  }
  function wear(style){
    if(!['street','stage'].includes(style)) return
    s.skin=style
    save()
    onCostume(style)
  }
  function replay(){
    if(!tour.completed || tour.showing)return false
    company?.reset()
    s={...initial(),skin:s.skin}
    talking=''
    auto=true
    save()
    ui?.close()
    onReplay?.()
    return true
  }
  function navigate(p){
    const lead=g.lead
    tour.target=p
    if(!p) {tour.waypoint=lastTarget=null;tour.guide=[];return}
    if(!lastTarget || distance(lastTarget,p)>10 || elapsed>=guideAt) {
      const preferred=p===moon && lead.y>=830 && Math.abs(lead.x)<960 && lead.y<=1850 ? snapshot().route : null
      const via=preferred?{x:preferred==='copper'?-235:440,y:680}:null
      // A promise changes the suggested path. Either crossing remains steerable.
      const path=via ? [...walkRoute(lead,via),...walkRoute(via,p).slice(1)] : walkRoute(lead,p)
      tour.guide=path
      tour.waypoint=path[1]||p
      guideAt=elapsed+.16
      lastTarget={x:p.x,y:p.y}
    }
  }
  function chapterGoal(){
    const cast=snapshot()
    for(const kind of ['brass','keys']) {
      const player=g.players.find(p=>p.kind===kind)
      if(!player)continue
      const consent=cast.joined.includes(kind)
      if(consent && player.joined)continue
      const close=distance(player,g.lead)<(streetEncounters?145:100)
      const name=voices[kind]
      tour.task=close&&!consent?(streetEncounters?'Play with ':'Talk to ')+name:(consent?'Collect ':'Find ')+name
      tour.progress=close&&streetEncounters&&!consent?'Echo the rhythm or talk':kind==='brass'?'Inez wants the first note':cast.promise?'Inez needs Sol for her solo':'Ask Sol to play'
      navigate(player)
      if(!close)talking=''
      if(!streetEncounters && close && !consent && talking!==kind){talking=kind;onTalk(kind)}
      return true
    }
    return false
  }
  function situation(stop,dt){
    const close=distance(g.lead,stop)<132,act=stop.action
    const crowd=near(g,stop).listeners
    const needed=act==='pass'?0:act==='tide'?1.6:1.05
    let info='Stop on the gold ring'
    if(act==='pass')info='Walk through the ring'
    if(act==='rally')info=Math.min(crowd,5)+' of 5 here · Hold still'
    if(act==='signal' || act==='tide'){
      const phase=elapsed%6
      info=(act==='signal'?'Freight':'Tide')+(phase<3?' · Wait '+Math.ceil(3-phase)+'s':' · Hold still')
      if(phase<3) {hold=0;tour.progress=info;return false}
    }
    hold=close && still(g.lead) && (act!=='rally'||crowd>=5)?hold+dt:0
    tour.progress=hold>0?'Hold · '+Math.ceil((needed-hold)*112/60)+' beats':info
    if(!close || hold<needed)return false
    hold=0
    return true
  }
  function update(game,dt){
    if(destroyed || tour.showing || tour.blocked)return
    g=game
    elapsed+=dt
    tour.district=districtAt(g.lead.x,g.lead.y)
    if(g.lead.y>520 && g.lead.y<830 && Math.abs(g.lead.x)<600)route=g.lead.x<0?'copper':'quay'
    if(tour.completed){
      tour.task=s.last?.kept?'A promise kept':voices[s.last?.opener]+' opened'
      tour.progress='Open the book to replay'
      navigate(null)
      return
    }
    if(chapter && chapterGoal())return
    const d=venues.get(s.venue),stops=requests(d.id,tour.shift)
    const stop=!s.cart && stops[s.leg]
    if(stop){
      tour.task=stop.label
      navigate(stop)
      if(situation(stop,dt)) {s.leg++;save();note('Call answered · '+d.venue)}
      return
    }
    const here=distance(g.lead,d)<170
    const {band,listeners}=near(g,d)
    const ready=chapter?band.includes('keys')&&band.includes('brass'):listeners>=3
    tour.task=here?(ready?'Stop to choose the opener':chapter?'Wait for Inez and Sol':'Bring 3 listeners'):'Play '+d.venue
    tour.progress=here?listeners+' here · '+band.length+' players':
      chapter?(snapshot().promise?'Inez expects to open':'Decide who opens') :
      until>elapsed?notice:shifts[tour.shift]+' · '+g.count+' following'
    if(!here&&d.id==='moon'&&g.lead.y>=830&&snapshot().route){
      tour.progress=snapshot().route==='quay'?'Sol asked for Lantern Quay':'Kai asked for Copper Bridge'
    }
    navigate(d)
    if(!here)auto=true
    if(here && ready && still(g.lead) && auto && ui) {auto=false;bill()}
  }
  function eligible() {
    if(!g || destroyed || tour.showing || tour.completed)return null
    const d=venues.get(s.venue)
    if(distance(g.lead,d)>=170 || (!s.cart && requests(d.id,tour.shift)[s.leg]))return null
    const {listeners,band}=near(g,d)
    if(chapter) {
      if(!['keys','brass'].every(k=>band.includes(k)&&snapshot().joined.includes(k)))return null
    }else if(listeners<3)return null
    return {d,band,listeners}
  }
  function rate(band,n) {
    return n>=12 && band.length>=2?7:n>=7 && band.length?5:4
  }
  function perform(opener){
    const spot=eligible()
    if(!spot || (!spot.band.includes(opener) && (opener!=='drum'||chapter)))return false
    const {d,band,listeners}=spot
    const cast=snapshot()
    const outcome=company?.settle({opening:opener,arrived:band,route:route||null})
    const gross=chapter?0:rate(band,listeners),net=gross-fee(s)
    const kept=!!cast.promise&&opener==='brass'
    const letter=s.chart ? [opener,...band].find(k=>k==='keys'||k==='brass')||null : null
    let reason=outcome?.line||voices[opener]+' opened for '+listeners+'.'
    if(!chapter) {
      reason+=' '+gross+' marks earned'+(fee(s)?', '+fee(s)+' for the crew.':'.')
      if(!s.cart && d.id!=='moon' && !s.friends.includes(d.id)){
        s.friends.push(d.id)
        reason+=' The '+d.venue+' crew will bring your instruments free on return visits.'
      }
    }
    const show={title:chapter?'Last Ferry, One Promise':d.venue,success:true,reason,kept,
      opener,venue:d.id,letter,listeners,net,route,duet:!!outcome?.duet,
      rehearsal:!!s.chart||cast.rehearsed.some(k=>band.includes(k))}
    tour.showing=true
    s.last=show
    if(chapter) s.complete=true
    else {
      company?.nextShow?.()
      s.marks+=net
      if(!s.stamps.includes(d.id))s.stamps.push(d.id)
      s.stops.push(show)
      if(s.stops.length===3){s.sleeve=s.stops;s.stops=[];s.night++}
      const next=districts.filter(v=>v.id!==d.id&&!performed(s,v))
        .sort((a,b)=>Number(s.stamps.includes(a.id))-Number(s.stamps.includes(b.id)) ||
          distance(a,d)-distance(b,d))[0]
      Object.assign(s,{venue:next.id,leg:0,cart:false,chart:false})
    }
    save()
    ui?.close()
    if(ui)ui.button.hidden=true
    onShow(show)
    return true
  }
  function resume(){
    if(!tour.showing || destroyed)return
    tour.showing=false
    if(ui)ui.button.hidden=false
    route=''
    auto=true
    if(!ui)return
    ui.start(chapter?'Last Ferry, One Promise':s.last.title+' · '+s.marks+' marks',
      chapter?(s.last.kept?'A promise kept':'The last ferry'):s.stops.length?'The next call':'Three shows together')
    ui.line(s.last.reason)
    if(chapter){
      ui.option('Play again','Inez remembers this set',replay)
    }else{
      const next=venues.get(s.venue)
      ui.line(shifts[tour.shift]+' · '+(requests(next.id,tour.shift)[0]?.label||'Bring the band home')+'.')
      ui.option('Walk to '+next.venue,'Follow the gold trail',ui.close)
      ui.option('Choose another stage','',venuesPage)
      ui.option('See the set list','',history)
    }
    ui.end('Back to the street')
  }
  function destroy(){
    destroyed=true
    ui?.destroy()
  }
  function bill(){
    const spot=eligible()
    if(!spot)return
    const {band,listeners,d}=spot
    const cast=snapshot()
    ui.start(d.venue+' · '+listeners+' listening','Who opens?')
    if(cast.promise)ui.line('Inez is counting on the first note. Choosing someone else will break your promise.')
    else if(chapter)ui.line('Sol wants the first dance. Inez wants the solo she missed. Whose cue will you give?')
    if(!chapter){
      const pay=rate(band,listeners)
      ui.line('This set earns '+pay+' marks'+(fee(s)?' less '+fee(s)+' for the crew':'')+'. '+
        (pay===4?'Bring a musician and 7 listeners for 5.':pay===5?'Bring two musicians and 12 listeners for 7.':'The house is full.'))
    }
    const candidates=chapter?['brass','keys','bass'].filter(k=>band.includes(k)):[...band,'drum']
    for(const k of candidates)ui.option(voices[k],k==='brass'&&band.includes('keys')?'Sol answers the trumpet':
      k==='keys'?'Begin with a dance':k==='bass'?'A walking bass line':'Drum pickup',()=>perform(k))
    ui.end('Wait for the band')
  }
  function book(){
    if(destroyed || tour.showing || !ui)return
    const d=venues.get(s.venue)
    const ready=eligible()
    ui.start(chapter?'Last Ferry, One Promise':'Night '+s.night+' · '+shifts[tour.shift]+' · '+s.marks+' marks',
      chapter?(tour.completed?'The last note':'The promise'):'Tour book')
    if(!persistent)ui.line('Storage is unavailable. This session will not be saved.')
    if(tour.completed){
      ui.line(s.last.reason)
      ui.option('Play again','Keep the band’s memories',replay)
    } else {
      if(ready)ui.option('Play '+d.venue,'Choose the opener',bill)
      ui.line(tour.task+' · '+tour.progress)
      if(chapter){
        ui.line(snapshot().promise?'Inez trusted you with the opening. Find Sol for her answer.':
          'Last time, the ferry cut Inez’s solo short. Talk to her near Copper Bridge, then meet Sol by the quay.')
        if(g)for(const p of g.players)if(distance(g.lead,p)<160)
          ui.option('Talk to '+voices[p.kind],'',()=>{ui.close();onTalk(p.kind)})
      }else{
        ui.line('Play three different venues. Gather at least three listeners at each. Wait near the stage to pick the opener.')
        ui.option('Choose a venue',d.venue+' · '+s.stops.length+' of 3 played',venuesPage)
        ui.option('Rehearsal & cart',fee(s)?fee(s)+' marks reserved':
          s.cart?'Cart booked':s.friends.includes(d.id)?'Free cart':'Optional crew',crew)
        if(s.last) ui.option('Show history',s.stamps.length+' of 7 venues',history)
      }
    }
    ui.option('Costume',s.skin==='stage'?'Copper Eclipse':'Ferry Shift',costumes)
    ui.end()
  }
  function history(){
    ui.start('Bellwater · Night '+s.night,'Set list')
    for(const set of [s.stops,s.sleeve]) {
      if(!set.length)continue
      ui.line(set===s.stops?'Tonight':'Last complete sleeve')
      for(const t of set)ui.line(venues.get(t.venue).venue+' · '+voices[t.opener]+' opened for '+t.listeners+' · '+t.net+' marks net')
    }
    ui.line(s.last.reason)
    if(s.friends.length)ui.line('Free cart at '+s.friends.map(id=>venues.get(id)?.venue).join(', ')+'.')
    ui.end('Back',book)
  }
  function costumes(){
    ui.start('Wardrobe','Dress for the set')
    for(const [style,title] of [['street','Ferry Shift'],['stage','Copper Eclipse']])
      ui.option(title,'Free',()=>{wear(style);book()},style===(s.skin||'street'))
    ui.end('Back',book)
  }
  function venuesPage(){
    ui.start(shifts[tour.shift],'Next booking')
    ui.line('Changing the venue releases the crew and resets its street calls.')
    for(const d of districts){
      const done=performed(s,d.id)
      const stops=requests(d.id,tour.shift)
      ui.option(d.venue,done?'Played':stops[0]?.label||'Cross with your crowd',()=>select(d.id),s.venue===d.id,done)
    }
    ui.end('Back',book)
  }
  function crew(){
    ui.start(s.marks+' marks · '+fee(s)+' reserved','Book the crew')
    ui.line('The cart skips the street calls. Play them on foot once to earn free cart service here. Rehearse with the band for a different ending. Pay after the show.')
    for(const [id,label,cost] of [['chart','Rehearsal',2],['cart','Instrument cart',cartPrice(s)]]){
      const unavailable=id==='cart' && !requests(s.venue,tour.shift).length
      ui.option(label,unavailable?'No detour here':s[id]?'Release':cost?cost+' marks':'Free return',
        ()=>{prepare(id);crew()},s[id],unavailable || (!s[id] && s.marks<fee(s)+cost))
    }
    ui.end('Back',book)
  }
  function paint(ctx,{w,h,sx,sy,beat=0,reduced=false}){
    if(!g || !tour.target || tour.showing || destroyed || tour.blocked)return
    drawGuide(ctx,w,h,sx,sy,beat,reduced,g.lead,tour)
  }
  return tour
}

function mount(root,book){
  const make=(tag,text='',parent=root)=>{
    const el=document.createElement(tag)
    el.textContent=text
    parent.append(el)
    return el
  }
  const button=make('button','Tour book')
  button.className='tourBook'
  button.onclick=book
  const panel=make('dialog')
  panel.className='tourSheet'
  panel.setAttribute('aria-labelledby','tourTitle')
  const close=()=>panel.close()
  panel.addEventListener('keydown',e=>e.stopPropagation())
  return {
    panel,button,close,
    start(kicker,title){
      panel.replaceChildren()
      make('small',kicker,panel)
      make('h2',title,panel).id='tourTitle'
    },
    line(message){make('p',message,panel)},
    option(title,sub,act,selected=false,disabled=false){
      const b=make('button',title,panel)
      if(sub)make('span',sub,b)
      if(selected)b.className='picked'
      b.onclick=act
      b.disabled=disabled
    },
    end(title='Back to the street',fn=close){
      const b=make('button',title,panel)
      b.className='tourReturn'
      b.onclick=fn
      if(!panel.open)panel.showModal()
      panel.scrollTop=0
      panel.querySelector('button:enabled')?.focus({preventScroll:true})
    },
    destroy(){close();panel.remove();button.remove()}
  }
}

function drawGuide(c,w,h,sx,sy,beat,reduced,lead,tour) {
  const gold='#ffbf4b',ink='#101629',cream='#ffe9b1'
  const pulse=reduced?0:Math.sin(beat*Math.PI)
  const tx=sx(tour.target.x),ty=sy(tour.target.y)
  const ax=sx(lead.x),ay=sy(lead.y)
  c.save()
  c.lineJoin='round'
  c.lineCap='round'
  if(tx>-100 && tx<w+100 && ty>-100 && ty<h+100){
    c.save()
    c.translate(tx,ty)
    c.scale(1,.5)
    const r=44+3*pulse
    c.beginPath()
    c.arc(0,0,r,0,Math.PI*2)
    c.strokeStyle=ink;c.lineWidth=8;c.stroke()
    c.strokeStyle=gold;c.lineWidth=4;c.stroke()
    for(let i=0;i<4;i++) {
      c.rotate(Math.PI/2)
      c.fillStyle=cream
      c.fillRect(r-5,-3,15,6)
    }
    c.restore()
  }
  let x=ax,y=ay,travel=0
  let at=64+3*pulse
  for(const next of tour.guide.slice(1)){
    const u=sx(next.x),v=sy(next.y),len=Math.hypot(u-x,v-y)
    if(len>0)while(at<=travel+len && at<Math.min(430,w*.46,h*.46)){
      const f=(at-travel)/len,px=x+f*(u-x),py=y+f*(v-y)
      if(Math.hypot(px-tx,py-ty)>52 && py>85 && py<h-62 && px>15 && px<w-15){
        c.save()
        c.translate(px,py)
        c.rotate(Math.atan2(v-y,u-x))
        c.beginPath()
        c.moveTo(-5,-8);c.lineTo(4,0);c.lineTo(-5,8)
        c.strokeStyle=ink;c.lineWidth=7;c.stroke()
        c.strokeStyle=gold;c.lineWidth=3;c.stroke()
        c.restore()
      }
      at+=58
    }
    travel+=len;x=u;y=v
    if(travel>430)break
  }
  c.restore()
}
