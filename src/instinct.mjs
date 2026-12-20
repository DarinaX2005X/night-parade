// Street decisions. Only the musician's own participation can change here.
// A player's promise, opening, itinerary and money are never delegated.
const voices={
 bass:{
  listen:'Four steady steps. Give me those on your drum.',
  refuse:'Slow down. My bass is older than the ferry.',
  join:'Good time. I can walk to that.',
  lead:'Keep the low note behind me. I’ll set the pace.'
 },
 brass:{
  listen:'Three quick notes. Save a breath for the last one.',
  refuse:'You gave my first note away. Play it back to me.',
  join:'There it is. I’ll walk with you.',
  lead:'Let me take the front for a bar or two.'
 },
 keys:{
  listen:'Hear that gap? That’s where the sail folds.',
  refuse:'Too fast for my bellows. Try that again.',
  join:'I heard you leave space. I’ll fill it.',
  partner:'I know that horn. I can answer Inez.'
 }
}

export function musicianChoice(company,kind,event,g,previous='none'){
 const s=company.snapshot(),trust=s.trust[kind],memory=s.memory[kind]
 const rapid=!!g.fast, matched=previous==='matched', repaired=matched||s.heard.includes(kind)
 const context={trust,memory,previous,rapid,promise:s.promise,requestedSol:s.requestedSol,
   joined:s.joined,rehearsed:s.rehearsed,route:s.route||'',district:g.district?.id||'moon',
   crowd:Math.min(80,g.count)}
 const support=kind==='keys'&&s.joined.includes('brass')
 const open=trust>=0||repaired
 const allowed=['listen','refuse']
 if(open&&(matched||!rapid&&(trust>0||kind==='bass'&&g.count>=4||support))){
   allowed.push('join')
   if(matched&&kind!=='keys')allowed.push('lead')
   if(support)allowed.push('partner')
 }
 let action='listen'
 if((!open||rapid)&&!matched)action='refuse'
 else if(allowed.includes('partner')&&s.requestedSol)action='partner'
 else if(allowed.includes('lead'))action='lead'
 else if(allowed.includes('join')&&(matched||trust>0||support||kind==='bass'&&g.lead.speed<8))action='join'
 if(previous==='missed')action='listen'
 const line=previous==='missed'?'One more time. Let my four notes finish first.':voices[kind][action]
 return {event,kind,allowed,context,action,line}
}

export function applyChoice(company,actor,choice,beat){
 const kind=actor.kind
 if(!choice.allowed.includes(choice.action)||actor.joined||company.snapshot().outcome)return false
 const {action,context}=choice
 if(action==='refuse'||action==='listen'){
   if(action==='refuse')company.hesitate(kind,true)
   actor.expression=action
   actor.silentUntil=action==='refuse'?beat+4:0
   return true
 }
 if(!['join','lead','partner'].includes(action))return false
 company.hesitate(kind,false)
 if(context.previous==='matched'&&company.snapshot().trust[kind]<0)company.act(kind,'story')
 if(!company.canJoin(kind)&&!company.act(kind,'invite').ok)return false
 if(action==='lead')actor.frontUntil=beat+12
 if(context.previous==='matched'||action==='partner')company.act(kind,'rehearse')
 actor.expression=action==='lead'?'lead':'answer'
 actor.silentUntil=0
 return true
}

// The chart is in quarter notes. Each tap belongs to at most one note.
// A forgiving first pass lets the player miss a single attack.
export function matchTap(pattern,hits,position){
 let nearest=-1,distance=.31
 for(let i=0;i<pattern.length;i++){
   const d=Math.abs(pattern[i]-position)
   if(!hits[i]&&d<distance){distance=d;nearest=i}
 }
 if(nearest!==-1)hits[nearest]=true
 return nearest
}

export function instincts(g,remote){
 const pending=new Map(),seen=new Set()
 let serial=0,notice=null,dead=false
 const revision=()=>JSON.stringify(g.company.snapshot())
 const close=a=>Math.hypot(g.lead.x-a.x,g.lead.y-a.y)<151
 const listening=a=>!dead&&!g.company.open&&!g.tour?.blocked&&!g.tour?.showing&&
   !g.company.canJoin(a.kind)&&close(a)&&!g.company.snapshot().outcome
 function choose(a,event,beat,result='none'){
   if(!listening(a))return
   const fallback=musicianChoice(g.company,a.kind,event,g,result)
   const rev=revision(),token=++serial
   pending.set(a.kind,token)
   const valid=()=>pending.get(a.kind)===token&&listening(a)&&revision()===rev
   function commit(choice,live=false){
     if(!valid())return
     pending.delete(a.kind)
     const now=g.beat??beat
     if(applyChoice(g.company,a,choice,now)){
       notice={kind:a.kind,line:choice.line,live,until:now+6}
       a.actingUntil=now+5
     }
   }
   if(!remote||seen.has(a.kind+event)||pending.size>1)return commit(fallback)
   seen.add(a.kind+event)
   const {kind,context,allowed}=fallback
   a.expression='wait'
   a.actingUntil=beat+6
   // One bounded request per arrival and response. A late reply cannot
   // recall a departing musician or change an invitation made meanwhile.
   const timer=setTimeout(()=>commit(fallback),3600)
   remote({kind,event,context,allowed}).then(response=>{
     clearTimeout(timer)
     if(!valid())return
     if(!response||!allowed.includes(response.action)||typeof response.line!=='string'||!response.line.trim()||response.line.length>86)
       return commit(fallback)
     commit({...fallback,action:response.action,line:response.line},true)
   }).catch(()=>{clearTimeout(timer);commit(fallback)})
 }
 function tick(beat,dt){
   g.beat=beat
   for(const a of g.players){
     if(a.actingUntil<beat)a.expression=''
     if(a.frontUntil)a.inFront=beat<a.frontUntil && !g.concert
     if(a.inFront)a.expression='lead'
     if(a.joined||!close(a)){
       pending.delete(a.kind)
       if(!close(a)){
         if(a.greeted)g.company.hesitate(a.kind,false)
         a.visit=0;a.greeted=false
       }
       continue
     }
     if(g.exchange?.kind===a.kind)continue
     a.visit=(a.visit||0)+dt
     if(a.visit>.27&&!a.greeted&&!g.company.canJoin(a.kind)){
       a.greeted=true;choose(a,'arrival',beat)
     }
   }
   if(notice&&notice.until<beat)notice=null
 }
 return {tick,choose,get notice(){return notice},cancel(){notice=null;pending.clear()},destroy(){dead=true;pending.clear()}}
}
