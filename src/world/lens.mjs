// The follow camera and the named shots. The lens is long, low and close, and
// looks a little across the street so one row of houses is always nearer.
import * as T from '../three.mjs'
import {houses,landmarkPlots} from './layout.mjs'
import {districts,districtAt} from '../districts.mjs'

const tau=Math.PI*2, turn=a=>((a+Math.PI)%tau+tau)%tau-Math.PI
const ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2
const boxes=houses.map(h=>{ const s=Math.abs(Math.sin(h.side))>.5, x=h.x-Math.sin(h.side)*h.d/2,y=h.y-Math.cos(h.side)*h.d/2,a=(s?h.d:h.w)/2+9,b=(s?h.w:h.d)/2+9; return [x-a,y-b,x+a,y+b] })

export function createLens() {
  const camera=new T.PerspectiveCamera(36,1.6,9,9000)
  let yaw=0, manual=0, aspect=1.6, shot=null, from=null, since=9, span=1.4, crowd=0, near=boxes, scan=0
  const now={p:new T.Vector3(0,110,2000),l:new T.Vector3(0,70,1600),fov:36}, focus=new T.Vector3(), speed=new T.Vector3(), seen=new T.Vector3(1e9,0,0)
  const goal={p:new T.Vector3(),l:new T.Vector3(),fov:36}
  const inside=(x,y)=>near.some(b=>x>b[0]&&x<b[2]&&y>b[1]&&y<b[3])
  function follow(o,state,dt) {
    const L=state.lead, n=crowd
    const tall=Math.max(0,Math.min(1,1.15/aspect-.35)) // portrait steps back a little
    let dist=322+n*150+tall*120, high=86+n*178+tall*20, side=34+n*8
    const fx=Math.sin(yaw),fy=-Math.cos(yaw)
    const place=d=>[focus.x-fx*d-fy*side*(d/330),focus.z-fy*d+fx*side*(d/330)]
    let free=dist
    for(let d=90;d<=dist;d+=24) { const [x,y]=place(d); if(inside(x,y)) { free=Math.max(150,d-26); break } }
    if(free<dist) { high+=(dist-free)*.42; dist=free }
    const [x,y]=place(dist)
    o.p.set(x,high,y); o.l.set(focus.x+fx*150-fy*22,64+n*8+(328-Math.min(328,dist))*-.05,focus.z+fy*150+fx*22); o.fov=36
  }
  const shots={
    follow,
    // A quiet frame for the wordmark: she stands low on one side, the moon and
    // the far street fill the middle, the near wall keeps the other side dark.
    title(o,state,dt,t) {
      const L=state.lead, w=aspect>1, fx=0, s=w?-118:0, b=Math.sin(t*.16)
      o.p.set(L.x+s*.35+b*5,w?46:58,L.y+(w?232:330)); o.l.set(L.x+s+b*2,w?86:120,L.y-160); o.fov=w?36:40
    },
    talk(o,state) {
      const L=state.lead, who=state.talkAt??state.band?.[0]??L, mx=(L.x+who.x)/2,my=(L.y+who.y)/2, a=Math.atan2(who.x-L.x,-(who.y-L.y)||.01)+1.05
      const d=aspect>1?205:300; o.p.set(mx-Math.sin(a)*d,74,my+Math.cos(a)*d); o.l.set(mx,aspect>1?56:38,my); o.fov=32
    },
    scene(o,state) {
      const L=state.lead,s=state.scenes?.slice().sort((a,b)=>Math.hypot(a.x-L.x,a.y-L.y)-Math.hypot(b.x-L.x,b.y-L.y))[0]??L
      const a=yaw+.5,mx=(L.x+s.x)/2,my=(L.y+s.y)/2,d=Math.min(560,310+Math.hypot(s.x-L.x,s.y-L.y)*.7)
      o.p.set(mx-Math.sin(a)*d,150,my+Math.cos(a)*d); o.l.set(mx,62,my); o.fov=36
    },
    stage(o,state,dt,t) {
      const d=districts.find(v=>v.id===state.set?.venue||v.venue===state.set?.venue)??districtAt(state.lead.x,state.lead.y), plot=landmarkPlots.find(p=>p.id===d.id)
      const a=Math.sin(t*.11)*.34, r=aspect>1?610:900
      o.p.set(plot.x+Math.sin(a)*r,142+Math.sin(t*.07)*26,plot.y+90+Math.cos(a)*r); o.l.set(plot.x,128,plot.y+20); o.fov=36
    },
    serenade(o,state,dt,t) {
      const w=state.window??{x:state.lead.x,y:state.lead.y-150,z:240,side:0}, nx=Math.sin(w.side),ny=Math.cos(w.side), k=Math.min(1,t/9), e=ease(k)
      const r=470-e*150; o.p.set(w.x+nx*r+ny*(90-e*60),70+e*70,w.y+ny*r-nx*(90-e*60)); o.l.set(w.x+nx*50,96+e*66,w.y+ny*50); o.fov=38-e*6
    },
    wardrobe(o,state) {
      const L=state.lead,a=Math.atan2(L.dx||0,-(L.dy??-1))+Math.PI-.42,w=aspect>1, fx=Math.sin(a),fy=-Math.cos(a), s=w?46:0
      o.p.set(L.x-fx*212-fy*s,62,L.y-fy*212+fx*s); o.l.set(L.x-fy*s,w?44:28,L.y+fx*s); o.fov=30
    }
  }
  return {
    camera,focus,
    get yaw() { return yaw }, set yaw(v) { yaw=v },
    orbit(dx) { yaw=turn(yaw+dx); manual=1.6 },
    resize(a) { aspect=a; camera.aspect=a },
    shot(name,time=1.5) { const next=name&&shots[name]?name:null; if(next===shot) return; from={p:now.p.clone(),l:now.l.clone(),fov:now.fov}; since=0; span=time; shot=next; this.t0=null },
    get name() { return shot??'follow' },
    cut() { since=99 },
    update(state,dt,t,reduced) {
      const L=state.lead
      if(Math.hypot(L.x-seen.x,L.y-seen.z)>500) { near=boxes.filter(b=>L.x>b[0]-1100&&L.x<b[2]+1100&&L.y>b[1]-1100&&L.y<b[3]+1100); seen.set(L.x,0,L.y); if(Math.hypot(L.x-focus.x,L.y-focus.z)>700) { focus.set(L.x,0,L.y); since=99; if(L.dx||L.dy) yaw=Math.atan2(L.dx,-L.dy) } }
      const k=1-Math.exp(-dt*9); focus.x+=(L.x-focus.x)*k; focus.z+=(L.y-focus.z)*k
      crowd+=(Math.min(1,(state.crowd?.length??0)/60)-crowd)*(1-Math.exp(-dt*.7))
      manual=Math.max(0,manual-dt)
      if(!manual&&L.speed>14) { // swing round behind her, slower the further it is
        const want=turn(Math.atan2(L.dx,-L.dy)-yaw), a=Math.abs(want)
        yaw=turn(yaw+Math.sign(want)*Math.min(a,dt*(a>2.4?.35:Math.min(1.5,a*1.9))))
      }
      this.t0??=t
      shots[shot??'follow'](goal,state,dt,t-this.t0)
      since+=dt
      const e=from&&since<span?ease(since/span):1
      if(e<1) { now.p.lerpVectors(from.p,goal.p,e); now.l.lerpVectors(from.l,goal.l,e); now.fov=from.fov+(goal.fov-from.fov)*e }
      else { const j=shot||since>90?1:1-Math.exp(-dt*7); if(since>90) since=50; now.p.lerp(goal.p,j); now.l.lerp(goal.l,j); now.fov+=(goal.fov-now.fov)*j }
      camera.position.copy(now.p); camera.fov=now.fov; camera.lookAt(now.l); camera.updateProjectionMatrix(); camera.updateMatrixWorld()
    }
  }
}
