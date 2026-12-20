import * as T from './three.mjs'

// Kai's instrument. Local Y runs from the bottom seam up to the scroll.
const V = T.Vector3
const up = new V(0,1,0)
const sphere = new T.SphereGeometry(1,20,14)
const pin = new T.CylinderGeometry(1,1,1,12)
const colors = new Map()
const ink = 0x24192a, ebony = 0x271b29, rib = 0x993220, gold = 0xffb637
const maple = 0xffcf75, pearl = 0xffefbc, skin = 0xc07548
const teal = 0x119787, shade = 0x075868, braid = 0x56e4bc
function material(color) {
  if (!colors.has(color)) colors.set(color, new T.MeshStandardMaterial({
    color, roughness:color===gold ? .55 : .66, metalness:color===gold ? .31 : 0
  }))
  return colors.get(color)
}
function mesh(parent, geo, color, x=0, y=0, z=0) {
  const m = new T.Mesh(geo, typeof color==='number' ? material(color) : color)
  m.position.set(x,y,z)
  parent.add(m)
  return m
}
function group(parent,x=0,y=0,z=0) {
  const g=new T.Group()
  g.position.set(x,y,z)
  parent.add(g)
  return g
}
function oval(parent,c,x,y,z,w,h,d) {
  const m=mesh(parent,sphere,c,x,y,z)
  m.scale.set(w,h,d)
  return m
}
function rod(parent,c,r,a,b) {
  const m=mesh(parent,pin,c)
  const v=new V(...b).sub(new V(...a))
  m.position.set(...a).addScaledVector(v,.5)
  m.scale.set(r,v.length(),r)
  m.quaternion.setFromUnitVectors(up,v.normalize())
  return m
}
function cord(parent,c,r,points,closed=false) {
  const path=new T.CatmullRomCurve3(points.map(p=>new V(...p)),closed)
  mesh(parent,new T.TubeGeometry(path,Math.max(14,points.length*2),r,7,closed),c)
}
function carve(parent,c,outline,z,depth,bevel=.13) {
  const shape = new T.Shape(outline.map(([x,y])=>new T.Vector2(x,y)))
  const geo = new T.ExtrudeGeometry(shape,{depth,bevelThickness:bevel,bevelSize:bevel,bevelSegments:3})
  return mesh(parent,geo,c,0,0,z)
}

