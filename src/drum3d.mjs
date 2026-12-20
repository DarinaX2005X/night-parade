import * as T from './three.mjs'

const V=T.Vector3, up=new V(0,1,0)
const {PI,sin,cos,sqrt}=Math
const tau=PI*2, skin=0xa65337, sleeve=0xfa3a2e, blue=0x142041
const brass=0xffb934, burnished=0xba6229, cream=0xfff1be
const colors=new Map()
const ball=new T.SphereGeometry(1,14,10)
function mesh(parent,g,color,x=0,y=0,z=0){
  if(!colors.has(color)){
    const metal=color===brass||color===burnished
    colors.set(color,new T.MeshStandardMaterial({
      color,metalness:metal?.29:0,roughness:metal?.56:.72
    }))
  }
  const m=new T.Mesh(g,colors.get(color))
  m.position.set(x,y,z)
  parent.add(m)
  return m
}
function group(parent,x=0,y=0,z=0){
  const part=new T.Group()
  part.position.set(x,y,z)
  parent.add(part)
  return part
}
function turned(parent,profile,color,n=40){
  const curve=profile.map(([x,y])=>new T.Vector2(x,y))
  return mesh(parent,new T.LatheGeometry(curve,n),color)
}
function ellipsoid(parent,color,x,y,z,a,b,c){
  const item=mesh(parent,ball,color,x,y,z)
  item.scale.set(a,b,c)
  return item
}
function cord(parent,color,points,r,segments){
  const line=new T.CatmullRomCurve3(points)
  return mesh(parent,new T.TubeGeometry(line,segments,r,6),color)
}
function barrel(angle,y,r){
  return new V(r*sin(angle),y,r*cos(angle))
}

// Raised ivory inlay, wrapped to the shell rather than printed on a plane.
function inlay(parent,outline,color){
  const plate=new T.ExtrudeGeometry(outline,{depth:.15,steps:1,bevelEnabled:false,curveSegments:16})
  const position=plate.attributes.position
  for(let i=0;i<position.count;i++){
    const a=position.getX(i)/12, r=12.03+position.getZ(i)
    position.setXYZ(i,r*sin(a),position.getY(i),r*cos(a))
  }
  plate.computeVertexNormals()
  mesh(parent,plate,color)
}
function decorate(shell,stage){
  const moon=new T.Shape()
  moon.moveTo(.8,3.81)
  moon.bezierCurveTo(-5.98,3.18,-5.98,-3.18,.8,-3.81)
  moon.bezierCurveTo(-3.20,-2.0,-3.20,2.0,.8,3.81)
  inlay(shell,moon,cream)
  for(let i=0;i<4;i++){
    const x=-.88+i*1.49,y=-1.18+.36*sin(.94*i)
    const window=new T.Shape()
    window.moveTo(x,y)
    window.lineTo(x+1,y)
    window.lineTo(x+1,y+2.02)
    window.quadraticCurveTo(x+.5,y+2.65,x,y+2.02)
    window.closePath()
    inlay(shell,window,cream)
  }
  // Skin ties stop short of the moon. The two sloping strands share a
  // lug at each rim and stay proud of the lacquer between the fasteners.
  for(const s of [-1,1]){
    const knots=[]
    for(let i=0;i<=8;i++){
      const a=s*(.51+i*(PI-.51)/8),h=i%2?4.72:-4.72
      if(i){
        const prev=knots[knots.length-1]
        const p=barrel(a,h,12.35)
        const straight=new T.LineCurve3(prev,p)
        mesh(shell,new T.TubeGeometry(straight,1,.175,5),stage?cream:brass)
      }
      const p=barrel(a,h,12.35)
      if(i%2)ellipsoid(shell,brass,p.x,p.y,p.z,.47,.7,.47)
      knots.push(p)
    }
  }
}
function makeShell(root,stage){
  const shell=group(root,0,30.5,19.5)
  shell.name='Moon drum'
  turned(shell,[[11.95,-5.65],[12,-4.95],[12,4.95],[11.95,5.65]],stage?0x8e203a:0x048572,56)
  // Rounded cast hoops, inner shadow rings and a tensioned calfskin head.
  for(const side of [-1,1]){
    const ring=group(shell)
    if(side<0)ring.rotation.x=PI
    turned(ring,[[11.85,4.49],[12.5,4.58],[12.58,6.03],[11.52,6.21],[11.03,5.9]],blue,52)
    turned(ring,[[12.35,4.79],[12.77,4.83],[12.87,5.15],[12.87,6.08],
      [12.69,6.33],[12.36,6.38],[11.97,6.28],[11.92,5.72]],brass,56)
    turned(ring,[[11.94,5.5],[11.35,5.73],[10.6,5.82],[0,5.82]],0xf6d697,52)
    if(side===1){
      turned(ring,[[10.65,5.84],[10.48,5.84]],0xbf9652,52)
      turned(ring,[[10.07,5.84],[9.99,5.84]],0xd6b370,52)
    }
  }
  decorate(shell,stage)
  const drops=[]
  if(stage)for(const i of [-1,0,1]){
    const p=barrel(i*.69,-6.05,12.15)
    const hanger=group(shell,p.x,p.y,p.z)
    hanger.rotation.y=i*.69
    ellipsoid(hanger,brass,0,0,0,.54,.54,.54)
    const drop=turned(hanger,[[0,-4.68],[1.16,-3.24],[1.26,-2.77],[1.12,-2.39],[.24,-.96],[.18,0]],brass,14)
    drop.scale.set(1.27,i===0?1.26:.95,.58)
    drops.push(hanger)
  }
  return {shell,drops}
}

