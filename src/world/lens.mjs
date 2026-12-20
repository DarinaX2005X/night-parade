// The follow camera and the named shots. The lens is long, low and close, and
// looks a little across the street so one row of houses is always nearer.
import * as T from '../three.mjs'
import {houses,landmarkPlots} from './layout.mjs'
import {districts,districtAt} from '../districts.mjs'

const pi=Math.PI, tau=pi*2, turn=a=>((a+Math.PI)%tau+tau)%tau-Math.PI
const ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2
const boxes=houses.map(h=>{ const s=Math.abs(Math.sin(h.side))>.5, x=h.x-Math.sin(h.side)*h.d/2,y=h.y-Math.cos(h.side)*h.d/2,a=(s?h.d:h.w)/2+40,b=(s?h.w:h.d)/2+40; return [x-a,y-b,x+a,y+b,h.h+46] })

export function createLens() {
  const camera=new T.PerspectiveCamera(36,1.6,9,9000)
  let yaw=0, manual=0, back=false, view={yaw:0,pitch:0,zoom:.3}, zoom=.3, pitch=0, auto=true, reach=0, lift=0, cut=0, lean=.165, aspect=1.6, shot=null, from=null, since=9, span=1.4, crowd=0, near=boxes, scan=0
  const now={p:new T.Vector3(0,110,2000),l:new T.Vector3(0,70,1600),fov:36}, focus=new T.Vector3(), speed=new T.Vector3(), seen=new T.Vector3(1e9,0,0)
  const goal={p:new T.Vector3(),l:new T.Vector3(),fov:36}
  const inside=(x,y,z)=>near.some(b=>z<b[4]&&x>b[0]&&x<b[2]&&y>b[1]&&y<b[3])
  // Close, street and high are one curve. At the near end she is 38 per cent
  // of the frame, at the far end 18, and the lens climbs as it backs away. It
  // stands off her right shoulder, so she keeps to one side of the picture and
  // the street opens on the other.
  function follow(o,state,dt) {
    const n=crowd, tall=Math.max(0,Math.min(1,1.2/aspect-.55)), far_=Math.pow(zoom,1.2)
    const want=(316+351*far_)*(1+.22*n)*(1+.26*tall), up=Math.max(.06,Math.min(1.15,.20+.40*far_+.17*n+pitch))
    const fx=Math.sin(yaw),fy=-Math.cos(yaw), off=.165*(1-.6*tall)*(1-.2*far_)
    const place=(d,e,q)=>[focus.x-(fx*Math.cos(q)+fy*Math.sin(q))*d*Math.cos(e),48+Math.sin(e)*d,focus.z-(fy*Math.cos(q)-fx*Math.sin(q))*d*Math.cos(e)]
    // A wall in the way: try the other shoulder, then a small climb. When she
    // stands with her back to a house neither helps, and the house is cut away.
    let best=0,angle=up,turned=off
    search: for(const e of [0,.12,.24]) for(const q of lean<0?[-off,0,off]:[off,0,-off]) {
      let d=80; for(;d<want;d+=22) { const [x,h,y]=place(d,up+e,q); if(inside(x,y,h)) break }
      const free=Math.min(want,d-22); if(free>best+40) { best=free; angle=up+e; turned=q }
      if(free>=want*.94) break search
    }
    const walled=best<want*.9; if(walled) { angle=up+.10; turned=lean<0?-off:off }
    cut+=((walled?1:0)-cut)*(1-Math.exp(-dt*(walled?9:4))); best=want
    reach=reach?reach+(best-reach)*(1-Math.exp(-dt*3)):best
    lift+=((angle-up)-lift)*(1-Math.exp(-dt*(angle-up>lift?4:1.2)))
    lean+=(turned-lean)*(1-Math.exp(-dt*2.2))
    const e=Math.min(1.2,up+lift), [x,h,y]=place(reach,e,lean), aim=e-(.142-.04*far_), a=yaw
    o.p.set(x,h,y); o.l.set(x+Math.sin(a)*Math.cos(aim)*600,h-Math.sin(aim)*600,y-Math.cos(a)*Math.cos(aim)*600); o.fov=36
  }
  const shots={
    follow,
    // A quiet frame for the wordmark: she stands low on one side, the moon and
    // the far street fill the middle, the near wall keeps the other side dark.
    title(o,state,dt,t) {
      const L=state.lead, w=aspect>1, fx=0, s=w?-118:0, b=Math.sin(t*.16)
      o.p.set(L.x+s*.35+b*5,w?46:58,L.y+(w?232:330)); o.l.set(L.x+s+b*2,w?86:-5,L.y-160); o.fov=w?36:40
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
    // From the sill of the window that is being sung to, down at the band.
    serenade(o,state,dt,t) {
      const w=state.window??{x:state.lead.x,y:state.lead.y+165,side:pi}, nx=Math.sin(w.side),ny=Math.cos(w.side), e=ease(Math.min(1,t/11)), out=26+e*26, side=54-e*54+Math.sin(t*.13)*7*e, tall=aspect>1?0:1
      o.p.set(w.x+nx*out+ny*side,164-e*34,w.y+ny*out-nx*side); o.l.set(w.x+nx*205,30-e*4+tall*10,w.y+ny*205); o.fov=(tall?56:44)-e*6
    },
    wardrobe(o,state) {
      const L=state.lead,a=Math.atan2(L.dx||0,-(L.dy??-1))+Math.PI-.42,w=aspect>1, fx=Math.sin(a),fy=-Math.cos(a), s=w?46:0
      o.p.set(L.x-fx*212-fy*s,62,L.y-fy*212+fx*s); o.l.set(L.x-fy*s,w?44:28,L.y+fx*s); o.fov=30
    }
  }
  return {
    camera,focus,
    get cut() { return cut },
    get yaw() { return yaw }, set yaw(v) { yaw=v },
    orbit(dx) { yaw=turn(yaw+dx); manual=2.4 },
    // The player's view. yaw and pitch arrive as running totals, so what counts
    // is how far they moved since the last frame.
    setView(v) {
      const y=v.yaw??view.yaw, dy=y-view.yaw
      if(v.recenter) { back=true; manual=0 } else if(Math.abs(dy)>1e-5) { yaw=turn(yaw+dy); manual=2.4; back=false }
      if(v.pitch!==undefined&&v.pitch!==view.pitch) manual=Math.max(manual,1.2)
      auto=v.follow!==false
      view={yaw:y,pitch:Math.max(-.3,Math.min(.85,v.pitch??view.pitch)),zoom:Math.max(0,Math.min(1,v.zoom??view.zoom))}
    },
    resize(a) { aspect=a; camera.aspect=a },
    shot(name,time=1.5) { const next=name&&shots[name]?name:null; if(next===shot) return; from={p:now.p.clone(),l:now.l.clone(),fov:now.fov}; since=0; span=time; shot=next; this.t0=null },
    get name() { return shot??'follow' },
    jump() { since=99 },
    update(state,dt,t,reduced) {
      const L=state.lead
      if(Math.hypot(L.x-seen.x,L.y-seen.z)>500) { near=boxes.filter(b=>L.x>b[0]-1100&&L.x<b[2]+1100&&L.y>b[1]-1100&&L.y<b[3]+1100); seen.set(L.x,0,L.y); if(Math.hypot(L.x-focus.x,L.y-focus.z)>700) { focus.set(L.x,0,L.y); since=99; if(L.dx||L.dy) yaw=Math.atan2(L.dx,-L.dy) } }
      const k=1-Math.exp(-dt*9); focus.x+=(L.x-focus.x)*k; focus.z+=(L.y-focus.z)*k
      crowd+=(Math.min(1,(state.crowd?.length??0)/60)-crowd)*(1-Math.exp(-dt*.7))
      manual=Math.max(0,manual-dt)
      const soft=1-Math.exp(-dt*9); zoom+=(view.zoom-zoom)*soft; pitch+=(view.pitch-pitch)*soft
      if(back) { const d=turn(Math.atan2(L.dx,-L.dy)-yaw); yaw=turn(yaw+d*(1-Math.exp(-dt*6))); if(Math.abs(d)<.03) back=false }
      else if(auto&&!manual&&L.speed>14) { // swing round behind her, slower the further it is
        const want=turn(Math.atan2(L.dx,-L.dy)-yaw), a=Math.abs(want)
        yaw=turn(yaw+Math.sign(want)*Math.min(a,dt*Math.min(1.5+.75*Math.max(0,Math.min(1,(a-1.65)/.5)),a*1.9)))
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
