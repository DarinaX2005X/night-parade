import {inside as inCity, insideCore, localRoads, coreRoads, members, listeners} from './map.mjs'

const dist = (a,b)=>Math.hypot(b.x-a.x,b.y-a.y)
const onStage = a=>a.y<=255 && Math.abs(a.x)<=210
const gateY = 775

function geometry(city){
const inside=city?inCity:insideCore
// Fraction of a straight footstep continuously covered by the union of roads.
// Extend the covered interval from zero. Two valid endpoints alone would let
// a player shave the corners at the mouth of a bridge.
function reach(x,y,u,v) {
  let to=0, last=-1
  while(to>last) {
    last=to
    const px=x+u*to, py=y+v*to
    for(const r of city?localRoads(px,py):coreRoads) {
      if(px<r[0]-1e-8 || px>r[2]+1e-8 || py<r[1]-1e-8 || py>r[3]+1e-8) continue
      const tx = u===0 ? 1 : (r[u>0?2:0]-x)/u
      const ty = v===0 ? 1 : (r[v>0?3:1]-y)/v
      to=Math.max(to,Math.min(tx,ty))
      if(to>=1) return 1
    }
  }
  return to
}

function visible(a,b) {
  return reach(a.x,a.y,b.x-a.x,b.y-a.y)===1
}

// Slide along a face when a diagonal is obstructed. A stalled player
// can turn immediately, without a hidden bank of velocity against the wall.
function slide(a,u,v) {
  const {x,y}=a
  const t=reach(x,y,u,v)
  let dx=t*u, dy=t*v
  if(t<1) {
    const sx=u*reach(x,y,u,0), sy=v*reach(x,y,0,v)
    if(Math.abs(sx)>Math.abs(dx)+1e-7) {dx=sx;dy=0}
    else if(Math.abs(sy)>Math.abs(dy)+1e-7) {dx=0;dy=sy}
    // Nearly axial input just outside a lip can otherwise approach its
    // corner asymptotically. Spend only unused travel on the final step
    // along the wall, never more than half a world unit.
    if(a.id===0 && dx*dx+dy*dy<.25) {
      const budget=Math.min(.5,Math.hypot(u,v))
      for(const [l,top,r,bottom] of city?localRoads(x,y):coreRoads) {
        const px=Math.max(l,Math.min(x,r)), py=Math.max(top,Math.min(y,bottom))
        if((px===x && py===y) || (px-x)*u<0 || (py-y)*v<0 || Math.hypot(px-x,py-y)>budget) continue
        if(inside(px+u,py+v) && reach(x,y,px-x,py-y)===1) return {x:px,y:py}
      }
    }
  }
  if(!inside(x+dx,y+dy)) {dx*=.999999;dy*=.999999}
  return {x:x+dx,y:y+dy}
}

return {slide,visible}
}

function person(id,kind,x,y) {
  return {id,kind,x,y,dx:0,dy:-1,speed:0,stride:0,joined:id===0,arrived:false,queued:false}
}

function walk(p,dest,dt) {
  const a=p.actor
  p.u=(dest.x-a.x)/dt
  p.v=(dest.y-a.y)/dt
  a.x=dest.x
  a.y=dest.y
  a.speed=Math.hypot(p.u,p.v)
  a.stride+=a.speed*dt/(a.kind==='fan'?51:67)
  if(a.speed>3) {
    a.dx=p.u/a.speed
    a.dy=p.v/a.speed
  }
}

function steer(p,u,v,limit) {
  const f=Math.min(1,limit/(Math.hypot(u-p.u,v-p.v)||1))
  p.u+=(u-p.u)*f
  p.v+=(v-p.v)*f
}

