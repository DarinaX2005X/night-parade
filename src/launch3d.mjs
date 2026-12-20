// The packet boat between Copper Bridge and Lantern Quay. Model units are
// the same as the surrounding walk. Only the wake stays on the water plane.
import * as T from './three.mjs'

const {sin,cos,PI}=Math, tau=PI*2
const ink=0x101b36, dark=0x162b46, night=0x243965, petrol=0x095765, jade=0x119389,
  mint=0x72e5bd, gold=0xffbf45, ivory=0xffedb2, red=0xf7472d, rust=0xa4372a
const V=T.Vector3, Y=new V(0,1,0)
function pivot(parent,x=0,y=0,z=0){
  const g=new T.Group()
  g.position.set(x,y,z)
  parent.add(g)
  return g
}

// Pack a rigid assembly into indexed buffers by finish. Using the same
// normals as the unbatched primitives keeps the rounded highlights intact.
function assembly(parent,finishes){
  const bins=new Map(), color=new T.Color(), v=new V()
  const identity=new T.Quaternion()
  function add(g,tint,x,y,z,rot=identity,finish='paint'){
    let b=bins.get(finish)
    if(!b){b={xyz:[],normal:[],color:[],tri:[]};bins.set(finish,b)}
    color.setHex(tint)
    const {position,normal}=g.attributes,base=b.xyz.length/3
    for(let i=0;i<position.count;i++){
      v.fromBufferAttribute(position,i).applyQuaternion(rot)
      b.xyz.push(x+v.x,y+v.y,z+v.z)
      v.fromBufferAttribute(normal,i).applyQuaternion(rot)
      b.normal.push(v.x,v.y,v.z)
      b.color.push(color.r,color.g,color.b)
    }
    if(g.index)for(const i of g.index.array)b.tri.push(base+i)
    else for(let i=0;i<position.count;i++)b.tri.push(base+i)
  }
  function seal(){
    for(const [name,b] of bins){
      const g=new T.BufferGeometry()
      for(const attr of ['position','normal','color']){
        g.setAttribute(attr,new T.Float32BufferAttribute(attr==='position'?b.xyz:b[attr],3))
      }
      g.setIndex(b.tri)
      const mesh=new T.Mesh(g,finishes[name])
      mesh.name='Packet · '+name
      parent.add(mesh)
    }
    bins.clear()
  }
  function box(col,x,y,z,a,b,c,finish){
    add(new T.BoxGeometry(a,b,c),col,x,y,z,identity,finish)
  }
  function oval(col,x,y,z,a,b,c,finish){
    const large=Math.max(a,b,c)>3
    add(new T.SphereGeometry(1,large?12:8,large?8:5).scale(a,b,c),col,x,y,z,identity,finish)
  }
  function pipe(col,a,b,r,finish,segments=8){
    const u=new V(...a),v=new V(...b),d=v.clone().sub(u)
    const m=u.lerp(v,.5)
    const g=new T.CylinderGeometry(r,r,d.length(),segments)
    add(g,col,m.x,m.y,m.z,new T.Quaternion().setFromUnitVectors(Y,d.normalize()),finish)
  }
  function rope(col,r,pts,n=16,finish){
    const curve=new T.CatmullRomCurve3(pts.map(p=>new V(...p)))
    add(new T.TubeGeometry(curve,n,r,5),col,0,0,0,identity,finish)
  }
  function hoop(col,x,y,z,r,width,finish){
    add(new T.TorusGeometry(r,width,6,24),col,x,y,z,identity,finish)
  }
  function glint(x,s){
    const g=new T.PlaneGeometry(7,19)
    g.applyMatrix4(new T.Matrix4().makeShear(0,0,.45,0,0,0))
    if(s<0)g.rotateY(PI)
    add(g,0xfff3cc,x,45,31.56*s,identity,'lit')
  }
  // A horizontal superellipse loft. Sheer rises at the bow and stern.
  function loft(col,layers,power=1,sheer=0,finish){
    const pos=[],idx=[],n=layers[0][1]<10?16:48
    const curve=x=>Math.sign(x)*Math.pow(Math.abs(x),power)
    for(const [j,[h,a,b]] of layers.entries()){
      for(let i=0;i<n;i++){
        const angle=tau*i/n,x=sin(angle),z=cos(angle)
        pos.push(a*curve(x),h+sheer*x**8,b*curve(z))
        if(j===0)continue
        const t=n*(j-1)+i,u=n*(j-1)+(i+1)%n
        idx.push(t,u,t+n,u,u+n,t+n)
      }
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    g.setIndex(idx)
    g.computeVertexNormals()
    add(g,col,0,0,0,identity,finish)
  }
  return {seal,box,oval,pipe,rope,hoop,loft,glint}
}

function vessel(b){
  // Hull plank bands, curved gunwale and a teak planked foredeck.
  b.loft(ink,[[-2.4,89,26],[.5,97,30],[6.2,105,34]],.83,3)
  b.loft(rust,[[3.7,100,32],[8,108,35],[18,115,39]],.83,3)
  b.loft(red,[[6.5,106,34.8],[13.8,114,38.7]],.83,3)
  b.loft(ink,[[13.2,114.2,39],[17,116,40],[22,118,40.6],[23,116,39]],.83,3)
  b.loft(gold,[[17.7,116.8,40.6],[18.4,117.5,41.2],[20.2,118.1,41.2],[20.8,117.8,40.5]],.83,3,'brass')
  b.loft(0x9c5435,[[22.4,117.7,40.1],[23,105,36],[23,52,17],[23,.01,.01]],.83,3)
  for(const s of [-1,1]){
    for(let i=0;i<4;i++){
      b.box(0x653642,0,23.15,s*(30+2.2*i),125,.3,.39)
    }
    // Bow rails are bent around the stem, leaving both gangways open.
    for(const t of [-1,1]){
      const rail=[[s*44,39,36*t],[s*68,39,31*t],[s*91,40,23*t],[s*106,42,12*t],[s*112,43,0]]
      b.rope(ivory,.87,rail)
      b.rope(ink,.53,rail.map(([x,y,z])=>[x,y-7,z]))
      for(const [x,y,z] of rail.slice(0,-1))b.pipe(dark,[x,21,z],[x,y,z],1)
    }
    b.pipe(ink,[s*111,23,0],[s*111,44,0],1.4)
    b.oval(gold,s*111,44,0,2.1,2,2.1,'brass')
    // Tires, hemp ties and the hull's brass dividing line.
    for(const x of [-74,74]){
      b.rope(ink,.76,[[x-8,38,s*30],[x,27,s*36],[x+8,38,s*30]],8)
      b.hoop(ink,x,18,s*35,10.7,3.6)
      b.hoop(gold,x,18,s*38.4,10.5,.83,'brass')
    }
    for(let i=-2;i<=2;i++)b.oval(ivory,i*15,10.8,s*(38-.25*i*i),.75,.75,.63)
  }
  b.loft(petrol,[[22,61,28],[29,62,29],[68,60,29]],.27)
  b.loft(night,[[22,61,28.6],[24,63,30.3],[32,63,30.3],[33,62,29]],.27)
  b.loft(ivory,[[26,63.1,30.4],[27.5,63.1,30.4]],.27)
  // Four living windows. Each light is separate so it can answer the beat.
  for(const s of [-1,1]){
    b.box(ink,0,48.6,s*29,108,32,2.5)
    b.box(gold,0,32.5,s*30,110,1.8,2.4,'brass')
    for(const i of [-1.5,-.5,.5,1.5]){
      const x=i*26
      b.glint(x,s)
      b.box(0xffa832,x,59,s*30.8,22,6,.65,'lit')
      b.box(dark,x,55.7,s*31.2,23,1.35,.7)
    }
    for(const i of [-1,1]){
      b.box(ink,s*60.8,48,11*i,2,32,21)
      b.box(0xffd46a,s*62,48,11*i,1,27,17,'lit')
      b.box(dark,s*62.7,55,11*i,.85,1.15,18)
    }
    b.box(ivory,s*62.6,29,0,1,1.8,38)
  }
  b.loft(ink,[[64,64,32],[65,68,35],[68,69,36]],.31)
  b.loft(gold,[[66.9,70,36.6],[70.4,70,36.6]],.31,0,'brass')
  b.loft(jade,[[69.5,70,36.6],[71.9,69,36],[79,55,25],[80,44,18],[80,.01,.01]],.31)
  for(let i=-2;i<=2;i++)b.rope(petrol,.59,[[i*22,70,-36],[i*18,77,-26],[i*18,80.3,-14],
    [i*18,80.3,14],[i*18,77,26],[i*22,70,36]],12)
  // Raked funnel with rolled collar and an enamel stripe.
  const stack=h=>[-25-.14*(h-80),h,0]
  b.pipe(ink,stack(77),stack(111),10.6,'paint',24)
  b.pipe(red,stack(91),stack(104),10.92,'paint',24)
  b.pipe(0xffc254,stack(89),stack(92),11,'brass',24)
  b.pipe(dark,stack(109),stack(114),12,'paint',24)
  b.pipe(0x0b1221,stack(113),stack(114.4),9,'paint',24)
  b.pipe(ink,[24,78,0],[24,133,0],1.18)
  b.pipe(gold,[24,98,-11],[24,98,11],1,'brass')
  b.oval(0xfff8cc,24,134,0,2,2,2,'lit')
  for(const s of [-1,1]){
    b.rope(ink,.44,[[24,115,0],[28,96,10*s],[40,76,25*s]],7)
    b.pipe(ink,[57,75,14*s],[57,87,14*s],1.1)
    b.oval(s<0?0xff513d:mint,57,87,14*s,2.8,2.9,2.8,'lit')
  }
  b.pipe(gold,[-1,78,0],[-1,87,0],2,'brass')
  b.pipe(gold,[-4,87,0],[8,87,0],2.65,'brass')
  b.pipe(ink,[7.6,87,0],[8.5,87,0],2.3)
}

// Two deckhands. The forward lookout signals the quay on the fourth beat.
function handOnDeck(parent,finishes,sign){
  const base=pivot(parent,sign*84,24,sign>0?0:9)
  base.rotation.y=sign*1.12
  const b=assembly(base,finishes)
  const coat=sign>0?red:jade, complexion=sign>0?0xab5739:0xe19c69
  for(const s of [-1,1]){
    b.pipe(night,[s*2.2,18,0],[s*3.3,2,sign*s*2],2.4)
    b.oval(ink,s*3.3,1.5,sign*s*2+1,2.5,1.8,3.7)
    b.pipe(ivory,[s*3.3,3,sign*s*2],[s*3.3,4.1,sign*s*2],2.55)
  }
  b.loft(coat,[[15,5.6,4.1],[17,6.2,4.4],[26,6.4,4.1],[29,5.3,3.7],[30,2.6,2.1]],.85)
  b.loft(gold,[[16,6.24,4.58],[17.6,6.24,4.58]],.85)
  b.pipe(complexion,[0,29,0],[0,33,0],2.7)
  b.oval(ink,0,35,-.8,5.4,5.9,5.2)
  b.oval(complexion,0,34,1.2,4.7,5.1,4.5)
  b.oval(complexion,0,33.4,5.35,1.18,.86,1.16)
  for(const s of [-1,1])b.oval(ink,s*1.97,34.4,5.4,.46,.65,.34)
  b.oval(ivory,0,38.35,-.35,6.22,3.05,5.98)
  b.pipe(ink,[0,36,0],[0,37.36,0],5.59)
  b.oval(dark,0,36.3,4,5.5,.7,4.4)
  b.oval(gold,0,38,5.57,1.23,1.23,.35,'brass')
  b.pipe(coat,[-5,27,0],[-7,19,2],2.24)
  b.pipe(coat,[-7,19,2],[-4,19,6],2.17)
  b.oval(complexion,-3,19,6,2.1,2.1,1.8)
  b.seal()
  const arm=pivot(base,5.2,27,0),wave=assembly(arm,finishes)
  wave.oval(coat,0,0,0,2.5,2.6,2.5)
  wave.pipe(coat,[0,0,0],[4,-7,2],2.3)
  wave.oval(coat,4,-7,2,2.3,2.3,2.3)
  wave.seal()
  const wrist=pivot(arm,4,-7,2),hand=assembly(wrist,finishes)
  hand.pipe(coat,[0,0,0],[3,-6,2],2)
  hand.pipe(ivory,[3,-6,2],[3.4,-7,2.4],2.12)
  hand.oval(complexion,3.9,-8.7,2.9,1.92,2.88,1.65)
  hand.oval(complexion,5.35,-7.8,2.8,.81,1.64,1.04)
  hand.seal()
  return {arm,wrist}
}

function pennant(parent,material,x,y,length,height,tint){
  const g=new T.BufferGeometry(),indices=[],n=13
  const position=new T.BufferAttribute(new Float32Array(6*(n+1)),3).setUsage(T.DynamicDrawUsage)
  for(let i=0;i<n;i++){
    const j=i*2
    indices.push(j,j+1,j+2,j+2,j+1,j+3)
  }
  g.setAttribute('position',position);g.setIndex(indices)
  const mesh=new T.Mesh(g,material)
  mesh.material.color.setHex(tint)
  mesh.position.set(x,y,0)
  mesh.frustumCulled=false
  parent.add(mesh)
  return t=>{
    for(let i=0;i<=n;i++){
      const u=i/n,f=u*7-t*4.1
      const z=sin(f)*4.9*u+.39*u*length
      const high=u*2.1*cos(f*.78)
      position.setXYZ(i*2,-u*length,high-u*height*.46,z)
      position.setXYZ(i*2+1,-u*length,high-height+u*height*.49,z)
    }
    position.needsUpdate=true
    g.computeVertexNormals()
  }
}

// Thin broken wave crests and the four broken reflections of the windows.
// One buffer is reused on each frame. No texture or full-screen bloom.
function ripples(parent){
  const g=new T.BufferGeometry(),verts=[],rgb=[],idx=[],rows=[],color=new T.Color()
  function patch(x,y,z,a,b,c,tint,n,phase){
    const start=verts.length/3
    color.setHex(tint)
    for(let i=0;i<=n;i++){
      const j=start+i*2
      if(i<n)idx.push(j,j+1,j+2,j+2,j+1,j+3)
      for(let k=0;k<2;k++){
        verts.push(0,0,0)
        rgb.push(color.r,color.g,color.b)
      }
    }
    rows.push({x,y,z,a,b,c,start,n,phase})
  }
  for(const s of [-1,1]){
    for(let i=0;i<3;i++)patch(88-i*52,.15,s*(27+13*i),-94,22*s,2.15-i*.44,
      i===0?ivory:mint,9,i)
    for(let j=0;j<16;j++)patch(-129+(j%5)*9,.5,s*(32+(j*11%53)),12+j%11,s*(j%6),2,mint,4,j)
    for(let j=0;j<18;j++)patch(-52+11*(j%9),.22,s*(44+(j*7%29)),9,0,2.15,
      j%3===0?gold:ivory,3,j*2.1)
  }
  const pts=new T.Float32BufferAttribute(verts,3).setUsage(T.DynamicDrawUsage)
  g.setAttribute('position',pts)
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  g.setIndex(idx)
  const mat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,opacity:.65,depthWrite:false})
  mat.forceSinglePass=true
  const mesh=new T.Mesh(g,mat)
  mesh.frustumCulled=false
  parent.add(mesh)
  return t=>{
    for(const {x,y,z,a,b,c,start,n,phase} of rows){
      const swell=sin(t*3.1+phase),dx=5*swell
      for(let i=0;i<=n;i++){
        const u=i/n,k=start+i*2
        const px=x+dx+u*a, pz=z+u*b+sin(t*2.6+phase+u*5)
        const span=c*sin(u*PI)*(.74+.34*swell)
        pts.setXYZ(k,px,y,pz-span);pts.setXYZ(k+1,px,y,pz+span)
      }
    }
    pts.needsUpdate=true
  }
}

