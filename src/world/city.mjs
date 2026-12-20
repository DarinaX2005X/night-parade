// Streams the city in square blocks around the parade. A block is three
// buffers: solids, panes and nothing else, so a street costs two draws. Blocks
// are modelled a few milliseconds at a time, well before they come into view.
import * as T from '../three.mjs'
import {Forge} from './forge.mjs'
import {Panes,cityMaterial,cityDepth,glassMaterial} from './surfaces.mjs'
import {house,back} from './facades.mjs'
import {lamp,span,rail,deck,quays,dress} from './furniture.mjs'
import {landmark} from './landmarks.mjs'
import {houses,lamps,spans,rails,dressing,backs,decks,waters,landmarkPlots,waterAt} from './layout.mjs'
import {districtAt,bounds} from '../districts.mjs'

const S=640, KEEP=3300
export function createCity({reach=2500}={}) {
  const root=new T.Group(), solid=cityMaterial(), depth=cityDepth(), glass=glassMaterial()
  const cells=new Map(), at=(x,y)=>{ const i=Math.floor(x/S),j=Math.floor(y/S),k=i*1000+j; let c=cells.get(k); if(!c) cells.set(k,c={i,j,x:(i+.5)*S,y:(j+.5)*S,jobs:[],mesh:null,glass:null,state:0}); return c }
  for(const h of houses) at(h.x,h.y).jobs.push((f,p)=>house(f,p,h))
  for(const l of lamps) at(l.x,l.y).jobs.push(f=>lamp(f,l))
  for(const s of spans) at(s.x,s.y).jobs.push(f=>span(f,s))
  for(const r of rails) at(r.x,r.y).jobs.push(f=>rail(f,r))
  for(const d of dressing) at(d.x,d.y).jobs.push(f=>dress(f,d))
  for(const b of backs) at(b.x,b.y).jobs.push((f,p)=>back(f,p,b))
  for(const d of decks) if(d.name!=='copper') { const x=(d.rect[0]+d.rect[2])/2,y=(d.rect[1]+d.rect[3])/2; at(x,y).jobs.push(f=>deck(f,d,districtAt(x,y).id)) }
  for(const m of landmarkPlots) at(m.x,m.y-60).jobs.push((f,p)=>landmark(f,p,m.id))
  for(let i=Math.floor((bounds[0]-900)/S);i<=Math.floor((bounds[2]+900)/S);i++) for(let j=Math.floor((bounds[1]-900)/S);j<=Math.floor((bounds[3]+900)/S);j++) {
    const r=[i*S,j*S,(i+1)*S,(j+1)*S]
    for(const w of waters) if(w.rect[0]<=r[2]&&w.rect[2]>=r[0]&&w.rect[1]<=r[3]&&w.rect[3]>=r[1]) {
      const m=[w.rect,r]; const c=at(r[0]+1,r[1]+1)
      c.jobs.push(f=>quays(f,waters,r,(x,y)=>!!waterAt(x,y))(districtAt(Math.max(m[0][0],Math.min(m[0][2],c.x)),c.y).id,w))
    }
  }
  let active=null, f=null, p=null, k=0
  function finish(c) {
    if(f.n) {
      c.mesh=new T.Mesh(f.geometry(),solid); c.mesh.castShadow=c.mesh.receiveShadow=true; c.mesh.customDepthMaterial=depth
      c.mesh.frustumCulled=false; c.mesh.matrixAutoUpdate=false; root.add(c.mesh)
      // Mouldings and glazing bars are left out of shadows and puddles.
      const g=c.mesh.geometry, u=g.userData, shade=()=>g.setDrawRange(0,u.shade), plain=()=>g.setDrawRange(0,u.plain), back=()=>g.setDrawRange(0,u.now??u.far)
      c.mesh.onBeforeShadow=shade; c.mesh.onAfterShadow=back; c.mesh.onBeforeRender=(r,s,cam)=>{ if(cam.userData.mirror) plain() }; c.mesh.onAfterRender=back
      const b=c.mesh.geometry; b.computeBoundingBox(); c.top=b.boundingBox.max.y
    }
    if(p.i.length) { c.glass=new T.Mesh(p.geometry(),glass); c.glass.frustumCulled=false; c.glass.matrixAutoUpdate=false; root.add(c.glass) }
    c.state=2
  }
  function drop(c) { for(const m of ['mesh','glass']) if(c[m]) { root.remove(c[m]); c[m].geometry.dispose(); c[m]=null } c.state=0 }
  // Work until the budget is spent. Returns true when nothing near is missing.
  function build(x,y,ms,r=reach) {
    const end=performance.now()+ms
    for(;;) {
      if(!active) {
        let best=r+S*.7; for(const c of cells.values()) if(!c.state&&c.jobs.length) { const d=Math.hypot(c.x-x,c.y-y); if(d<best) { best=d; active=c } }
        if(!active) return true
        active.state=1; f=new Forge(); p=new Panes(); k=0
      }
      while(k<active.jobs.length) { active.jobs[k++](f,p); f.stack.length=0; f.m=[1,0,0,0,0,1,0,0,0,0,1,0]; f.still(); f.fine(false); if(performance.now()>end&&k<active.jobs.length) return false }
      finish(active); active=null
      if(performance.now()>end) return false
    }
  }
  const stats={blocks:0,tris:0}
  // Show what the lens can see, plus what may throw a shadow into the frame.
  function cull(x,y,camera,fx,fy,half,shadow=820) {
    stats.blocks=stats.tris=0
    const cx=camera.position.x,cy=camera.position.z, c=Math.cos(half),s=Math.sin(half)
    for(const b of cells.values()) {
      if(b.state!==2) continue
      const d=Math.hypot(b.x-x,b.y-y)
      if(d>KEEP) { drop(b); continue }
      const dx=b.x-cx,dy=b.y-cy, z=dx*fx+dy*fy, u=Math.abs(-dx*fy+dy*fx)
      const seen=z>-S*.75 && u*c-z*s<S*.78 && d<reach+S
      const near=d<shadow, on=seen||near
      if(b.mesh) { b.mesh.visible=on; b.mesh.castShadow=near; const g=b.mesh.geometry, u=g.userData, n=d<900?u.near:d<1400?u.far:d<2100?u.plain:u.large; u.now=n; g.setDrawRange(0,n); if(on) { stats.blocks++; stats.tris+=n/3 } }
      if(b.glass) b.glass.visible=seen
    }
  }
  return {root,build,cull,stats,cells,materials:{solid,glass,depth}}
}
