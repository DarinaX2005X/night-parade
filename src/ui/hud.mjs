// What stays on the edges of the street while the parade walks.
import {h,svg,put,fill,clamp,number,random} from './dom.mjs'
import {icon} from './icons.mjs'
import {createDrum} from './drum.mjs'

const players=[['bass','Kai’s thump'],['brass','Inez’s call'],['keys','Sol’s waltz']]
const heights=[30,40,26,44,32,38,24,36]

// The roofs of the district. Each window is a share of the street that is up.
export function skyline(seed=3,{w=190,height=54,count=8}={}) {
  const r=random(seed), step=w/count, tallAt=i=>heights[(i+seed)%8]*height/54
  let body='', panes='', flags='', total=0
  for(let i=0;i<count;i++) {
    const x=i*step, tall=tallAt(i), top=height-tall, bw=step-1.5, peak=4+r()*7
    const tone=i%2?'#304068':'#3d4f80'
    body+=`<path fill="${tone}" d="M${x} ${height}V${top+3}L${x+bw*(.3+r()*.4)} ${top-peak}L${x+bw} ${top+1}V${height}Z"/><path fill="#182542" d="M${x+bw*.72} ${height}V${top+2}L${x+bw} ${top+1}V${height}Z"/>`
    const rows=Math.max(1,Math.floor((tall-6)/12))
    for(let j=0;j<rows;j++) for(let k=0;k<2;k++) {
      panes+=`<path class="pane" style="--n:${total++}" d="M${(x+bw*(.12+k*.34)).toFixed(1)} ${(top+6+j*12).toFixed(1)}h${(bw*.22).toFixed(1)}v7h-${(bw*.22).toFixed(1)}z"/>`
    }
  }
  for(const [at,k] of [[40,.4],[75,.75],[100,.965]]) {
    const i=Math.min(count-1,Math.floor(k*count)), x=(i+.45)*step
    flags+=`<g class="flag" data-at="${at}" transform="translate(${x} ${height-tallAt(i)-6})"><path fill="#0a0f20" d="M-1 4V-18H1V4Z"/><path class="cloth" d="M1 -18 15 -15 10 -11 14 -6 1 -7Z"/></g>`
  }
  const el=svg(flags+body+panes,`0 -22 ${w} ${height+22}`,'skyline')
  const pane=[...el.querySelectorAll('.pane')], flag=[...el.querySelectorAll('.flag')]
  // Windows light in a scattered order, the way people wake.
  const order=pane.map((p,i)=>[((i*7+3)*13)%97,p]).sort((a,b)=>a[0]-b[0]).map(x=>x[1])
  let was=-1, stars=-1
  return {el,set(awake) {
    const n=Math.round(clamp(awake)*order.length)
    if(n!==was) { order.forEach((p,i)=>p.classList.toggle('lit',i<n)); was=n }
    const up=(awake>=.4)+(awake>=.75)+(awake>=.995)
    if(up!==stars) { flag.forEach((f,i)=>f.classList.toggle('up',i<up)); stars=up }
  }}
}