function strap(root,s,stage) {
  // Lay flat across the shoulders and clear the jacket braid.
  const points=[
    [6,40,-4.8],[6,45,-4.3],[6.15,47.3,-2.8],[6.4,47.5,1.3],
    [6.6,46,4.7],[6.9,43.9,6.2],[7.6,39.7,8.8],[8.5,35.7,11.52]
  ].map(([x,y,z])=>new V(s*x,y,z))
  const line=new T.CatmullRomCurve3(points)
  const data=[],indices=[]
  for(let i=0;i<=18;i++){
    const p=line.getPoint(i/18)
    for(const d of [-1,1])data.push(p.x+d,p.y,p.z)
    const j=i*2
    if(i<18)indices.push(j,j+2,j+1,j+2,j+3,j+1)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(data,3));g.setIndex(indices)
  g.computeVertexNormals()
  const harness=mesh(root,g,stage?0x63162f:blue)
  harness.material=harness.material.clone()
  harness.material.side=T.DoubleSide
  for(const d of [-1,1]){
    cord(root,brass,points.map(p=>new V(p.x+d,p.y,p.z)),.16,18)
  }
  const buckle=group(root,s*7.84,38.34,9.96)
  buckle.rotation.x=-.53
  buckle.rotation.z=s*.17
  const keeper=mesh(buckle,new T.BoxGeometry(2.78,1.8,.69),brass)
  keeper.rotation.y=s*.15
  mesh(buckle,new T.BoxGeometry(1.78,.7,.72),blue)
}

