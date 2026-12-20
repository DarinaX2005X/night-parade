// Bellwater in three dimensions. createWorld owns the renderer, the light, the
// camera and everything that is not a person. It reads the game state and the
// events of the frame and never changes either.
import * as T from '../three.mjs'
import {uniforms as U,RINGS,bendPoint,bendVertex} from './bend.mjs'
import {districts as keys,ringTint,ringStyles} from './palette.mjs'
import {districts,districtAt} from '../districts.mjs'
import {shared as S,stateData,stateMap,LAMP0,VENUE0,groundMaterial,waterMaterial,skyMaterial} from './surfaces.mjs'
import {houses as allHouses,lamps as allLamps,landmarkPlots} from './layout.mjs'
import {bakePlan,LightField,LIGHT} from './field.mjs'
import {createCity} from './city.mjs'
import {createPost} from './post.mjs'
import {createSkyline} from './skyline.mjs'
import {createLens} from './lens.mjs'
import {paintSigns} from './signs.mjs'
import {createMotes,MOTE} from './motes.mjs'
import {movers} from './landmarks.mjs'
import {Forge} from './forge.mjs'
import {inside} from '../map.mjs'

const lin=c=>new T.Color(c), tau=Math.PI*2
const tiers=[ // pixel scale, samples, shadow map, mirror scale, bloom levels, reach
  {scale:1,samples:4,shadow:2048,mirror:.42,bloom:5,reach:2500},
  {scale:.85,samples:4,shadow:1536,mirror:.34,bloom:5,reach:2300},
  {scale:.72,samples:2,shadow:1024,mirror:.28,bloom:4,reach:2000},
  {scale:.6,samples:0,shadow:1024,mirror:0,bloom:3,reach:1700}
]

