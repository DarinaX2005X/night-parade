import {layer,contact} from './live.mjs'
import {createVolume} from './volume.mjs'

// Scripted story facts are the source of truth for dialogue, music and replay.
// The only persistent payload is a small, validated score sheet. Never store messages.
const cast = {
  brass:{
    name:'Inez',voice:'Trumpet',where:'Copper Bridge',color:'#ffb43f',
    goal:'Open the show and have Sol answer my last note.',
    taste:'Trumpet pickups with space for an accordion reply.',
    story:'I used to whistle the night shift home. Then one winter, a horn answered from the ferry. I’ve been trying to answer it ever since.',
    rehearse:'Two short notes, then a long one. Leave a whole breath behind it for Sol.',
    invite:'I’ll walk with you. If the first bar’s still free, come find me before we go on.',
    fresh:'The ferry whistle cut my solo short. Tonight, could I play the very first note?',
    kept:'You gave me the first bar. Even the winches went quiet. Shall we try that again?',
    broken:'Last time I took a breath and someone else started. I need to know you heard me.',
    duet:'I still hear Sol slipping under that last note. We made the whole quay sound like one room.',
    played:'Last show I came in halfway through. This time, could I take the first bar?',
    rested:'That was a long walk to a silent stage. If you want my horn back, hear me out first.'
  },
  bass:{
    name:'Kai',voice:'Double bass',where:'Wick Lane',color:'#72e0c0',
    goal:'Get my bass and the crew to the stage in one piece.',
    taste:'Low syncopation and the close echo of Copper Bridge.',
    story:'On the night crane you learn to hear weight. One knock for a chain going taut. Two for a load coming free. That’s my bass line.',
    rehearse:'Hold that kick steady. I’ll land just behind it, like the hook swinging back.',
    invite:'Mind the tuning pegs. I take the first corner wide.',
    fresh:'I’ve got one hour before the crane starts up. Give me a steady kick and I’ll give you a bass line.',
    played:'Still got that last set under my fingers. Walk me through the low part again?',
    rested:'Carried this bass all the way there and never got to play. Let’s talk before I lift it again.'
  },
  keys:{
    name:'Sol',voice:'Accordion',where:'Lantern Quay',color:'#d9b4ff',
    goal:'Let Inez finish the phrase, then answer her.',
    taste:'Quiet reed chords between horn calls, walking by the water.',
    story:'I patch sails. A stitch too tight and the canvas won’t breathe. Same with a song. Leave a little room between the notes.',
    rehearse:'Let the horn finish. Two beats of air, then I fold the chord back in.',
    invite:'I’m in. Let me close the shop. You take the lead.',
    fresh:'I’m mending the last sail. Do you need a chord under the drum, or someone to answer a horn?',
    played:'You left a nice gap for the reeds last time. Is there a horn to answer tonight?',
    duet:'Inez left me just enough air. I could play that answer all night.',
    rested:'Last time I waited for a cue that never came. Can we agree on one before I pack up?'
  }
}
const kinds=Object.keys(cast)
const facts=['fresh','missed','kept','broken','duet','waited','played','rested']
const routes=['quay','copper']
const isPlayer=k=>kinds.includes(k)
const cleanList=a=>Array.isArray(a)?kinds.filter(k=>a.includes(k)):[]
const clamp=n=>Number.isInteger(n)?Math.min(3,Math.max(-2,n)):0
const copy=data=>JSON.parse(JSON.stringify(data))
const byKind=fn=>Object.fromEntries(kinds.map(k=>[k,fn(k)]))
const label=k=>cast[k].name
function sheet(data={}) {
  const promise=data?.promise===true
  const joined=cleanList(data?.joined)
  if(promise&&!joined.includes('brass'))joined.push('brass')
  return {
    promise, requestedSol:promise||(data?.requestedSol===true&&joined.includes('brass')),
    joined,rehearsed:cleanList(data?.rehearsed).filter(k=>joined.includes(k)),
    heard:cleanList(data?.heard),
    route:routes.includes(data?.route)?data.route:null,
    trust:byKind(k=>clamp(data?.trust?.[k])),
    memory:byKind(k=>facts.includes(data?.memory?.[k])?data.memory[k]:k==='brass'?'missed':'fresh'),
    outcome:null
  }
}
function greeting(s,k){
  const p=cast[k]
  if(s.outcome)return s.outcome.line
  if(s.trust[k]<0&&!s.heard.includes(k))return s.memory[k]==='broken'?p.broken:p.rested
  if(s.joined.includes(k)){
    if(k==='brass'&&s.promise)return s.joined.includes('keys')?
      'Sol’s here. My horn first, then his reeds. Remember to give me the opening on stage.':
      'I’ve got the first bar. Find Sol near Lantern Quay, east of the market. I need his answer.'
    if(s.rehearsed.includes(k))return p.rehearse
    if(k==='keys'&&s.requestedSol)return 'Tell Inez I’m ready. Want to run through the answer before we go on?'
    if(!s.heard.includes(k)&&!['missed','fresh'].includes(s.memory[k]))return p[s.memory[k]]||p.invite
    return p.invite
  }
  if(k==='keys'&&s.requestedSol)return 'Inez sent you? She holds that last note like a sail in the wind. I know exactly where to come in.'
  if(k==='brass'&&s.heard.includes(k))return 'So who gets the first bar tonight?'
  return p[s.memory[k]]||p.fresh
}
function resultLine(o) {
  if(o.kept)return o.duet?'Inez opened. Sol caught her last note. She’ll remember you kept your word.':
    'Inez got the first note you promised her. She’ll remember it next time.'
  if(o.broken)return 'Inez missed the opening you promised. She’ll want to talk before she plays with you again.'
  if(o.duet)return 'Inez led with the trumpet. Sol answered on the reeds.'
  if(o.opening==='drum')return 'Mara opened with a drum call. The band followed her lead.'
  return label(o.opening)+' took the first bar.'
}
function ending(s,opening,arrived){
  const present=cleanList(arrived).filter(k=>s.joined.includes(k))
  const first=present.includes(opening)?opening:'drum'
  const o={opening:first,arrived:present,kept:s.promise&&first==='brass',
    broken:s.promise&&first!=='brass',duet:first==='brass'&&present.includes('keys')}
  return {...o,line:resultLine(o),trust:{...s.trust},memory:{...s.memory}}
}