// Smooth outline with distinct corner blocks and a deep waist for bow clearance.
const right = new T.Path()
right.moveTo(0,0)
right.bezierCurveTo(10,0,13,5.7,13,10.3)
right.bezierCurveTo(13,15.9,9.7,17.8,10.3,19.2)
right.bezierCurveTo(6.1,20.5,5.8,27.2,9.45,28.2)
right.bezierCurveTo(9.18,29.2,10.66,30.48,10.18,32.76)
right.bezierCurveTo(9.12,38.1,3.8,36.7,2.14,40.1)
right.lineTo(0,40.1)
const half=right.getPoints(14).map(v=>[v.x,v.y])
const outline=[...half,...half.slice(1,-1).reverse().map(([x,y])=>[-x,y])]
function arch(x,y) {
  return 4.46 + (1-x*x/190)*Math.sin(Math.PI*y/40.1)*1.41
}
function soundbox(parent) {
  const shell=carve(parent,rib,outline,-3.74,7.48,.21)
  shell.scale.x=.966
  carve(parent,0xb34624,outline,-4.27,.53,.18)
  carve(parent,maple,outline,3.81,.52,.17)
  // Carved spruce top. Separate strip across each profile station keeps the
  // arch continuous through both waist corners without triangulation scars.
  const xyz=[], rgb=[], idx=[]
  const cols=24, warm=new T.Color(0xffa43d), edge=new T.Color(0xaf361c)
  const amber=new T.Color(0xf76621)
  half.forEach(([width,y],j)=>{
    for (let i=0;i<=cols;i++) {
      const u=i*2/cols-1, x=width*u, k=j*(cols+1)+i
      xyz.push(x,y,arch(x,y))
      const v=Math.max(Math.abs(u),Math.abs(y/20-1))
      const grain=.088*Math.sin(x*4+.4*Math.sin(y*.42))
      const c=amber.clone().lerp(warm, .69+.25*Math.cos(.36*x)+grain)
      c.lerp(edge, Math.min(1,v**3*.83+.06))
      rgb.push(c.r,c.g,c.b)
      if(i<cols && j>0) idx.push(k-cols-1,k-cols,k,k,k-cols,k+1)
    }
  })
  const top = new T.BufferGeometry()
  top.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  top.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  top.setIndex(idx)
  top.computeVertexNormals()
  const varnish=new T.MeshStandardMaterial({vertexColors:true,roughness:.56})
  mesh(parent,top,varnish).userData.dynamic=true
  const lip=new T.BufferGeometry(), trim=[], triangles=[]
  outline.forEach(([x,y],i)=>{
    const k=i*2, n=(k+2)%(outline.length*2)
    trim.push(x,y,4.22,x,y,arch(x,y))
    triangles.push(k,n,k+1,k+1,n,n+1)
  })
  lip.setAttribute('position',new T.Float32BufferAttribute(trim,3))
  lip.setIndex(triangles)
  lip.computeVertexNormals()
  mesh(parent,lip,maple)
  // Bound edges, narrow inlaid purfling and twin f holes following the arch.
  for(const z of [-3.57,3.58]) cord(parent,0xff9c41,.118,outline.map(([x,y])=>[x*.985,y,z]),true)
  cord(parent,0x772228,.095,outline.map(([x,y])=>{
    x*=.937
    y=.6+y*.967
    return [x,y,arch(x,y)+.034]
  }),true)
  for (const side of [-1,1]) {
    const cut=[[5.2,21.75],[6.3,21.25],[6.09,19.55],[6.15,17.7],[7.16,15.2],[7.43,13.4],[6.49,12.79]]
    const path=cut.map(([x,y])=>[x*side,y,arch(x,y)-.036])
    cord(parent,ink,.408,path)
    for(const [x,y,z] of [path[0],path.at(-1)]) oval(parent,ink,x,y,z+.09,.83,.88,.26)
    const x=6.54*side
    oval(parent,ink,x,16.76,arch(x,16.76)+.03,1,.17,.14).rotation.z=side*.16
  }
}

