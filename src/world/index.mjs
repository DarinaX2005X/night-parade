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
// How many pixels the street is drawn with, whatever the density of the screen.
// `most` is what the buffers are made for, `from` is where a night starts and
// `least` is as soft as it may get. `busy` is the time in ms the graphics chip
// may spend on one picture, so that there is room for everything else.
export const qualities={
  auto:{most:1.5e6,from:1.15e6,least:.62e6,busy:10.5,reach:2200},
  smooth:{most:.95e6,from:.8e6,least:.5e6,busy:8,reach:1900},
  sharp:{most:2.6e6,from:2.1e6,least:1.1e6,busy:14.5,reach:2500}
}
const look={samples:2,shadow:1536,mirror:.4,bloom:4,format:'half',turns:2,shade:9}
const KEY='parade.quality', saved=()=>{ try { const q=localStorage.getItem(KEY); return qualities[q]?q:'auto' } catch { return 'auto' } }
// Nine looks at the shadow map instead of sixteen, weighed so the edge stays smooth.
const soft=T.ShaderChunk.shadowmap_pars_fragment, from=soft.indexOf('#elif defined( SHADOWMAP_TYPE_PCF_SOFT )'), to=soft.indexOf('#elif defined( SHADOWMAP_TYPE_VSM )')
T.ShaderChunk.shadowmap_pars_fragment=soft.slice(0,from)+`#elif defined( SHADOWMAP_TYPE_PCF_SOFT )
      vec2 npT=shadowCoord.xy*shadowMapSize-.5, npI=floor(npT), npF=npT-npI; ivec2 npB=ivec2(npI), npMax=ivec2(shadowMapSize)-1; float npZ=shadowCoord.z;
      #define NP_S(x,y) step(npZ,unpackRGBAToDepth(texelFetch(shadowMap,clamp(npB+ivec2(x,y),ivec2(0),npMax),0)))
      vec3 npX=vec3(1.-npF.x,1.,npF.x), npY=vec3(1.-npF.y,1.,npF.y);
      shadow=dot(npY,vec3(dot(npX,vec3(NP_S(0,0),NP_S(1,0),NP_S(2,0))),dot(npX,vec3(NP_S(0,1),NP_S(1,1),NP_S(2,1))),dot(npX,vec3(NP_S(0,2),NP_S(1,2),NP_S(2,2)))))*.25;
    `+soft.slice(to)