export function createWorld(canvas,{houses=allHouses,lamps=allLamps,quality='auto'}={}) {
  const renderer=new T.WebGLRenderer({canvas,antialias:false,alpha:false,stencil:false,powerPreference:'high-performance'})
  renderer.shadowMap.enabled=true; renderer.shadowMap.type=T.PCFSoftShadowMap; renderer.info.autoReset=false
  renderer.setPixelRatio(1)
  const scene=new T.Scene(), lens=createLens(), camera=lens.camera, post=createPost(renderer)
  const city=createCity(), skyline=createSkyline(), field=new LightField()
  S.uSigns.value=paintSigns()
  bakePlan(renderer)

  // --- light
  const moon=new T.DirectionalLight('#b3b6ff',3.7); moon.castShadow=true; moon.shadow.bias=-.0006; moon.shadow.normalBias=1.6; moon.shadow.radius=2.2
  Object.assign(moon.shadow.camera,{left:-560,right:560,top:560,bottom:-560,near:50,far:2400}); moon.shadow.intensity=1
  const fill=new T.HemisphereLight('#4a5cc4','#43246a',.95)
  scene.add(moon,moon.target,fill)

  // --- ground, water and sky travel with the parade
  const patch=(size,step)=>new T.PlaneGeometry(size,size,size/step,size/step).rotateX(-Math.PI/2)
  const ground=new T.Mesh(patch(5760,72),groundMaterial()); ground.receiveShadow=true; ground.frustumCulled=false
  const water=new T.Mesh(patch(7200,90),waterMaterial()); water.position.y=-30; water.frustumCulled=false; water.renderOrder=2
  const sky=new T.Mesh(new T.SphereGeometry(1,24,16),skyMaterial()); sky.frustumCulled=false; sky.renderOrder=9
  const motes=createMotes(); scene.add(ground,water,sky,skyline,city.root,motes.mesh)
  const turning=movers.map(m=>{ const i=districts.findIndex(d=>d.id===m.id), f=new Forge(); m.build(f,VENUE0+i); const o=new T.Mesh(f.geometry(),city.materials.solid); o.customDepthMaterial=city.materials.depth
    o.position.set(landmarkPlots[i].x+m.x,m.y,landmarkPlots[i].y+m.z); o.castShadow=o.receiveShadow=true; o.frustumCulled=false; scene.add(o); return {o,m,i} })
  // where feet meet the stone, whatever the lamps are doing
  const feet=new T.InstancedMesh(new T.CircleGeometry(1,20).rotateX(-Math.PI/2),new T.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,uniforms:U,
    vertexShader:'varying vec2 p; '+bendVertex+'void main(){ p=position.xz; vec4 w=instanceMatrix*vec4(position,1.); gl_Position=projectionMatrix*viewMatrix*vec4(npBend(w.xyz),1.); }',
    fragmentShader:'varying vec2 p; void main(){ float d=dot(p,p); gl_FragColor=vec4(.01,.008,.04,.72*pow(max(0.,1.-d),1.5)); }'}),140)
  feet.frustumCulled=false; feet.renderOrder=1; scene.add(feet)

  // --- quality
  const auto=quality==='auto'; let tier=typeof quality==='number'?quality:{high:0,medium:1,low:2,minimum:3}[quality]??0
  let W=1280,H=800,ratio=1,mirror=null,q=tiers[tier]
  function apply() {
    q=tiers[tier]
    const s=Math.min(ratio,1.5)*q.scale, cap=Math.sqrt(1.9e6/(W*H*s*s)), k=s*Math.min(1,cap)
    const w=Math.round(W*k),h=Math.round(H*k)
    renderer.setSize(w,h,false); S.uScreen.value.set(w,h); post.resize(w,h,q.samples,q.bloom)
    if(moon.shadow.mapSize.x!==q.shadow) { moon.shadow.mapSize.set(q.shadow,q.shadow); moon.shadow.map?.dispose(); moon.shadow.map=null }
    mirror?.dispose(); mirror=null
    if(q.mirror) { mirror=new T.WebGLRenderTarget(Math.round(w*q.mirror),Math.round(h*q.mirror),{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter}); S.uMirror.value=mirror.texture }
    S.uMirrorOn.value=mirror?1:0
    lens.resize(W/H)
  }

  // --- state of every house and lamp, eased
  const wake=new Float32Array(houses.length), woken=new Float32Array(houses.length).fill(-1), flash=new Float32Array(houses.length)
  const glow=new Float32Array(lamps.length)
  const rings=Array.from({length:RINGS},()=>({on:false}))
  let first=true, venue=new Float32Array(7), near=[], nearLamps=[], scan=new T.Vector3(1e9,0,0), moonAz=-.28, here='moon', cast=null, hushed=0
  const sorted=list=>list.map(v=>[lin(v.sky[0]),lin(v.sky[1]),lin(v.sky[2]),lin(v.haze),lin(v.glow),lin(v.water)])
  const skies=Object.fromEntries(districts.map((d,i)=>[d.id,sorted([keys[d.id]])[0]])), lampLight=Object.fromEntries(districts.map(d=>[d.id,lin(keys[d.id].lamp)]))
  const sky6=[S.uSky0,S.uSky1,S.uSky2,U.uHaze,U.uGlow,S.uWater]

  function ring(e,style,time) {
    const r=rings.find(v=>!v.on)??rings.reduce((a,b)=>a.t>b.t?a:b), look=ringStyles[style]??{}
    const c=lin(look.tint&&e.quality!=='off'?look.tint:ringTint[e.kind]??ringTint[e.quality]??ringTint.good)
    const k=(e.quality==='off'?.5:e.quality==='perfect'?2.1:1.5)*(1+.18*(e.tier??0))
    Object.assign(r,{on:true,t:0,x:e.x,y:e.y,R:e.radius??360,T:.62+(e.radius??360)/1000,c:c.multiplyScalar(k),mark:look.mark??0,w:44+(e.tier??0)*16})
    // paper and dust jump as the front passes under them
    const n=e.quality==='off'?12:46+(e.tier??0)*14, when=d=>r.T*(1-Math.pow(1-Math.min(.98,d/r.R),1/2.1)), tint='#'+c.getHexString()
    for(let i=0;i<n;i++) { const a=Math.random()*tau,d=(.12+.8*Math.sqrt(Math.random()))*r.R,x=e.x+Math.cos(a)*d,y=e.y+Math.sin(a)*d; if(!inside(x,y)) continue
      const k=i%4, out=70+Math.random()*80, at=time+when(d)
      if(k<2) motes.add(MOTE.dust,x,y,4,Math.cos(a)*out,Math.sin(a)*out,30,.9+Math.random()*.6,12+Math.random()*12,'#b9a8e8',at)
      else if(k===2) motes.add(MOTE.paper,x,y,3,Math.cos(a)*out*.9,Math.sin(a)*out*.9,120+Math.random()*110,2.2+Math.random()*1.4,3.4+Math.random()*2,['#fff3d6','#f6c9c4','#ffd88a','#bfe6da'][i%4],at)
      else motes.add(MOTE.spark,x,y,4,Math.cos(a)*out,Math.sin(a)*out,130+Math.random()*90,.5+Math.random()*.4,2.6,tint,at) }
  }
  function advance(state,dt) {
    rings.forEach((r,i)=>{
      const v=U.uRing.value[i],c=U.uRingTint.value[i]
      if(r.on) { r.t+=dt; if(r.t>=r.T) r.on=false }
      if(!r.on) { v.z=-1e4; return }
      const k=r.t/r.T; r.r=r.R*(1-Math.pow(1-k,2.1)); const f=Math.min(1,k*9)*Math.pow(1-k,.8)
      v.set(r.x,r.y,r.r,r.w*(.7+.6*k)); c.set(r.c.r*f,r.c.g*f,r.c.b*f,r.mark)
    })
    const a=state.awake,l=state.lit, ease=1-Math.exp(-dt*4)
    for(let i=0;i<wake.length;i++) {
      const g=a?.[i]??0
      if(first) { wake[i]=g; woken[i]=g>.45?60:-1 }
      wake[i]+=(g-wake[i])*ease
      if(g>.45&&woken[i]<0) woken[i]=0; else if(g<.3&&wake[i]<.3) woken[i]=-1
      if(woken[i]>=0&&woken[i]<60) woken[i]+=dt
      flash[i]=Math.max(0,flash[i]-dt*2.6)
    }
    for(const r of rings) if(r.on) for(const h of near) { const d=Math.hypot(h.x-r.x,h.y-r.y); if(d<r.r&&d>r.r-90) flash[h.id]=Math.max(flash[h.id],.9-.5*r.t/r.T) }
    for(let i=0;i<wake.length;i++) { const k=i*4; stateData[k]=wake[i]; stateData[k+1]=woken[i]; stateData[k+2]=flash[i] }
    for(let i=0;i<glow.length;i++) { glow[i]=first?(l?.[i]??0):glow[i]+((l?.[i]??0)-glow[i])*ease; const k=(LAMP0+i)*4; stateData[k]=glow[i]; stateData[k+1]=glow[i]>.4?60:-1 }
    districts.forEach((d,i)=>{ // a stage comes up with its own neighbourhood, or at once for a set
      const want=state.set&&(state.set.venue===d.id||state.set.venue===d.venue)?1:Math.min(1,(state.stages?.[d.id]??(state.district?.id===d.id?state.district.awake:0)??0)*1.6)
      venue[i]=first?want:venue[i]+(want-venue[i])*Math.min(1,dt*1.4); const k=(VENUE0+i)*4; stateData[k]=venue[i]; stateData[k+1]=venue[i]>.05?60:-1 })
    stateMap.needsUpdate=true; first=false
  }
  const bar=new T.Color()
  function lights(state,beat) {
    const L=lens.focus, f=lens.yaw, cx=L.x+Math.sin(f)*650, cy=L.z-Math.cos(f)*650, pulse=1+.10*S.uPulse.value
    if(Math.hypot(L.x-scan.x,L.z-scan.z)>240) { scan.copy(L); near=houses.filter(h=>Math.hypot(h.x-L.x,h.y-L.z)<2300); nearLamps=lamps.filter(h=>Math.hypot(h.x-L.x,h.y-L.z)<2300) }
    field.begin(cx,cy)
    for(const h of near) {
      const w=wake[h.id]; if(w<.02&&flash[h.id]<.02) continue
      const t=woken[h.id], on=t<0?w*.2:w*Math.min(1,Math.max(0,t-.12)*1.7)*(1+.6*Math.exp(-t*2.4)), nx=Math.sin(h.side),ny=Math.cos(h.side), c=lampLight[h.district], k=on*pulse
      field.add(LIGHT.awake,h.x+nx*46,h.y+ny*46,h.w*.5+150,h.w*.5+150,0,0,0,0,w)
      field.add(LIGHT.pool,h.x+nx*30,h.y+ny*30,h.w*.5+18,70,h.side,c.r*.85*k,c.g*.42*k,c.b*.16*k,0)
      const big=h.kind==='home'||h.kind==='tall'?.95:1.35
      field.add(LIGHT.windows,h.x+nx*88,h.y+ny*88,h.w*.47,88,h.side,2.5*big*k,1.02*big*k,.22*big*k)
    }
    for(const l of nearLamps) { const g=glow[l.id]; if(g<.02) continue; const c=lampLight[l.district], nx=Math.sin(l.side),ny=Math.cos(l.side); field.add(LIGHT.pool,l.x+nx*16,l.y+ny*16,185,185,0,c.r*1.9*g*pulse,c.g*1.05*g*pulse,c.b*.5*g*pulse,g*.8) }
    landmarkPlots.forEach((p,i)=>{ const v=venue[i]; if(v<.02) return; bar.set(keys[p.id].accent)
      field.add(LIGHT.pool,p.x,p.y+110,520,330,0,bar.r*.8*v*pulse,bar.g*.8*v*pulse,bar.b*.8*v*pulse,v); field.add(LIGHT.pool,p.x,p.y-60,330,170,0,.8*v,.55*v,.34*v,v) })
    for(const c of state.clerks??[]) { const b=c.beam; if(!b) continue; const a=Math.atan2(c.dx,c.dy), r=b.range??260, w=Math.tan(Math.min(1.2,(b.angle??.5)/2))*r; field.add(LIGHT.beam,c.x+Math.sin(a)*r/2,c.y+Math.cos(a)*r/2,w,r/2,a,1.5,1.9,1.25,.2) }
    // the band carries a little light of its own, so no face is ever lost
    field.add(LIGHT.pool,state.lead.x,state.lead.y,150,150,0,.34,.25,.2,.25+.4*Math.min(1,(state.groove??0)/100))
    field.draw(renderer)
  }
  const flip=new T.Matrix4().makeScale(1,-1,1), glassCam=new T.PerspectiveCamera(); glassCam.userData.mirror=true; glassCam.matrixAutoUpdate=false; glassCam.matrixWorldAutoUpdate=false
  function reflect() { // the same lens under the street, left and right exchanged
    glassCam.matrixWorld.multiplyMatrices(flip,camera.matrixWorld); glassCam.matrixWorldInverse.copy(camera.matrixWorldInverse).multiply(flip)
    glassCam.projectionMatrix.copy(camera.projectionMatrix); const e=glassCam.projectionMatrix.elements; e[0]*=-1; e[4]*=-1; e[8]*=-1; e[12]*=-1
    glassCam.projectionMatrixInverse.copy(glassCam.projectionMatrix).invert()
    U.uSign.value=-1; S.uMirrorOn.value=0; const cut=S.uCut.value.w; S.uCut.value.w=0
    ground.visible=water.visible=false; const keep=renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate=false
    renderer.setRenderTarget(mirror); renderer.clear(); renderer.render(scene,glassCam)
    renderer.shadowMap.autoUpdate=keep; ground.visible=water.visible=true; U.uSign.value=1; S.uMirrorOn.value=1; S.uCut.value.w=cut
  }

  const frames=[]; let settle=0, calm=0, tries=0, warmed=false
  const stats={fps:60,ms:16,tier,calls:0,triangles:0,blocks:0}
  function pace(dt) {
    if(dt<=0||dt>.2||document.hidden) return
    frames.push(dt); if(frames.length>90) frames.shift()
    const m=frames.reduce((a,b)=>a+b,0)/frames.length; stats.ms=m*1000; stats.fps=1/m; settle+=dt
    if(auto&&settle>3&&frames.length===90) { const slow=frames.filter(v=>v>.0215).length
      calm=slow>2?0:calm+dt
      // Softer at the first sign of strain. Sharper again after a long easy stretch, twice at most.
      const to=slow>12&&tier<tiers.length-1?tier+1:calm>20&&tier>0&&tries<2?tier-1:tier
      if(to!==tier) { if(to<tier) tries++; tier=to; stats.tier=tier; settle=calm=0; frames.length=0; apply() } }
  }
  const M=new T.Vector3(), F=new T.Matrix4()
  const world={
    scene,camera,renderer,stats,lens,city,field,motes,
    get yaw() { return lens.yaw }, set yaw(v) { lens.yaw=v },
    resize(w,h,dpr=1) { W=Math.max(1,w);H=Math.max(1,h);ratio=dpr; apply() },
    /** Camera heading, 0 = north, PI/2 = east. Forward is (sin h, -cos h). */
    get heading() { return lens.yaw },
    setView(view) { lens.setView(view) },
    orbit(dx) { lens.orbit(dx) },
    shot(name,time) { lens.shot(name,time) },
    setCast(c) { if(cast) scene.remove(cast.root); cast=c; if(c) scene.add(c.root) },
    project(x,y,z=0) { bendPoint(x,z,y,M).project(camera); return {x:(M.x*.5+.5)*W,y:(.5-M.y*.5)*H,visible:M.z<1&&Math.abs(M.x)<1.05&&Math.abs(M.y)<1.05} },
    /** Build the streets around a point before showing them. Resolves when ready. */
    async prepare(x,y,onProgress) { while(!city.build(x,y,12,q.reach)) { onProgress?.(); await new Promise(r=>setTimeout(r,0)) } },
    render(state,{dt=1/60,beat=0,t=0,reduced=false,events=[]}={}) {
      pace(dt); dt=Math.min(dt,.05)
      for(const e of events) { if(e.type==='ring') ring(e,state.profile?.equipped?.ring?.replace(/^.*[-:.]/,''),t); if(e.type==='power') ring({...e,quality:'perfect',tier:2,radius:e.radius??620},null,t) }
      U.uTime.value=t; U.uBeat.value=beat; S.uQuiet.value=reduced?1:0
      const b=beat-Math.floor(beat); S.uPulse.value=Math.exp(-b*5.5)
      advance(state,dt)
      lens.update(state,dt,t,reduced)
      const L=lens.focus, fx=Math.sin(lens.yaw), fy=-Math.cos(lens.yaw)
      U.uFocus.value.copy(L); U.uEye.value.copy(camera.position); S.uCut.value.set(L.x,56,L.z,lens.name==='follow'?1+lens.cut:1)
      // the sky of the district, crossed slowly
      const id=districtAt(L.x,L.z).id, k=warmed?1-Math.exp(-dt*.8):1; sky6.forEach((u,i)=>u.value.lerp(skies[id][i],k))
      // the moon keeps ahead of the walk, a little to the left, at its own pace
      let d=((lens.yaw-.26-moonAz+Math.PI)%tau+tau)%tau-Math.PI; moonAz+=warmed?Math.sign(d)*Math.min(Math.abs(d),Math.max(0,Math.abs(d)-.22)*.35*dt):d
      S.uMoonDisc.value.set(Math.sin(moonAz),.022,-Math.cos(moonAz)).normalize()
      const a=moonAz-.62; U.uMoon.value.set(Math.sin(a)*.78,.62,-Math.cos(a)*.78).normalize()
      const u=1120/q.shadow, ax=Math.round((L.x+fx*210)/(u*16))*u*16, ay=Math.round((L.z+fy*210)/(u*16))*u*16
      moon.target.position.set(ax,0,ay); moon.position.copy(U.uMoon.value).multiplyScalar(1200).add(moon.target.position); moon.target.updateMatrixWorld()
      ground.position.set(Math.round((L.x+fx*900)/72)*72,0,Math.round((L.z+fy*900)/72)*72); water.position.x=Math.round((L.x+fx*900)/90)*90; water.position.z=Math.round((L.z+fy*900)/90)*90
      city.build(L.x+fx*300,L.z+fy*300,warmed?2.6:14,q.reach)
      const dir=M.set(0,0,-1).applyQuaternion(camera.quaternion), n=Math.hypot(dir.x,dir.z)||1, half=Math.atan(Math.tan(camera.fov*Math.PI/360)*camera.aspect)+.04
      city.cull(L.x,L.z,camera,dir.x/n,dir.z/n,half)
      skyline.userData.city.value=state.awakeShare??0
      renderer.info.reset()
      lights(state,beat)
      motes.flush(); for(const {o,m,i} of turning) { o.visible=Math.hypot(o.position.x-L.x,o.position.z-L.z)<2300; if(!reduced) m.turn(o,dt,venue[i]) }
      let nf=0; const foot=(o,r)=>{ if(nf<140&&o) { F.makeScale(r,1,r*.86); F.setPosition(o.x+4,.6,o.y+3); feet.setMatrixAt(nf++,F) } }
      foot(state.lead,19); for(const k of ['band','clerks','crowd']) for(const o of state[k]??[]) foot(o,16); if(state.registrar) foot(state.registrar,18)
      for(const s of state.scenes??[]) for(const o of s.cast??[]) foot(o,16)
      feet.count=nf; feet.instanceMatrix.needsUpdate=true
      cast?.update(state,{dt,beat,t,reduced,camera})
      if(mirror) reflect()
      renderer.setRenderTarget(post.target); renderer.clear(); renderer.render(scene,camera)
      post.final.time.value=t; post.finish()
      stats.calls=renderer.info.render.calls; stats.triangles=renderer.info.render.triangles; stats.blocks=city.stats.blocks; warmed=true
    },
    dispose() { renderer.dispose() }
  }
  apply()
  return world
}
export {allHouses as houses,allLamps as lamps}