function fittings(bass) {
  // Pegbox and volute. The neck inclines gently back from the bridge.
  const neck=group(bass,0,0,0)
  neck.rotation.x=-.045
  carve(neck,0xc95622,[[-2.2,36],[2.2,36],[1.59,61],[-1.59,61]],3.42,3.75,.36)
  carve(neck,0xb2461c,[[-1.83,56],[1.83,56],[2.25,64],[-2.25,64]],3.35,4.1,.33)
  carve(neck,ebony,[[-2.55,24],[2.55,24],[1.38,57],[-1.38,57]],7.34,1.17,.16)
  carve(neck,maple,[[-1.51,56.52],[1.51,56.52],[1.51,57],[-1.51,57]],8.34,.52,.11)
  carve(neck,ink,[[-1.04,57.3],[1.04,57.3],[1.35,63],[-1.35,63]],7.74,.13,.08)
  for(let i=0;i<4;i++) {
    const side=i%2?-1:1, y=57.55+i*1.62
    rod(neck,gold,.32,[0,y,6.46],[side*3.69,y,6.46])
    rod(neck,maple,.082,[side*(i<2?1.09:.36),56.94,8.87],[side*.83,y,7.93])
    oval(neck,pearl,side*3.84,y,6.46,.98,1.23,.64).rotation.z=side*.27
    oval(neck,gold,side*1.88,y,7.74,.49,.53,.32)
  }
  oval(neck,0xe77526,0,64.38,5.6,2.68,2.46,3.12)
  for(const s of [-1,1]) {
    oval(neck,gold,2.12*s,64.38,5.75,.87,1.95,2.28)
    oval(neck,rib,2.89*s,64.38,5.75,.38,1.2,1.33)
    oval(neck,maple,3.17*s,64.38,5.75,.285,.56,.62)
  }
  // Two bridge feet straddle a negative space. Strings pass over the crown.
  for(const s of [-1,1]) {
    oval(bass,maple,2.36*s,17,5.96,1.06,.63,.43)
    rod(bass,maple,.59,[2.36*s,17,5.72],[1.96*s,17,8.23])
  }
  carve(bass,pearl,[[-3.52,17.36],[3.52,17.36],[2.74,16.52],[1.1,16.69],[0,16.46],[-1.1,16.69],[-2.74,16.52]],8.17,.6,.15)
  const tail=group(bass,0,0,4.28)
  tail.rotation.x=.103
  carve(tail,ebony,[[-.78,.48],[.78,.48],[2.67,10.55],[2.42,11.19],[-2.42,11.19],[-2.67,10.55]],0,1.28,.23)
  carve(tail,gold,[[0,3.9],[.78,5.48],[0,7.32],[-.78,5.48]],1.5,.12,.06)
  cord(bass,ebony,.38,[[0,-.62,0],[0,-.5,3.87],[0,.09,4.72],[0,1.08,4.76]])
  const crown=new V(.695,17,8.99), nut=new V(.364,56.97,6.42)
  const contact=new V(), direction=new V()
  const strings=[mesh(bass,pin,pearl),mesh(bass,pin,pearl)]
  for (const wire of strings) wire.userData.dynamic=true
  for(let i=0;i<4;i++) {
    const off=i-1.5, x=off*1.13
    oval(tail,gold,x,10.33,1.54,.29,.33,.25)
    rod(bass,pearl,.103,[x,10.11,6.97],[off*1.39,17,8.99])
    if(i!==2) rod(bass,pearl,.103,[off*1.39,17,8.99],[off*.728,56.97,6.42])
  }
  // Endpin and ferrule.
  rod(bass,ebony,1.05,[0,.68,0],[0,-1.51,0])
  rod(bass,gold,.51,[0,-1.33,0],[0,-5.49,0])
  oval(bass,ebony,0,-5.45,0,.92,.54,.92)
  function stretch(wire, anchor) {
    direction.subVectors(contact,anchor)
    wire.position.copy(anchor).addScaledVector(direction,.5)
    wire.scale.set(.103,direction.length(),.103)
    wire.quaternion.setFromUnitVectors(up,direction.normalize())
  }
  return function vibrate(age) {
    contact.lerpVectors(crown,nut,.23)
    // The finger pulls the string towards the palm, then slips free.
    const release=age-.031
    contact.x-=release<0 ? age*13 : .403*Math.cos(48*release)*Math.exp(-11*release)
    stretch(strings[0],crown)
    stretch(strings[1],nut)
  }
}

function sleeve(arm,fore) {
  const profile=fore ? [[.05,-.125],[1.65,-.103],[2.92,-.05],[3.14,.09],[3.07,.25],[2.86,.65],[2.61,.84],[2.56,.98],[1.9,1.01],[.05,1.01]]
    : [[.05,-.16],[1.88,-.14],[3.1,-.062],[3.52,.045],[3.61,.16],[3.42,.38],[3.14,.69],[3.08,.92],[2.96,1],[2.36,1.06],[.05,1.09]]
  mesh(arm,new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),20),teal)
  if(fore) {
    oval(arm,teal,0,.01,0,3.09,.19,3.09)
    for (const [color,y,r,len] of [[shade,.898,2.71,.178],[braid,.819,2.77,.041],[gold,.958,2.75,.035],[pearl,1,2.13,.078]]) {
      mesh(arm,pin,color,0,y,0).scale.set(r,len,r)
    }
  }
}