// Stagger shoulders and horizons of the audience. Keep a gap for Mara,
// who can enter from either wing as well as down the center.
function seating(lead) {
  const band=[], fans=[]
  for(const x of [-80,80,-153,153]) {
    const pos={x,y:92}
    if(dist(pos,lead)>63) band.push(pos)
  }
  for(let i=0;i<4;i++) {
    for(let j=0;j<11;j++) {
      const pos={x:(j-5)*38+(i%2?7:-7),y:142+i*33+4*Math.sin(i+2*j)}
      if(dist(pos,lead)>44) fans.push(pos)
    }
  }
  return {band,fans}
}

export function createCrowd({roam=false,fragile=false,city=false,canJoin=()=>true,locals=[]}={}) {
  const {slide,visible}=geometry(city)
  const lead=person(0,'drum',0,1650)
  const actors=[...members,...listeners,...locals].map((m,i)=>person(i+1,m.kind||'fan',m.x,m.y))
  const head={actor:lead,u:0,v:0}
  const moving=[head]
  const gates=[
    {x:-235,cols:2,period:1/1.4,line:[],free:0,tickets:0},
    {x:440,cols:5,period:1/7,line:[],free:0,tickets:0}
  ]
  let time=0, fanCount=0, bandCount=0, seats
  // Each walker holds a cursor. Old path nodes drop out of reach as soon
  // as the last walker advances, including when the camera leaves a queue.
  let tip={x:lead.x,y:lead.y,s:0,dx:0,dy:-1}

  function drive(dt,ix,iy) {
    if(lead.arrived) return
    const norm=Math.max(1,Math.hypot(ix,iy))
    steer(head,ix*125/norm,iy*125/norm,dt*(ix||iy?840:1180))
    const dest=slide(lead,head.u*dt,head.v*dt)
    // Save the exact bend if a longer chord would clip a building.
    if(!visible(tip,dest) || dist(tip,lead)>=10) recordTurn()
    walk(head,dest,dt)
    if(!roam && onStage(lead)) {
      lead.arrived=true
      lead.speed=0
      seats=seating({x:0,y:92})
    }
  }

  function recordTurn() {
    tip=tip.next={x:lead.x,y:lead.y,s:tip.s+dist(tip,lead),dx:lead.dx,dy:lead.dy}
  }

  // The players make room on the street for a call. Work in world space,
  // independent of camera rotation. Original corner positions remain fixed.
  const waiting=city?actors.slice(0,members.length).map(actor=>({actor,u:0,v:0,offset:0})):[]
  const localsOnFoot=city?actors.filter(a=>a.kind==='fan').map(a=>({actor:a,x:a.x,y:a.y,u:0,v:0})):[]
  function makeRoom(dt){
    // Port workers drift between shifts. Near the music they turn to listen
    // before joining. Walk each segment through the normal collision test.
    for(const p of localsOnFoot){
      const a=p.actor
      if(a.joined||dist(lead,p)>1280)continue
      const n=a.id
      const amount=Math.min(1,Math.max(0,(dist(lead,p)-125)/175))
      const dx=p.x+amount*(26+n%5*4)*Math.sin(.85*time+n*2.1)-a.x
      const dy=p.y+amount*21*Math.cos(.71*time+n*3.4)-a.y
      steer(p,Math.max(-34,Math.min(34,dx*2.5)),Math.max(-26,Math.min(26,dy*2)),dt*150)
      walk(p,slide(a,p.u*dt,p.v*dt),dt)
    }
    for(const p of waiting){
      const a=p.actor
      if(a.joined)continue
      const mark=members[a.id-1]
      const d=dist(mark,lead)
      if(!p.offset&&d<208){
        const sign=lead.x>mark.x?-1:1
        p.offset=sign*(a.kind==='bass'?74:51)
      }
      if(d>290)p.offset=0
      const dx=mark.x+p.offset-a.x
      steer(p,Math.min(78,Math.max(-78,5*dx)),0,dt*530)
      walk(p,slide(a,p.u*dt,0),dt)
      if(!a.speed){a.dx=0;a.dy=1}
    }
  }
  function recruit() {
    for(const a of actors) {
      const fan=a.kind==='fan'
      if(a.joined || dist(a,lead)>(fan?118:city?152:96) || !visible(a,lead) || (!fan&&!canJoin(a.kind))) continue
      if(!visible(a,tip)) recordTurn()
      a.joined=true
      const n=fan?fanCount++:bandCount++
      moving.push({
        actor:a, fan, anchor:tip, start:tip.s+dist(tip,lead),
        u:0,v:0, side:fan?[-72,35,-3,73,-36][n%5]:[-39,39,0][n],
        lag:fan?142+41*Math.floor(n/5)+(a.id*17%23):[64,76,115][n]
      })
    }
  }

  function trail(p,end) {
    const a=p.actor
    const limit=Math.max(p.start,lead.arrived?end:end-p.lag)
    let q=p.anchor
    // Resolve bends in order. A walker can round a visible turn a little,
    // never skip a covered block or jump between branches of a hairpin.
    while(q.next && q.next.s<=limit && dist(a,q.next)<100 && visible(a,q.next)) q=q.next
    p.anchor=q
    const next=q.next || lead
    const blocked=q.next && q.next.s<=limit && !visible(a,q.next)
    if(blocked) return q
    const f=Math.max(0,Math.min(1,(limit-q.s)/((q.next?.s??end)-q.s||1)))
    const base={x:q.x+(next.x-q.x)*f,y:q.y+(next.y-q.y)*f}
    if(!visible(a,base)) return q
    const side=p.side*Math.min(1,(end-p.start)/75)
    // Narrow the formation in constrictions. Lateral spread cannot give
    // someone an early pass through the turnstile.
    for(let offset=side;Math.abs(offset)>4;offset*=.5) {
      const dest={x:base.x-q.dy*offset,y:base.y+q.dx*offset}
      if((base.y<gateY)===(dest.y<gateY) && visible(a,dest) && visible(base,dest)) return dest
    }
    return base
  }

  function queuedTarget(p) {
    const g=p.gate, index=g.line.indexOf(p)
    if(index===0 && time>=g.free-.14) {
      // If the first ticket is still on the market side, steer its
      // holder into the opening before letting them run straight ahead.
      const x=p.actor.y>=830?g.x:p.actor.x
      return {x,y:gateY-45}
    }
    // The ticket fixes a file. Those waiting advance one row at a time.
    // Copper's two files fan into four once past the narrow bridge apron.
    const wide=g.cols===2 && index>=4
    const cols=wide?4:g.cols
    const row=wide?1+Math.floor(index/4):Math.floor(index/cols)
    const offset=(p.ticket%2?1:-1)*(.5+Math.floor(p.ticket%cols/2))
    const file=cols===5?p.ticket%5-2:offset
    return {x:g.x+file*37,y:gateY+6+row*32}
  }

  function enqueue(g,p) {
    g.line.push(p)
    p.ticket=g.tickets++
    p.gate=g
    p.actor.queued=true
  }

  let retreat=false, clearCopper=false
  function rescue(){
    if(!fragile)return
    const west=lead.x>=-268&&lead.x<=-202
    if(lead.y<830 && lead.dy<0 && lead.speed>0) clearCopper=false
    if(!retreat && west && lead.y>=530 && lead.y<820 && lead.dy>.6 && lead.speed>56){
      retreat=true
      clearCopper=true
      gates[0].line.length=0
      for(const p of moving){
        if(p===head)continue
        p.gate=null
        p.actor.queued=false
      }
    }
    if(retreat && (lead.y>=852 || (lead.speed>60 && lead.dy<-.7))){
      // Re-form on the accessible side. Everyone still walks from their own feet.
      recordTurn()
      for(const p of moving)if(p!==head&&visible(p.actor,lead)){
        p.anchor=tip
        p.start=tip.s
      }
      retreat=false
    }
  }
  function target(p,end) {
    if(retreat){
      const a=p.actor
      if(a.y>=830)return {x:a.x,y:Math.max(a.y,865)}
      return {x:-235+(a.id%2?18:-18),y:915}
    }
    if(p.gate) return queuedTarget(p)
    if(seats && p.actor.y<=520) {
      p.spot??=(p.fan?seats.fans:seats.band).shift()
      return p.spot
    }
    const dest=trail(p,end)
    if(!p.fan && p.actor.inFront && dist(lead,p.actor)<170){
      const u={x:lead.x+lead.dx*72+lead.dy*p.side*.61,y:lead.y+lead.dy*72-lead.dx*p.side*.61}
      if(visible(lead,u)&&visible(p.actor,u))return u
    }
    if(clearCopper && dest.x<0 && dest.y<830 && p.actor.y>=830) return {x:dest.x,y:830}
    if(p.fan && p.actor.y>=gateY && dest.y<gateY && Math.abs(dest.x)<600) {
      const g=dest.x<0?gates[0]:gates[1]
      if(g.line.length || time<g.free) {
        enqueue(g,p)
        return queuedTarget(p)
      }
    }
    return dest
  }

  function meter(p,dest) {
    const a=p.actor
    if(!p.fan || a.y<gateY || dest.y>=gateY || Math.abs(dest.x)>=600) return
    const g=dest.x<0?gates[0]:gates[1]
    if(time>=g.free && (!g.line.length || g.line[0]===p)) {
      g.free=time+g.period
      if(p.gate) g.line.shift()
      p.gate=null
      a.queued=false
    } else {
      dest.y=gateY
      if(!p.gate) enqueue(g,p)
    }
  }

  function follow(p,dt,end) {
    const a=p.actor, dest=target(p,end)
    const len=dist(a,dest)
    let u=(dest.x-a.x)*6, v=(dest.y-a.y)*6
    const cap=p.fan?163+(a.id*5%13):167
    const factor=Math.min(1,cap/(len*6||1))
    u*=factor
    v*=factor
    // Soft separation. The band keeps priority and Mara never gets shoved.
    // Seated listeners and the metered rows already have reserved places.
    if(!p.spot && !p.gate) {
      for(const other of moving) {
        if(p===other || (!p.fan && other.fan)) continue
        const x=a.x-other.actor.x, y=(a.y-other.actor.y)*1.17
        const gap=other.fan?39:56
        if(Math.abs(x)>=gap || Math.abs(y)>=gap) continue
        const d=Math.hypot(x,y)||.001
        const force=Math.max(0,gap-d)*4/d
        u+=x*force
        v+=y*force
      }
    }
    const scale=Math.min(1,cap/(Math.hypot(u,v)||1))
    steer(p,u*scale,v*scale,dt*1020)
    let step=slide(a,p.u*dt,p.v*dt)
    // Keep a sightline to our last valid breadcrumb. If pressure from a
    // neighbor would strand us behind a corner, take the inside step.
    if(!retreat && !p.spot && !p.gate && !visible(step,p.anchor)) {
      const d=dist(a,p.anchor)
      const f=Math.min(1,cap*dt/(d||1))
      step=slide(a,(p.anchor.x-a.x)*f,(p.anchor.y-a.y)*f)
    }
    // After a retreat, separation pressure must not send the back row
    // onto Copper again while Mara is turning along the market wall.
    if(clearCopper && a.y>=830 && step.x<0 && step.y<830) step.y=830
    meter(p,step)
    walk(p,step,dt)
    if(lead.arrived && onStage(a)) a.arrived=true
  }

  function step(dt,ix=0,iy=0) {
    time+=dt
    drive(dt,ix,iy)
    rescue()
    if(city)makeRoom(dt)
    recruit()
    const end=tip.s+dist(lead,tip)
    for(let i=1;i<moving.length;i++) follow(moving[i],dt,end)
  }

  return {lead,actors,step}
}