export function createCompany({chapter=false,saveKey,ask,restore}={}){
  const key='parade.company.v1.'+(saveKey||(chapter?'chapter':'tour'))
  let raw=restore
  if(raw==null) {
    try{raw=JSON.parse(globalThis.localStorage?.getItem(key)||'null')}catch{}
  }
  let s=sheet(raw)
  if(raw?.outcome&&Array.isArray(raw.outcome.arrived))s.outcome=ending(s,raw.outcome.opening,raw.outcome.arrived)
  const wary=new Set()
  let revision=0,dead=false,pane=null,saved=true
  function persist(){
    revision++
    try{ globalThis.localStorage.setItem(key,JSON.stringify(s));saved=true }
    catch{ saved=false }
  }
  function snapshot(){return copy(s)}
  function allowed(kind){
    if(dead||!isPlayer(kind)||s.outcome)return []
    const actions=[],member=s.joined.includes(kind),heard=s.heard.includes(kind)
    if(!wary.has(kind)&&(s.trust[kind]>=0||heard)){
      if(kind==='brass'&&!s.promise)actions.push('promise')
      if(!member)actions.push('invite')
      if(member){
        if(kind==='brass'&&!s.requestedSol)actions.push('requestSol')
        if(!s.rehearsed.includes(kind))actions.push('rehearse')
        const route=kind==='bass'?'copper':kind==='keys'?'quay':null
        if(route&&s.route!==route)actions.push(route)
      }
    }
    if(!heard||wary.has(kind))actions.push('story')
    actions.push('pass')
    return actions
  }
  function act(kind,action){
    if(!allowed(kind).includes(action))return {ok:false,line:'That choice is no longer available.'}
    const p=cast[kind]
    if(action==='pass')return {ok:true,line:greeting(s,kind)}
    let line
    switch(action){
      case 'story':
        wary.delete(kind)
        if(!s.heard.includes(kind))s.heard.push(kind)
        line=s.trust[kind]<0?'Thanks for listening. I’ll give this another try. Let’s agree on the cue.':p.story
        break
      case 'invite':
        s.joined.push(kind)
        line=kind==='keys'&&s.requestedSol?'Count me in. Let’s rehearse the answer so I know where to breathe.':p.invite
        break
      case 'promise':
        s.promise=true
        if(!s.joined.includes(kind))s.joined.push(kind)
        s.requestedSol=true
        line=s.joined.includes('keys')?'I’ll open, then Sol can answer. I’ll be listening for your cue on stage.':
          'I’ll take the first bar. Will you find Sol? Look east of the market, by Lantern Quay. His accordion can answer my horn.'
        break
      case 'requestSol':
        s.requestedSol=true
        line=s.joined.includes('keys')?'Sol’s with us already. Let him play the answer.':'Find Sol east of the market. I want his accordion in the gaps between my notes.'
        break
      case 'rehearse':
        s.rehearsed.push(kind)
        line=p.rehearse
        break
      case 'quay':
        s.route='quay'
        line='The quay’s wide enough for a crowd. Walk me along the water and I’ll owe you one.'
        break
      case 'copper':
        s.route='copper'
        line='Copper Bridge gives me a second bass for free. Take a small group. If the planks strain, turn back.'
        break
    }
    persist()
    return {ok:true,line}
  }
  function settle({opening='drum',arrived=[],route}={}){
    if(s.outcome)return copy(s.outcome)
    if(dead)return null
    const {kept,broken,duet,arrived:present}=ending(s,opening,arrived)
    for(const k of s.joined){
      const played=present.includes(k)
      let delta=played?(s.trust[k]<0&&s.heard.includes(k)?-s.trust[k]:0):-1
      if(played&&s.rehearsed.includes(k))delta++
      if(played&&route===s.route&&((k==='keys'&&route==='quay')||(k==='bass'&&route==='copper')))delta++
      s.memory[k]=played?'played':'rested'
      if(duet&&k!=='bass'){s.memory[k]='duet';delta++}
      if(k==='brass'){
        if(kept){if(!duet)s.memory[k]='kept';delta++}
        if(broken){s.memory[k]='broken';delta=Math.min(-1,-1-s.trust[k])}
      }
      s.trust[k]=clamp(s.trust[k]+delta)
    }
    s.outcome=ending(s,opening,present)
    persist()
    return copy(s.outcome)
  }
  // A proposal is inert. Confirmation still goes through the same current-state guard as a local choice.
  async function propose(kind,text,consent=false){
    if(!chapter||!consent||typeof ask!=='function'||!isPlayer(kind)||typeof text!=='string'||
        !text.trim()||text.length>240||!allowed(kind).length)return null
    const current=revision,choices=allowed(kind)
    const context={trust:s.trust[kind],memory:s.memory[kind],promise:s.promise,requestedSol:s.requestedSol,
      joined:[...s.joined],rehearsed:[...s.rehearsed],route:s.route||'',goal:cast[kind].goal,taste:cast[kind].taste}
    try{
      const response=await ask({kind,text:text.trim(),context,allowed:[...choices]})
      if(dead||revision!==current||typeof response?.line!=='string'||!response.line.trim()||
         response.line.length>240||!choices.includes(response.action)||!allowed(kind).includes(response.action))return null
      return {line:response.line.trim(),action:response.action}
    }catch{return null}
  }
  function reset(){
    if(dead)return
    pane?.dispose();pane=null;wary.clear()
    s=sheet({trust:s.trust,memory:s.memory})
    persist()
  }
  function nextShow(){
    if(dead||chapter||!s.outcome)return false
    s=sheet({trust:s.trust,memory:s.memory,joined:s.joined})
    persist()
    return true
  }
  function talk(kind,g,onClose){
    if(dead||pane||!isPlayer(kind))return false
    pane=openConversation({
      kind,g,chapter,canAsk:typeof ask==='function',snapshot,act,allowed,propose,
      saved:()=>saved,close(){pane=null;onClose?.(snapshot())}
    })
    return true
  }
  return {
    allowed,act,snapshot,settle,talk,propose,reset,nextShow,
    hesitate(kind,hold){
      if(!isPlayer(kind)||s.joined.includes(kind))return
      if(hold)wary.add(kind)
      else wary.delete(kind)
      revision++
    },
    canJoin:kind=>kind==='fan'||(!dead&&s.joined.includes(kind)),
    get open(){return !!pane},
    destroy(){dead=true;revision++;pane?.dispose();pane=null}
  }
}