export function createWorld(canvas,{houses=allHouses,lamps=allLamps,quality=saved()}={}) {
  const renderer=new T.WebGLRenderer({canvas,antialias:false,alpha:false,stencil:false,powerPreference:'high-performance'})
  renderer.shadowMap.enabled=true; renderer.shadowMap.type=T.PCFSoftShadowMap; renderer.info.autoReset=false
  renderer.setPixelRatio(1); renderer.shadowMap.autoUpdate=false
  renderer.debug.checkShaderErrors=location.search.includes('shaders') // reading the logs stops the page for a third of a second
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
  const ground=new T.Mesh(patch(5760,72),groundMaterial()); ground.receiveShadow=true; ground.frustumCulled=false; ground.renderOrder=.6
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
  let W=1280,H=800,ratio=1,mirror=null,q=qualities[quality]??qualities.auto, full=1, share=1, vw=0, vh=0
  // Make the buffers for this window. Only a new window size or a choice in the settings gets here.
  function apply() {
    const dense=W*H*Math.min(ratio,3)**2, most=Math.min(q.most,dense), k=Math.sqrt(most/(W*H)), w=Math.round(W*k/8)*8, h=Math.round(H*k/8)*8
    full=w*h; renderer.setSize(w,h,false); post.resize(w,h,look.samples,look.bloom,look.format)
    if(moon.shadow.mapSize.x!==look.shadow) { moon.shadow.mapSize.set(look.shadow,look.shadow); moon.shadow.map?.dispose(); moon.shadow.map=null }
    mirror?.dispose(); const a=Math.sqrt(.17e6*look.mirror/.4*W/H)
    mirror=new T.WebGLRenderTarget(Math.round(a),Math.round(a*H/W),{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter}); S.uMirror.value=mirror.texture; S.uMirrorOn.value=1
    share=Math.min(1,Math.sqrt(q.from/full)); fit(); lens.resize(W/H); turn=0
  }
  // How much of the buffers to draw in. This is free, so it can follow the chip.
  function fit() { const c=renderer.domElement; vw=Math.min(c.width,Math.round(c.width*share/2)*2); vh=Math.min(c.height,Math.round(c.height*share/2)*2); post.use(vw,vh); S.uScreen.value.set(vw,vh); post.final.crisp.value=.35+.5*(1-share) }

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
    ground.visible=water.visible=false
    renderer.setRenderTarget(mirror); renderer.clear(); renderer.render(scene,glassCam)
    ground.visible=water.visible=true; U.uSign.value=1; S.uMirrorOn.value=1; S.uCut.value.w=cut
  }

  // --- pace. The chip's own clock says how long a picture took, which the gap
  // between frames cannot: that only shows when it is already too late.
  const stats={fps:60,ms:16,gpu:0,share:1,quality,width:0,height:0,calls:0,triangles:0,blocks:0}
  const gl=renderer.getContext(), clock=gl.getExtension('EXT_disjoint_timer_query_webgl2'), asked=[], took=[], gaps=[]
  let turn=0, warmed=false, hold=0, easy=0
  function begin() { if(!clock||asked.length>5) return null; const k=gl.createQuery(); gl.beginQuery(clock.TIME_ELAPSED_EXT,k); return k }
  function end(k) { if(k) { gl.endQuery(clock.TIME_ELAPSED_EXT); asked.push(k) } }
  function collect() {
    if(!clock) return
    const bad=gl.getParameter(clock.GPU_DISJOINT_EXT)
    while(asked.length&&gl.getQueryParameter(asked[0],gl.QUERY_RESULT_AVAILABLE)) { const k=asked.shift(); if(!bad) { took.push(gl.getQueryParameter(k,gl.QUERY_RESULT)/1e6); if(took.length>30) took.shift() } gl.deleteQuery(k) }
  }
  function pace(dt) {
    collect()
    if(dt<=0||dt>.2) return
    gaps.push(dt); if(gaps.length>60) gaps.shift()
    stats.ms=gaps.reduce((a,b)=>a+b,0)/gaps.length*1000; stats.fps=1000/stats.ms; hold-=dt
    const list=took.slice().sort((a,b)=>a-b), busy=stats.gpu=list.length?list[Math.floor(list.length*.8)]:0
    if(hold>0) return
    const late=gaps.length>30?gaps.filter(v=>v>.021).length/gaps.length:0, low=Math.sqrt(q.least/full)
    let want=share
    // A chip with time to spare lowers its own clock, so a long picture alone
    // proves nothing. Pictures that arrive late because of it do.
    const timed=clock&&list.length>11
    if(late>.05&&(!timed||busy>q.busy*.8)) want=share*(timed?Math.max(.86,Math.min(.96,Math.sqrt(q.busy*.9/busy))):.92)
    else if(timed&&late<.02&&busy<q.busy*.74) { if((easy+=1)>240) want=share*1.05 } else easy=0
    want=Math.max(low,Math.min(1,want))
    if(Math.abs(want-share)>.012) { share=stats.share=want; fit(); took.length=0; hold=.7; easy=0; gaps.length=0 }
  }
  const M=new T.Vector3(), F=new T.Matrix4()
  const world={
    scene,camera,renderer,stats,lens,city,field,motes,look,apply,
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
    async prepare(x,y) { while(!city.build(x,y,2,q.reach)) await new Promise(r=>setTimeout(r,8)) },
    /** Auto, smooth or sharp. Remembered in this browser. */
    get quality() { return stats.quality },
    setQuality(name) { if(!qualities[name]||name===stats.quality) return; stats.quality=name; q=qualities[name]; try { localStorage.setItem(KEY,name) } catch {} apply() },
    /** Compile every program before the first picture, on the driver's own threads. */
    async warm(groups=[]) {
      const g=new T.BufferGeometry(); g.setAttribute('position',new T.BufferAttribute(new Float32Array(9),3)); g.setAttribute('normal',new T.BufferAttribute(new Float32Array(9),3))
      const {solid,glass,depth}=city.materials, jobs=[], aim=(to,scene,cam,lit)=>{ renderer.setRenderTarget(to); jobs.push(renderer.compileAsync(scene,cam,lit)); renderer.setRenderTarget(null) }
      depth.side=T.BackSide // the side the shadow pass asks for
      const all=new T.Group(); all.add(new T.Mesh(g,solid),new T.Mesh(g,glass),new T.Mesh(g,depth))
      for(const group of groups) group.traverse(o=>{ if(o.isInstancedMesh&&o.customDepthMaterial) { const m=new T.InstancedMesh(o.geometry,o.customDepthMaterial,1); m.material.side=T.BackSide; all.add(m) } })
      aim(post.target,scene,camera); aim(post.target,all,camera,scene); for(const group of groups) aim(post.target,group,camera,scene)
      const flat=new T.Scene(), cam=new T.Camera(); post.passes.slice(0,3).forEach(m=>flat.add(new T.Mesh(g,m))); aim(mirror,flat,cam); aim(mirror,field.scene,field.cam)
      const last=new T.Scene(); last.add(new T.Mesh(g,post.passes[3])); aim(null,last,cam)
      await Promise.all(jobs)
    },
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
      const u=1120/look.shadow, ax=Math.round((L.x+fx*210)/(u*16))*u*16, ay=Math.round((L.z+fy*210)/(u*16))*u*16
      moon.target.position.set(ax,0,ay); moon.position.copy(U.uMoon.value).multiplyScalar(1200).add(moon.target.position); moon.target.updateMatrixWorld()
      ground.position.set(Math.round((L.x+fx*900)/72)*72,0,Math.round((L.z+fy*900)/72)*72); water.position.x=Math.round((L.x+fx*900)/90)*90; water.position.z=Math.round((L.z+fy*900)/90)*90
      city.build(L.x+fx*300,L.z+fy*300,1,q.reach)
      const dir=M.set(0,0,-1).applyQuaternion(camera.quaternion), n=Math.hypot(dir.x,dir.z)||1, half=Math.atan(Math.tan(camera.fov*Math.PI/360)*camera.aspect)+.04
      city.cull(L.x,L.z,camera,dir.x/n,dir.z/n,half)
      skyline.userData.city.value=state.awakeShare??0
      renderer.info.reset()
      const query=begin(), n2=turn++%look.turns
      lights(state,beat)
      motes.flush(); for(const {o,m,i} of turning) { o.visible=Math.hypot(o.position.x-L.x,o.position.z-L.z)<2300; if(!reduced) m.turn(o,dt,venue[i]) }
      let nf=0; const foot=(o,r)=>{ if(nf<140&&o) { F.makeScale(r,1,r*.86); F.setPosition(o.x+4,.6,o.y+3); feet.setMatrixAt(nf++,F) } }
      foot(state.lead,19); for(const k of ['band','clerks','crowd']) for(const o of state[k]??[]) foot(o,16); if(state.registrar) foot(state.registrar,18)
      for(const s of state.scenes??[]) for(const o of s.cast??[]) foot(o,16)
      feet.count=nf; feet.instanceMatrix.needsUpdate=true
      cast?.update(state,{dt,beat,t,reduced,camera})
      // Shadows and puddles take turns. Neither is missed at sixty frames a second.
      if(look.turns===1||n2===1||!warmed) reflect()
      if(look.turns===1||n2===0||!warmed) renderer.shadowMap.needsUpdate=true
      renderer.setRenderTarget(post.target); renderer.clear(); renderer.render(scene,camera)
      post.final.time.value=t; post.finish(); end(query)
      stats.calls=renderer.info.render.calls; stats.triangles=renderer.info.render.triangles; stats.blocks=city.stats.blocks; stats.width=vw; stats.height=vh; warmed=true
    },
    dispose() { renderer.dispose() }
  }
  apply()
  return world
}
export {allHouses as houses,allLamps as lamps}