// A single tailored tube per sleeve. One common elbow ring lets the fabric
// fold without a ball joint coming through the cuff during a downstroke.
function makeSleeve(root){
  const sections=[
    [-.24,.7],[-.19,2.45],[-.09,3.34],[0,3.59],[.15,3.54],[.37,3.21],
    [.61,2.88],[.7,2.7],[.78,2.91],[.87,2.69],[.96,2.87],
    [1,2.85],[1.09,2.74],[1.19,2.88],[1.24,2.66],[1.4,2.76],
    [1.63,2.43],[1.85,2.19],[1.95,2.05]
  ]
  const count=14, rings=sections.length
  const table=Array.from({length:count},(_,i)=>[cos(i*tau/count),sin(i*tau/count)])
  const g=new T.BufferGeometry(), indices=[]
  for(let j=0;j<rings-1;j++)for(let i=0;i<count;i++){
    const a=j*count+i, b=j*count+(i+1)%count
    indices.push(a,b,a+count,b,b+count,a+count)
  }
  g.setIndex(indices)
  const pts=new T.BufferAttribute(new Float32Array(count*rings*3),3).setUsage(T.DynamicDrawUsage)
  g.setAttribute('position',pts)
  g.boundingSphere=new T.Sphere(new V(0,40,8),28)
  const jacket=mesh(root,g,sleeve)
  jacket.userData.dynamic=true
  const centers=sections.map(()=>new V()), tangent=new V(), u=new V(), v=new V()
  const a=new V(), b=new V()
  return (shoulder,elbow,wrist)=>{
    a.lerpVectors(shoulder,elbow,.64)
    b.lerpVectors(elbow,wrist,.36)
    for(let j=0;j<rings;j++){
      const p=centers[j],t=sections[j][0]
      if(t<=.64)p.lerpVectors(shoulder,elbow,t)
      else if(t>=1.36)p.lerpVectors(elbow,wrist,t-1)
      else{
        const f=(t-.64)/.72
        p.copy(a).multiplyScalar((1-f)*(1-f)).addScaledVector(elbow,2*(1-f)*f).addScaledVector(b,f*f)
      }
    }
    for(let j=0;j<rings;j++){
      tangent.subVectors(centers[Math.min(j+1,rings-1)],centers[Math.max(0,j-1)]).normalize()
      u.set(1,0,0).addScaledVector(tangent,-tangent.x).normalize()
      v.crossVectors(tangent,u)
      const p=centers[j], r=sections[j][1]
      for(let k=0;k<count;k++){
        const x=table[k][0]*r,y=table[k][1]*r*.93
        pts.setXYZ(j*count+k,p.x+u.x*x+v.x*y,p.y+u.y*x+v.y*y,p.z+u.z*x+v.z*y)
      }
    }
    pts.needsUpdate=true
    g.computeVertexNormals()
  }
}