// A live close-up of the same articulated players used on the streets. The harbor
// behind each sitter is painted once per viewport change, independently of the pose.
function portrait(canvas,kind,reduced) {
  const player=createVolume({detail:true})
  const c=canvas.getContext('2d'), scenic=document.createElement('canvas')
  const p=cast[kind], index=kinds.indexOf(kind)
  const still=reduced||matchMedia('(prefers-reduced-motion: reduce)').matches
  let frame,width,height,disposed=false,gesture=0,now=performance.now(),start=now
  function scenery(w,h) {
    const ctx=scenic.getContext('2d')
    const fill=(x,y,a,b,color)=>{ctx.fillStyle=color;ctx.fillRect(x,y,a,b)}
    const dot=(x,y,r,color)=>{ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill()}
    const line=(x,y,u,v,color,n=1)=>{
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.strokeStyle=color;ctx.lineWidth=n;ctx.stroke()
    }
    const sky=ctx.createLinearGradient(0,0,0,h)
    sky.addColorStop(0,'#122142');sky.addColorStop(.62,['#a64540','#1b7778','#5d486f'][index]);sky.addColorStop(1,'#17243a')
    fill(0,0,w,h,sky)
    let seed=3045+index
    const rand=()=>((seed=(seed*16807)%2147483647)/2147483647)
    for(let i=0;i<41;i++)dot(w*rand(),h*rand()*.5,rand()*1.18,'#ffedb7aa')
    const radius=Math.min(w*.414,h*.334),x=w*.5,y=h*.45
    dot(x,y,radius,p.color)
    ctx.save();ctx.clip()
    for(let i=0;i<11;i++)fill(x-radius,y+radius*(.015+i*.089),radius*2,1+i*.46,'#9e334482')
    ctx.restore()
    const bank=h*.775
    for(let u=0;u<w+8;){
      const span=Math.round(12+rand()*21), v=bank-h*(.05+rand()*.23)
      fill(u,v,span+1,bank-v+1,'#14213a')
      if(rand()>.58)fill(u+3,v-h*.075,span*.3,h*.075,'#14213a')
      for(let l=0;l<3;l++)if(rand()>.25)fill(u+4+l*span/4,v+7,span/8,5,'#f6af5f')
      u+=span
    }
    for(const u of [-.031,.89]){
      const x=w*u
      line(x,bank,x+w*.07,h*.27,'#0f172d',5)
      line(x+w*.07,h*.28,x+w*.25,h*.08,'#0f172d',3)
      line(x+w*.19,h*.14,x+w*.19,h*.43,'#122442',1)
      line(x+w*.04,h*.39,x+w*.21,h*.18,'#122442',2.3)
    }
    fill(0,bank,w,h*.3,'#1b4057')
    for(let i=0;i<90;i++)fill(w*rand(),bank+h*.23*rand(),rand()*w*.1,1+rand()*1.6,rand()>.6?'#ffb96480':'#27898fa1')
    for(let i=0;i<1300;i++)fill(w*rand(),h*rand(),1.25,1.25,'#fff1cc1a')
  }
  function paint(ts) {
    if(disposed||!width)return
    const t=still?.17:(ts-start)/1000
    const wide=width>=height
    const k=Math.min(width/(kind==='brass'?75:62),height/(wide?88:96))
    const dt=Math.max(0,Math.min(.05,(ts-now)/1000))
    now=ts
    c.drawImage(scenic,0,0)
    const pose={kind,x:width*(wide?.474:kind==='brass'?.401:kind==='bass'?.41:.49),y:height*(wide?.938:.855),
      scale:k,dx:.55,dy:0,t,beat:t*112/60,dt,walk:0,stride:0,playing:true,cheer:ts<gesture,reduced:still}
    const band=layer(canvas,canvas.clientWidth,canvas.clientHeight)
    if(band){
      const r=canvas.clientWidth/width
      contact(c,pose.x,pose.y,pose.scale)
      band.add({...pose,x:pose.x*r,y:pose.y*r,scale:k*r,dx:.56+.17*Math.sin(t),dy:.85,expression:ts<gesture?'answer':''})
      band.end()
    }else player.draw(c,pose)
    if(!still)frame=requestAnimationFrame(paint)
  }
  function resize(){
    const ratio=Math.min(devicePixelRatio||1,2)
    width=canvas.width=scenic.width=Math.max(1,Math.round(canvas.clientWidth*ratio))
    height=canvas.height=scenic.height=Math.max(1,Math.round(canvas.clientHeight*ratio))
    scenery(width,height)
    cancelAnimationFrame(frame)
    paint(performance.now())
  }
  const observer=new ResizeObserver(resize)
  observer.observe(canvas)
  resize()
  return {cue(){gesture=performance.now()+1550},stop(){disposed=true;observer.disconnect();cancelAnimationFrame(frame)}}
}
const captions={
  story:'How did you learn that tune?',
  invite:'Come play with us',
  promise:'Promise Inez the opening',
  requestSol:'Who should answer the horn?',
  rehearse:'Rehearse the cue together',
  quay:'Take Lantern Quay together',
  copper:'Try the echo on Copper Bridge'
}
function choiceLabel(k,action,s) {
  if(action==='story'&&s.trust[k]<0)return 'You’re right. I’m listening.'
  if(action==='invite'){
    if(k==='brass')return 'Invite Inez without a promise'
    if(k==='keys'&&s.requestedSol)return 'Ask Sol to answer Inez'
    return 'Invite '+label(k)+' to play'
  }
  if(action==='requestSol'&&s.joined.includes('keys'))return 'Ask Sol to come in after you'
  return captions[action]
}
function note(s,k){
  if(s.outcome)return 'Curtain down'
  if(s.promise&&k==='brass')return s.joined.includes('keys')?'Inez opens · Sol answers':'Inez opens · Find Sol'
  if(s.rehearsed.includes(k))return 'Cue rehearsed'
  if(s.trust[k]<0&&!s.heard.includes(k))return 'Needs a word'
  if(s.joined.includes(k))return 'In the band'
  if(s.memory[k]==='kept'||s.memory[k]==='duet')return 'Remembers the show'
  if(s.trust[k]>0)return 'Old friends'
  return k==='brass'?'Waiting for a solo':k==='keys'&&s.requestedSol?'Inez sent you':'Off shift'
}