// Hands live in the instrument's space. Solve both sleeves to their wrists
// after every shift, so the stopping fingers stay on the neck as it rocks.
function arm(root,bass,stopping) {
  const side=stopping?1:-1
  const upper=group(root), lower=group(root)
  sleeve(upper,false)
  sleeve(lower,true)
  const shoulder=new V(side*8,44,0), elbow=new V(), wrist=new V(), dir=new V()
  const hand=group(bass)
  if(stopping) {
    oval(hand,skin,2.19,.04,-1.14,2.16,3.14,2.28).rotation.z=.24
    oval(hand,skin,.19,-.88,-2.54,2.5,1.05,.94).rotation.z=.38
    for(let i=0;i<4;i++){
      const x=.82+Math.abs(1-i)*.27, y=1.87-i*1.22
      oval(hand,skin,x,y,.56,2.26-.12*Math.abs(i-1),.76,.79).rotation.z=.08*i-.1
    }
  } else {
    oval(hand,skin,0,0,0,2.87,2.35,1.66).rotation.z=-.15
    oval(hand,skin,.12,1.7,-.83,1.91,1.09,1.01).rotation.z=.26
    for(let i=0;i<3;i++) {
      oval(hand,skin,1.61-i*.55,-.41-i*.76,.36,1.74-i*.17,.75,.93).rotation.z=-.33+i*.19
    }
    cord(hand,skin,.695,[[1.15,.87,.2],[2.95,.91,.3],[4.28,.51,-.16],[4.93,.06,-1.22]])
    oval(hand,skin,4.93,.06,-1.22,.7,.72,.72)
  }
  function reach(g,a,b) {
    g.position.copy(a)
    dir.subVectors(b,a)
    g.scale.y=dir.length()
    g.quaternion.setFromUnitVectors(up,dir.normalize())
  }
  return function pose(y,pull) {
    if(stopping) {
      hand.position.set(0,y,8.99-(y-17)*.0643)
      // Bring the elbow around the back edge of the upper bout.
      elbow.set(10,39+(y-45)*.15,-7).applyMatrix4(bass.matrix)
      wrist.set(2.75,-1.57,-1.38)
    } else {
      hand.position.set(-4.48-pull,26.15-.58*pull,10.23+.49*pull)
      elbow.set(-10.8-pull,32.25-.59*pull,13.35)
      wrist.set(-1.45,.02,-.11)
    }
    wrist.add(hand.position).applyMatrix4(bass.matrix)
    reach(upper,shoulder,elbow)
    reach(lower,elbow,wrist)
  }
}

// Swung attacks of Kai's eight-bar street part, in sixteenths.
const attacks=[[0,5,6,10,14],[0,6,9,10,14],[0,5,6,10,12,15],[0,6,8,12,14],
  [0,6,9,10,14],[0,4,6,10,12,15],[0,6,8,12,14],[0,5,6,8,10,12]]
function noteAge(beat) {
  const bar=((beat%32)+32)%32
  const u=bar%4*4
  let age=u
  for (const note of attacks[Math.floor(bar/4)]) {
    const at=note+(note%2?.18:0)
    if(at>u) break
    age=u-at
  }
  return age
}

export function makeBass() {
  const root=new T.Group(), bass=group(root)
  soundbox(bass)
  const vibrate=fittings(bass)
  const stop=arm(root,bass,true), pick=arm(root,bass,false)
  function animate(p) {
    const beat=p.beat || 0
    const phrase=Math.sin(beat*Math.PI*.5)
    const age=p.playing ? noteAge(beat) : 1
    const pulse=age>=.98 ? 0 : Math.sin(Math.PI*Math.sqrt(age/.98))**2
    vibrate(p.reduced ? 1 : age)
    const sway=p.reduced ? 0 : Math.sin(beat*Math.PI)*.015+(p.cheer?.076:0)
    const stride=p.reduced ? 0 : (p.walk||0)*Math.sin((p.stride||0)*Math.PI*2)
    bass.position.set(7.25,6.12+(p.walk||0)*2.9-(p.bob||0),12.5+stride*.55)
    bass.rotation.set(-.098,-.124,-.137-sway+.017*stride,'YXZ')
    bass.updateMatrix()
    const fretting=p.playing ? phrase*(p.reduced?1.21:3) : 0
    stop(48+fretting,0)
    pick(0,pulse*(p.reduced?.72:1.91))
  }
  animate({})
  return {root,animate}
}