export function makeLaunch(scene){
  const root=pivot(scene,59,-22,685)
  root.name='Bellwater night ferry'
  const boat=pivot(root)
  const finishes={
    paint:new T.MeshStandardMaterial({vertexColors:true,roughness:.7}),
    brass:new T.MeshStandardMaterial({vertexColors:true,roughness:.56,metalness:.24}),
    lit:new T.MeshBasicMaterial({vertexColors:true})
  }
  const hull=assembly(boat,finishes)
  vessel(hull)
  hull.seal()
  const captain=handOnDeck(boat,finishes,1)
  const aft=handOnDeck(boat,finishes,-1)
  const flagMaterial=()=>new T.MeshStandardMaterial({roughness:.8,side:T.DoubleSide})
  const flag=pennant(boat,flagMaterial(),24,131,36,17,red)
  const streamer=pennant(boat,flagMaterial(),24,114,15,7,gold)
  const wake=ripples(root)
  const pane=new T.PlaneGeometry(22,20)
  const lamps=new T.InstancedMesh(pane,new T.MeshBasicMaterial(),8)
  const frame=new T.Matrix4(),lit=new T.Color()
  for(let j=0;j<4;j++){
    for(const s of [-1,1]){
      frame.makeRotationY(s>0?0:PI)
      frame.setPosition((j-1.5)*26,45,s*31.3)
      lamps.setMatrixAt(2*j+(s>0?1:0),frame)
    }
  }
  boat.add(lamps)
  const low=new T.Color(0xff9729),high=new T.Color(0xffe4a0)
  function update(lens,env={}){
    const t=env.reduced?0:env.t||0
    const beat=env.reduced?0:env.beat||0
    root.position.x=59+15*sin(t*.32)
    if(lens){
      const p=lens.project(root.position.x,685,39)
      root.visible=p.d+157>lens.near && p.d-157<lens.far &&
        Math.abs(p.x-lens.w*.5)<lens.w*.5+184*p.k*(1+lens.w/(lens.focal*2))
      if(!root.visible)return
    }
    boat.position.y=1.2+.91*sin(t*1.72)
    boat.rotation.set(.027*sin(t*1.96),.022*sin(t*.82),.012*cos(t*1.52))
    const wave=env.reduced?0:Math.pow(.5+.5*cos(beat*PI*.5),2)
    captain.arm.rotation.z=.12+.93*wave
    captain.wrist.rotation.z=.31+wave*(1.42+.36*sin(beat*tau))
    aft.arm.rotation.z=.06+.13*sin(beat*PI*.5)
    aft.wrist.rotation.z=.42
    for(let i=0;i<4;i++){
      const pulse=.5+.5*cos((beat-i)*PI*.5)
      lit.lerpColors(low,high,.16+.84*pulse**3)
      lamps.setColorAt(i*2,lit);lamps.setColorAt(i*2+1,lit)
    }
    lamps.instanceColor.needsUpdate=true
    flag(t);streamer(t+.26);wake(t)
  }
  update(null)
  return {root,update}
}
