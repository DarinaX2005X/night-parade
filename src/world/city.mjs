// Streams the city in square blocks around the parade. A block is two buffers,
// solids and panes, so a street costs two draws. Blocks are modelled in
// workers well before they come into view and unpacked one a frame.
import * as T from '../three.mjs'
import {cityMaterial,cityDepth,glassMaterial} from './surfaces.mjs'
import {S,listBlocks,modelBlock} from './blocks.mjs'

const KEEP=3300, HANDS=2
const shapes={position:[3],normal:[4,true],tint:[4,true],aux:[4,true],fx:[4],pane:[4],who:[4]}
export function createCity({reach=2500}={}) {
  const root=new T.Group(), solid=cityMaterial(), depth=cityDepth(), glass=glassMaterial()
  const cells=listBlocks(), drawn=[], arrived=[]
  for(const c of cells.values()) Object.assign(c,{state:0,mesh:null,glass:null})
  let hands=[], asked=0
  try {
    hands=Array.from({length:HANDS},()=>{ const w=new Worker(new URL('./blocks.worker.mjs',import.meta.url),{type:'module'}); w.free=true
      w.onmessage=({data})=>{ w.free=true; asked--; arrived.push(data) }
      w.onerror=e=>{ console.warn('Blocks are modelled on the page',e.message); for(const h of hands) h.terminate(); hands=[]; asked=0; for(const c of cells.values()) if(c.state===1) c.state=0 }
      return w })
  } catch { hands=[] }

  function geometry(part,c) {
    const g=new T.BufferGeometry()
    for(const [k,a] of Object.entries(part.at)) k==='index'?g.setIndex(new T.BufferAttribute(a,1)):g.setAttribute(k,new T.BufferAttribute(a,shapes[k][0],!!shapes[k][1]))
    g.boundingSphere=new T.Sphere(new T.Vector3(c.x,100,c.y),900)
    return g
  }
  function install({k,made}) {
    const c=cells.get(k)
    if(made.solid) {
      const g=geometry(made.solid,c), u=g.userData=made.solid.ends, m=c.mesh=new T.Mesh(g,solid)
      m.castShadow=m.receiveShadow=true; m.customDepthMaterial=depth; m.frustumCulled=false; m.matrixAutoUpdate=false; root.add(m)
      // Mouldings and glazing bars are left out of shadows. A puddle is a blur of
      // big shapes and only holds the houses around it.
      const shade=()=>g.setDrawRange(0,u.plain), glint=()=>g.setDrawRange(0,c.away<1150?u.large:0), whole=()=>g.setDrawRange(0,u.now??u.far)
      m.onBeforeShadow=shade; m.onAfterShadow=whole; m.onBeforeRender=(r,s,cam)=>{ if(cam.userData.mirror) glint() }; m.onAfterRender=whole
    }
    if(made.glass) { const m=c.glass=new T.Mesh(geometry(made.glass,c),glass), n=made.glass.at.index.length; m.onBeforeRender=(r,s,cam)=>{ if(cam.userData.mirror&&c.away>=1150) m.geometry.setDrawRange(0,0) }; m.onAfterRender=()=>m.geometry.setDrawRange(0,n); m.frustumCulled=false; m.matrixAutoUpdate=false; root.add(m) }
    c.state=2
  }
  function drop(c) { for(const m of ['mesh','glass']) if(c[m]) { root.remove(c[m]); c[m].geometry.dispose(); c[m]=null } c.state=0 }
  function nearest(x,y,r) { let best=r+S*.7, found=null; for(const c of cells.values()) if(!c.state&&c.jobs.length) { const d=Math.hypot(c.x-x,c.y-y); if(d<best) { best=d; found=c } } return found }
  // Send for what is missing and put up at most `most` finished blocks.
  // Returns true when nothing near is missing.
  function build(x,y,most=1,r=reach) {
    for(let i=0;i<most&&arrived.length;i++) install(arrived.shift())
    if(hands.length) { for(const w of hands) if(w.free) { const c=nearest(x,y,r); if(!c) break; c.state=1; w.free=false; asked++; w.postMessage(c.k) } return !asked&&!arrived.length&&!nearest(x,y,r) }
    const c=nearest(x,y,r); if(!c) return true
    install({k:c.k,made:modelBlock(c)}); return false
  }
  const stats={blocks:0,tris:0}
  // Show what the lens can see, plus what may throw a shadow into the frame.
  function cull(x,y,camera,fx,fy,half,shadow=760) {
    stats.blocks=stats.tris=0; drawn.length=0
    const cx=camera.position.x,cy=camera.position.z, c=Math.cos(half),s=Math.sin(half)
    for(const b of cells.values()) {
      if(b.state!==2) continue
      const d=Math.hypot(b.x-x,b.y-y)
      if(d>KEEP) { drop(b); continue }
      const dx=b.x-cx,dy=b.y-cy, z=dx*fx+dy*fy, u=Math.abs(-dx*fy+dy*fx)
      const seen=z>-S*.75 && u*c-z*s<S*.78 && d<reach+S
      const near=d<shadow, on=seen||near
      b.z=z; b.away=d
      if(b.mesh) { b.mesh.visible=on; b.mesh.castShadow=near; const g=b.mesh.geometry, e=g.userData, n=d<560?e.near:d<1000?e.far:d<1650?e.plain:e.large; e.now=n; g.setDrawRange(0,n); if(on) { stats.blocks++; stats.tris+=n/3 } }
      if(b.glass) b.glass.visible=seen
      if(on) drawn.push(b)
    }
    // Nearest first, so a wall in front saves painting the street behind it.
    drawn.sort((a,b)=>a.z-b.z)
    drawn.forEach((b,i)=>{ if(b.mesh) b.mesh.renderOrder=.1+i*.001; if(b.glass) b.glass.renderOrder=.3+i*.001 })
  }
  return {root,build,cull,stats,cells,materials:{solid,glass,depth}}
}