function openConversation({kind,g,chapter,canAsk,snapshot,act,allowed,propose,saved,close}){
  const dialog=document.createElement('dialog'),p=cast[kind]
  dialog.className='company'
  dialog.setAttribute('aria-labelledby','co-name')
  dialog.setAttribute('aria-describedby','co-line')
  dialog.dataset.kind=kind
  dialog.style.setProperty('--co-color',p.color)
  // Only authored markup here. All mutable text, including suggestions, uses textContent.
  dialog.innerHTML=`
    <div class="co-layout">
      <div class="co-print">
        <canvas aria-hidden="true"></canvas>
        <div class="co-title"><span class="co-instrument"></span><h2 id="co-name"></h2></div>
        <span class="co-note"></span>
      </div>
      <div class="co-script">
        <div class="co-top">
          <span class="co-place"></span>
          <button type="button" class="co-x" aria-label="Close conversation"><svg width="20" height="20" aria-hidden="true" viewBox="0 0 20 20"><path d="M2 2L18 18M18 2L2 18" stroke="currentColor" stroke-width="3"/></svg></button>
        </div>
        <div class="co-page">
          <div class="co-voice" aria-live="polite">
            <span class="co-source" hidden></span>
            <p id="co-line" tabindex="-1"></p>
          </div>
          <div class="co-answers"></div>
          <p class="co-save" hidden>Storage is unavailable. These choices last until you leave.</p>
        </div>
        <div class="co-foot">
          <button type="button" class="co-write" hidden>Write a reply</button>
          <button type="button" class="co-leave">Back to the street <span aria-hidden="true">→</span></button>
        </div>
      </div>
    </div>`
  const el=q=>dialog.querySelector(q), line=el('#co-line'), box=el('.co-answers'),source=el('.co-source')
  const write=el('.co-write'), leave=el('.co-leave')
  el('#co-name').textContent=p.name
  el('.co-instrument').textContent=p.voice
  el('.co-place').textContent=p.where
  let gone=false,preview,turn=0,timeout,release,consent=false,mode='local'
  function cancel(){
    turn++;clearTimeout(timeout);release?.(null);release=null
  }
  function dispose(){
    gone=true;cancel();preview?.stop()
    dialog.close();dialog.remove()
  }
  function finish(){
    if(gone)return
    dispose()
    close()
  }
  dialog.addEventListener('cancel',e=>{e.preventDefault();finish()})
  dialog.addEventListener('keydown',e=>e.stopPropagation())
  dialog.addEventListener('keyup',e=>e.stopPropagation())
  el('.co-x').onclick=finish
  leave.onclick=finish
  function say(text,attribution=''){
    line.textContent=text
    source.textContent=attribution
    source.hidden=!attribution
    box.replaceChildren()
    el('.co-note').textContent=note(snapshot(),kind)
    el('.co-save').hidden=saved()
    if(dialog.open){line.focus({preventScroll:true});dialog.scrollTop=0}
  }
  function button(text,onClick,id){
    const b=document.createElement('button')
    b.type='button'
    b.textContent=text
    if(id)b.dataset.action=id
    b.onclick=onClick
    box.append(b)
    return b
  }
  function choose(action){
    const out=act(kind,action)
    if(out.ok)preview.cue()
    local(out.line)
  }
  function local(text=greeting(snapshot(),kind),source=''){
    cancel()
    mode='local'
    say(text,source)
    const state=snapshot()
    for(const action of allowed(kind))if(action!=='pass'){
      button(choiceLabel(kind,action,state),()=>choose(action),action)
    }
    write.hidden=!chapter||!canAsk||!!state.outcome
    write.textContent='Write a reply'
    leave.classList.toggle('co-primary',!box.childElementCount)
  }
  write.onclick=()=>{
    if(mode==='local')compose()
    else local()
  }
  function compose(){
    mode='compose'
    write.textContent='Use story choices'
    say('What do you want to tell '+p.name+'?','AI conversation')
    const form=document.createElement('form')
    form.innerHTML=`
      <textarea rows="2" maxlength="240" required aria-label="Your reply" placeholder="Write to the musician…"></textarea>
      <label>
        <input type="checkbox" required>
        <span>I agree to send my words and band choices to Overpay for an AI reply. Overpay stores them with the order. Avoid personal and payment details.</span>
      </label>
      <button type="submit" disabled>Send to Overpay</button>`
    box.append(form)
    const field=form.querySelector('textarea'),opt=form.querySelector('input'),send=form.querySelector('button')
    opt.checked=consent
    const update=()=>{send.disabled=!opt.checked||!field.value.trim();consent=opt.checked}
    form.oninput=update
    opt.onchange=update
    field.focus()
    form.onsubmit=async e=>{
      e.preventDefault()
      if(mode!=='compose'||!opt.checked||!field.value.trim())return
      const t=++turn
      mode='waiting'
      say('Waiting for '+p.name+'…','Overpay · AI conversation')
      const deadline=new Promise(resolve=>{release=resolve;timeout=setTimeout(()=>resolve(null),22000)})
      const reply=await Promise.race([propose(kind,field.value,true),deadline])
      if(gone||turn!==t)return
      clearTimeout(timeout);release=null
      if(!reply){
        local(greeting(snapshot(),kind),'No AI reply · Local story')
        return
      }
      mode='reply'
      say(reply.line,'AI reply · Overpay')
      if(reply.action!=='pass'){
        button(choiceLabel(kind,reply.action,snapshot()),()=>choose(reply.action),reply.action)
      }
      button('Write another reply',compose)
    }
  }
  local()
  document.body.append(dialog)
  dialog.showModal()
  preview=portrait(el('canvas'),kind,g?.reduced||document.getElementById('calm')?.checked)
  line.focus({preventScroll:true})
  return {dispose}
}