export function createHud({act,open,project,yaw}) {
  const canvas=h('canvas',{'aria-hidden':'true'})
  const press=verb=>({onpointerdown:e=>{ if(e.button>0) return; e.preventDefault(); act(verb,e) },onclick:e=>{ if(e.detail===0) act(verb,e) }})
  const drumButton=h('button.drum',{'aria-label':'Hit the drum','data-drum':'',...press('drum')},canvas)
  const drum=createDrum(canvas)
  const powers=players.map(([kind,label],i)=>({kind,
    b:h('button.power.cut.on-paper',{'aria-label':label,title:label,data:{kind},...press(kind)},icon(kind,'bare'),h('span.fill',icon(kind)),h('kbd',String(i+1)))}))
  const promptLabel=h('span'), promptKey=h('kbd','E')
  const prompt=h('button.prompt.cut.b.on-paper.mint',{hidden:true,onclick:()=>act('call')},promptKey,promptLabel)
  const verbs=h('div.verbs',h('div.powers',powers.map(p=>p.b)),drumButton)

  const rank=h('b'), level=h('i')
  const title=h('b'), detail=h('span')
  const job=h('span.job.cut.c.on-paper',title,detail)
  const stub=h('span.rank.cut.coral',level,rank)
  const ticket=h('button.stubs',{onclick:()=>open('journal'),title:'Journal (J)'},stub,job)
  const roofs=skyline()
  const place=h('b'), share=h('span')
  const town=h('button.town',{onclick:()=>open('map'),title:'City map (M)'},roofs.el,h('span.kerb.cut.on-paper',place,share))
  const pause=h('button.round',{'aria-label':'Pause',title:'Pause (Esc)',onclick:()=>open('pause')},icon('pause'))

  const bars=h('span.bars'), venue=h('b'), opener=h('span'), ears=h('b.ears'), earsBox=h('span.listeners',icon('crowd'),ears)
  const setBoard=h('div.set.cut.on-paper',{hidden:true,role:'status'},h('div',venue,opener),bars,earsBox)
  // The phrase to play back, as notes on one bar of music, right above the hand.
  const pips=h('span.pips',{hidden:true}), notes=h('span.notes'), head=h('i.playhead'), turnOf=h('b'), phrase=h('div.phrase.cut.c.on-paper',{hidden:true},turnOf,h('span.staff',notes,head),pips)
  // A favour asked from a window: a note pinned under the sill.
  const wish=h('span.wish'), wants=h('b'), wishPips=h('span.pips'), favour=h('div.favour.cut.b.on-paper',{hidden:true,role:'status'},wish,h('span',wants,wishPips))
  const pointer=h('div.pointer',{hidden:true,'aria-hidden':'true'},svg('<path fill="#0a0f20" opacity=".5" d="M28 8 49 28 29 48 33 33 7 35 7 23 33 22Z"/><path fill="#f4523f" d="M24 3 45 23 25 43 29 28 3 30 3 18 29 17Z"/><path fill="#ffb43f" d="M24 3 45 23 29 20Z"/>'))
  const coachText=h('span'), coach=h('p.coach.cut.night',{hidden:true,role:'status'},coachText)
  const slips=h('ul.slips',{role:'status','aria-live':'polite'})
  const beam=h('div.caught',{hidden:true,'aria-hidden':'true'})

  const el=h('section.hud',{'aria-label':'Street'},beam,favour,pointer,
    h('div.north',ticket,setBoard,h('div.corner',town,pause)),slips,coach,h('div.south',phrase,prompt,verbs))

  let round=null, size=''
  let wide=innerWidth, high=innerHeight, staffWidth=300
  function resize() {
    wide=innerWidth; high=innerHeight; staffWidth=Math.min(360,wide-32)-60
    round=innerWidth<720||(matchMedia('(pointer:coarse)').matches&&innerHeight<520)
    el.classList.toggle('hands',round)
    const s=round?Math.round(clamp(innerWidth*.47,168,204)):0
    const w=round?s:Math.round(clamp(innerWidth*.235,270,330)), ht=round?s:Math.round(w*.45)
    if(size===w+'x'+ht) return
    canvas.style.width=w+'px'; canvas.style.height=ht+'px'; drum.layout(w,ht,round); size=w+'x'+ht
  }
  resize()

  function notice({kind='list',title,detail,stock='',life=4200,action}) {
    const li=h('li.slip.cut.on-paper'+(stock?'.'+stock:''),icon(kind),h('span',h('b',title),detail&&h('span',detail)),action&&h('button.word',{onclick:action.run},action.label))
    while(slips.children.length>2) slips.firstChild.remove()
    slips.append(li)
    setTimeout(()=>{ li.classList.add('gone'); setTimeout(()=>li.remove(),320) },life)
  }
  let poster=null
  function rankUp(n,{name,gives,item},wear) {
    poster?.remove()
    const p=poster=h('div.poster.cut.b.coral',{role:'status'},h('b.n',{'aria-hidden':'true'},String(n)),
      h('div',h('h2',name),gives&&h('p',gives)),
      item&&h('button.ticket',{onclick:()=>{ p.remove(); wear(item) }},'Try it on'))
    el.append(p)
    setTimeout(()=>{ p.classList.add('gone'); setTimeout(()=>p.remove(),400) },6000)
  }
  let target=0, barCount=-1, phraseKey=''
  function update(s,{beat=0,dt=.016,reduced=false}) {
    drum.draw({beat,dt,reduced,groove:s.groove??0,tier:s.tier??0})
    for(const {kind,b} of powers) {
      const p=s.powers?.[kind]
      put(b,'hidden',!p||p.owned===false||p.joined===false)
      if(!p) continue
      const ready=clamp(p.ready??0)
      put(b,'--ready',(100-ready*100).toFixed(0)+'%')
      put(b,'.ready',ready>=1); put(b,'aria-disabled',ready<1?'true':null)
    }
    put(prompt,'hidden',!s.prompt||!!s.talk)
    if(s.prompt) { put(promptLabel,'text',s.prompt.label); put(promptKey,'text',s.prompt.key??'E') }

    const p=s.profile??{}
    put(rank,'text',String(p.rank??1))
    const xp=p.next?clamp((p.xp-p.from)/Math.max(1,p.next.xp-p.from)):1
    put(level,'--xp',(xp*100).toFixed(0)+'%')
    put(ticket,'aria-label',`Rank ${p.rank??1}. ${s.objective?.title??''}. Open the journal`)
    put(job,'hidden',!s.objective)
    if(s.objective) {
      if(put(title,'text',s.objective.title)&&!reduced) { job.classList.remove('fresh'); void job.offsetWidth; job.classList.add('fresh') }
      put(detail,'text',s.objective.detail??''); put(detail,'hidden',!s.objective.detail)
    }
    const awake=s.district?.awake??0, pct=awake>1?awake/100:awake
    roofs.set(pct)
    put(place,'text',s.district?.name??''); put(share,'text',Math.floor(pct*100)+'%')
    put(town,'aria-label',`${s.district?.name??'Bellwater'}, ${Math.floor(pct*100)} per cent awake. Open the city map`)

    put(el,'.talking',!!s.talk)
    const set=s.set
    put(setBoard,'hidden',!set); put(el,'.playing',!!set)
    if(set) {
      const name={bass:'Kai',brass:'Inez',keys:'Sol',drum:'Mara'}[set.opener]??''
      put(venue,'text',set.name??set.venue??'')
      put(opener,'text',name&&name+' opens')
      if(barCount!==set.bars) { barCount=set.bars; fill(bars,Array.from({length:set.bars},()=>h('i'))) }
      ;[...bars.children].forEach((b,i)=>{ put(b,'.done',i<set.bar-1); put(b,'.now',i===set.bar-1) })
      put(ears,'text',number(set.listeners??0)); put(earsBox,'aria-label',`${set.listeners??0} listening`)
    }
    play(s,beat); asked(s)
    point(s)
  }
  // Whoever wants a rhythm from the player writes it on the same line of music:
  // a show on a stage, a scene on a corner, or Kai making up his mind.
  function play(s,beat) {
    const set=s.set?.phase!=='bow'&&s.set, scene=!set&&!s.talk&&s.scenes?.find(x=>x.cue), cue=scene?.cue, echo=!set&&!cue&&!s.talk&&s.echo
    put(phrase,'hidden',!set&&!cue&&!echo)
    if(!set&&!cue&&!echo) return
    const name={bass:'Kai',brass:'Inez',keys:'Sol',drum:'Mara'}[set?.opener]??''
    const j=set||cue||{pattern:[0,1,2,3],mine:true,got:echo.got,need:echo.need}
    put(turnOf,'text',set?{count:'Wait for the bar',call:'Listen to '+name,answer:'Play it back',lead:'Your bar, play anything',echo:'They clap it back',all:'All together'}[set.phase]??'':echo?'Keep time for Kai':!j.mine?'Listen first':j.hits?'Play it back':scene.title??'Keep time')
    put(phrase,'.mine',!!j.mine)
    const list=j.pattern??[], k=list.join()
    if(k!==phraseKey) { phraseKey=k; fill(notes,list.map(x=>h('i',{style:{'--x':x/4*100+'%'}}))) }
    ;[...notes.children].forEach((n,i)=>put(n,'data-hit',String(j.hits?.[i]??0)))
    const from=set?(set.start??0)+(Math.max(1,set.bar)-1)*4:Number.isFinite(j.at)?j.at:0, at=(((beat-from)%4)+4)%4
    put(head,'transform',`translateX(${set&&set.bar<1?0:Math.round(at/4*staffWidth)}px)`)
    count(pips,j.got,set?0:j.need)
  }
  function count(box,got=0,need=0) {
    put(box,'hidden',!need)
    if(!need) return
    const n=need>14?10:need, done=need>14?Math.floor(got/need*10):Math.floor(got)
    if(box.children.length!==n) fill(box,Array.from({length:n},()=>h('i')))
    ;[...box.children].forEach((p,i)=>put(p,'.on',i<done))
    put(box,'aria-label',need>14?`${Math.round(got/need*100)} per cent`:`${done} of ${need}`)
  }
  let wishKey=''
  function asked(s) {
    const a=!s.talk&&!s.set&&s.ask, q=a&&project?.(a.x,a.y,150)
    put(favour,'hidden',!a)
    if(!a) return
    const key=a.house+a.does+(a.kind??'')
    if(key!==wishKey) {
      wishKey=key
      fill(wish,icon({beat:'drum',hush:'moon',groove:'horn',come:'shoe',power:a.kind}[a.does]??'window'))
      wants.textContent={beat:'Keep a steady beat',hush:'Stop drumming for a moment',groove:'Play louder',come:'Come under the window',power:{bass:'Kai’s thump',brass:'Inez’s call',keys:'Sol’s waltz'}[a.kind]}[a.does]??'They need you'
    }
    count(wishPips,a.got,a.does==='beat'||a.does==='hush'?a.need:0)
    // A window out of the picture keeps its note at the edge it is behind.
    const turn=Math.atan2(a.y-s.lead.y,a.x-s.lead.x)+Math.PI/2-(yaw?.()??0), x=q?.visible?q.x:Math.sin(turn)<0?0:wide, y=q?.visible?q.y:high*.32
    put(favour,'transform',`translate(${Math.round(clamp(x,wide<720?126:150,wide-(wide<720?126:150)))}px,${Math.round(clamp(y,wide<720?150:110,high*.55))}px) translate(-50%,0)`)
  }
  // A paper arrow at the edge, only while the next corner is out of sight.
  function point(s) {
    const t=s.objective?.path?.[1]??s.objective?.target
    const far=t&&s.lead&&Math.hypot(t.x-s.lead.x,t.y-s.lead.y)>170
    if(!far||s.talk||s.set) { put(pointer,'hidden',true); return }
    const q=project?.(t.x,t.y,20), phone=wide<720, m=phone?30:70
    if(q?.visible&&q.x>m&&q.x<wide-m&&q.y>90&&q.y<high-150) { put(pointer,'hidden',true); return }
    // World north is up the street when the camera faces north.
    const a=Math.atan2(t.y-s.lead.y,t.x-s.lead.x)-(yaw?.()??0)
    let d=a-target; d=Math.atan2(Math.sin(d),Math.cos(d)); target+=d*.18
    const rx=wide*.5-(phone?40:130), ry=high*.5-(phone?210:150)
    put(pointer,'hidden',false)
    put(pointer,'transform',`translate(${(wide/2+Math.cos(target)*rx).toFixed(0)}px,${(high*.47+Math.sin(target)*ry).toFixed(0)}px) rotate(${(target*180/Math.PI).toFixed(0)}deg)`)
  }
  const replay=(kind,name)=>{ const p=powers.find(x=>x.kind===kind)?.b; if(!p) return; p.classList.remove('fired','no'); void p.offsetWidth; p.classList.add(name) }
  let coachNow='', held=0
  return {
    el,update,resize,notice,rankUp,hit:(q,t)=>drum.hit(q,t),drumButton,ticket,
    // Keys in square brackets are printed as keycaps.
    coach(text='') {
      if(text===coachNow||performance.now()<held) return
      coachNow=text; coach.hidden=!text
      if(!text) return
      fill(coachText,text.split(/(\[[^\]]+\])/).map(x=>x[0]==='['?h('kbd',x.slice(1,-1)):x))
      coach.classList.remove('in'); void coach.offsetWidth; coach.classList.add('in')
    },
    // Says which of the three camera heights is on, then gets out of the way.
    view(name) { coachNow='view'; coach.hidden=false; fill(coachText,{close:'Close behind Mara',street:'Street view',high:'From the rooftops'}[name]??'Another view'); coach.classList.remove('in'); void coach.offsetWidth; coach.classList.add('in'); held=performance.now()+1300 },
    flash:kind=>replay(kind,'fired'), refuse:kind=>replay(kind,'no'),
    caught() { beam.hidden=false; beam.classList.remove('on'); void beam.offsetWidth; beam.classList.add('on'); setTimeout(()=>{ beam.hidden=true },1600) }
  }
}