function makeArm(root,s,stage){
  const cloth=makeSleeve(root)
  const cuff=group(root)
  turned(cuff,[[2.49,-3.6],[2.64,-3.32],[2.54,-.17],[2.27,.1],[1.63,.12]],blue,22)
  turned(cuff,[[2.63,-3.49],[2.76,-3.34],[2.72,-2.78],[2.55,-2.72]],brass,22)
  turned(cuff,[[2.58,-1.16],[2.69,-1.02],[2.67,-.52],[2.46,-.38]],stage?cream:brass,22)
  const hand=group(root), palm=group(hand)
  const shaft=group(root)
  shaft.name=s<0?'Right stick':'Left stick'
  // Local Y follows the stick along the grip. The thumb closes over the
  // curled fingers and the heel of the hand turns with the forearm.
  ellipsoid(hand,skin,0,-.3,-.44,1.95,2.23,1.67)
  for(let i=0;i<4;i++){
    const finger=ellipsoid(palm,skin,.46*s,-1.32+i*.85,.71,1.37,.57,.73)
    finger.rotation.y=.34*s
    finger.rotation.z=-.12*s
  }
  const thumb=ellipsoid(palm,skin,-.95*s,.84,.86,.73,1.36,.7)
  thumb.rotation.z=-.6*s
  turned(shaft,[[0,-4.1],[.36,-4.06],[.45,-3.76],[.43,6.4],[.35,10.4],
    [.24,12.65],[.28,13],[0,13.13]],stage?0xffcf75:0xf3be79,12)
  turned(shaft,[[.4,-3.62],[.472,-3.59],[.46,-3.01],[.42,-2.96]],redBand,12)
  ellipsoid(shaft,cream,0,13.38,0,.68,.68,.68)
  const S=new V(s*8.28,44.03,.66), E=new V(), W=new V(), palmPoint=new V()
  const hit=new V(),aim=new V(),bend=new V(),dir=new V(),z=new V(),x=new V()
  const basis=new T.Matrix4()
  return (shell,rise,flair,carry)=>{
    hit.set(2.88*s,5.82+.68,1.35).applyQuaternion(shell.quaternion).add(shell.position)
    const lift=2.55+rise*3.28+flair*6.6
    // At impact the ball of the stick is tangent to the tilted drumhead.
    const angle=.365+.048*s+.02*carry
    const pitch=Math.asin(2.55/13.38)-.84*rise-.55*flair
    aim.set(-s*cos(angle)*cos(pitch),-sin(pitch),sin(angle)*cos(pitch))
    const reach=sqrt(13.38*13.38-2.55*2.55)
    palmPoint.copy(hit)
    palmPoint.x+=s*(reach*cos(angle)-1.17*rise+3.6*flair)
    palmPoint.z-=reach*sin(angle)+rise*1.24+flair*3.4
    palmPoint.y+=lift
    shaft.position.copy(palmPoint)
    shaft.quaternion.setFromUnitVectors(up,aim)
    // Two equal links. Project the outward bend direction onto the plane
    // normal to the shoulder-to-wrist vector to keep both lengths constant.
    W.copy(palmPoint)
    W.y-=1.39;W.z-=1.68
    dir.subVectors(W,S)
    const span=dir.length()
    dir.normalize()
    bend.set(.59*s,-1,-.2).addScaledVector(dir,-dir.dot(bend)).normalize()
    E.lerpVectors(S,W,.5).addScaledVector(bend,sqrt(Math.max(0,11.15**2-span*span*.25)))
    cloth(S,E,W)
    dir.subVectors(W,E).normalize()
    cuff.position.copy(W)
    cuff.quaternion.setFromUnitVectors(up,dir)
    hand.position.copy(palmPoint)
    x.crossVectors(aim,dir).normalize()
    z.crossVectors(x,aim).normalize()
    basis.makeBasis(x,aim,z)
    hand.quaternion.setFromRotationMatrix(basis)
    palm.rotation.y=s*(.1+rise*.19)
  }
}
const redBand=0xad3a31

function stroke(beat,s){
  // A quick release followed by a longer suspended upstroke. A little
  // sixteenth-note swing shortens the trip back to the next downbeat.
  const phase=((beat+(s>0?.43:0))%1+1)%1
  const v=phase<.22 ? phase/.22 : phase<.52 ? 1 : (1-phase)/.48
  return sin(v*PI*.5)*(1-.14*sin(phase*PI))
}

export function makeDrum(stage=false){
  const root=new T.Group()
  root.name=stage?'Copper Eclipse':'Ferry Shift'
  const {shell,drops}=makeShell(root,stage)
  strap(root,-1,stage);strap(root,1,stage)
  const right=makeArm(root,-1,stage),left=makeArm(root,1,stage)
  function animate({beat=0,stride=0,walk=0,reduced=false,playing=true,cheer=false,expression=''}={}){
    const carry=reduced?0:sin(stride*tau)*walk
    const cue=cheer||expression==='cheer'||expression==='lead'
    const low=expression==='listen'||expression==='refuse'||!playing
    const strength=reduced?.33:expression==='answer'?1.18:1
    const r=low?.11:stroke(beat,-1)*strength
    const l=low?.16:stroke(beat,1)*strength
    shell.rotation.set(.175+.019*carry,0,-.042*carry)
    shell.position.y=30.5+.092*(r+l-1)
    for(let i=0;i<drops.length;i++){
      drops[i].rotation.z=reduced?0:.15*carry+.072*sin(beat*PI+i*.74)
      drops[i].rotation.x=reduced?0:.145*sin(stride*tau+.7)*walk
    }
    const flair=cue&&!reduced?.68+.17*sin(beat*PI):0
    right(shell,r,flair,carry)
    left(shell,l,flair*.68,carry)
  }
  animate()
  return {root,animate}
}
