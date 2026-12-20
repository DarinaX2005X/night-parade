import * as T from './three.mjs'

// The Lantern Quay repairer's box. The piano case stays near Sol's chest.
// The bass case travels under the leather palm strap, drawing out eight
// ribbed sailcloth folds. All measurements are in the band's world units.
const {sin,cos,PI}=Math
const Y=new T.Vector3(0,1,0)
const V=(x,y,z)=>new T.Vector3(x,y,z)
const fabric=new T.MeshStandardMaterial({color:0x8852ce,roughness:.8})
const purple=new T.MeshStandardMaterial({color:0x4b277c,roughness:.65})
const grape=new T.MeshStandardMaterial({color:0x7234ab,roughness:.56})
const piping=new T.MeshStandardMaterial({color:0xc697ff,roughness:.65})
const brass=new T.MeshStandardMaterial({color:0xffb32d,roughness:.55,metalness:.26})
const pearl=new T.MeshStandardMaterial({color:0xfff1c9,roughness:.57})
const shell=new T.MeshStandardMaterial({color:0x281b4e,roughness:.58})
const night=new T.MeshStandardMaterial({color:0x11132e,roughness:.64})
const leather=new T.MeshStandardMaterial({color:0x843739,roughness:.7})
const hand=new T.MeshStandardMaterial({color:0xe4a471,roughness:.69})
const palm=new T.MeshStandardMaterial({color:0xd58c5f,roughness:.74})
const satin=new T.MeshStandardMaterial({vertexColors:true,roughness:.72})
const orb=new T.SphereGeometry(1,16,12)
const cache=new Map()

function group(parent,x=0,y=0,z=0) {
  const g=new T.Group()
  parent.add(g)
  g.position.set(x,y,z)
  return g
}
function solid(parent,geo,mat,x=0,y=0,z=0){
  const m=new T.Mesh(geo,mat)
  parent.add(m)
  m.position.set(x,y,z)
  return m
}
function oval(parent,mat,x,y,z,a,b,c){
  const m=solid(parent,orb,mat,x,y,z)
  m.scale.set(a,b,c)
  return m
}

// Carry tangent normals around the lacquered corners, leaving the flat
// centre of each panel undistorted and the contour soft at close range.
function panel(parent,mat,x,y,z,w,h,d,r){
  const key=[w,h,d,r].join('/')
  let geo=cache.get(key)
  if(!geo){
    const n=r>.55?7:3
    geo=new T.BoxGeometry(2,2,2,n,n,n)
    const p=geo.attributes.position,nor=geo.attributes.normal
    const dir=V(0,0,0)
    const offset=t=>Math.sign(t)*Math.round((Math.abs(t)*n-1)*.5)
    for(let i=0;i<p.count;i++){
      const u=p.getX(i),v=p.getY(i),s=p.getZ(i)
      dir.set(offset(u),offset(v),offset(s)).normalize()
      p.setXYZ(i,Math.sign(u)*(w*.5-r)+r*dir.x,Math.sign(v)*(h*.5-r)+r*dir.y,Math.sign(s)*(d*.5-r)+r*dir.z)
      nor.setXYZ(i,dir.x,dir.y,dir.z)
    }
    cache.set(key,geo)
  }
  return solid(parent,geo,mat,x,y,z)
}
function lathe(profile){
  return new T.LatheGeometry(profile.map(([r,t])=>new T.Vector2(r,t)),20)
}
function cord(parent,mat,r,...points){
  const curve=new T.CatmullRomCurve3(points.map(v=>V(...v)))
  return solid(parent,new T.TubeGeometry(curve,points.length*4,r,9,false),mat)
}

function bellowsMesh(){
  const vertices=[],colors=[],indices=[]
  // x within a fold, ridge height and pigment. The rounded crown catches
  // light across the corner instead of cutting off at the upper face.
  const stops=[
    [0,0,0x5d173f],[.10,.07,0x912440],[.40,.93,0xf74b43],
    [.46,.993,0xff8d47],[.50,1,0xffce6e],[.55,.99,0xffb043],
    [.61,.92,0xeb543b],[.91,.07,0xa1283e]
  ]
  const n=8
  for(let i=0;i<=n*stops.length;i++){
    const [t,r,color]=stops[i%stops.length]
    const x=(Math.floor(i/stops.length)+t)/n
    const tint=new T.Color(color)
    for(let k=0;k<4;k++){
      const cy=k===0||k===3?7.52:-7.52
      const cz=k<2?3.69:-3.69
      const bevel=.62+1.32*r
      for(let j=0;j<=4;j++){
        const a=(k+j/4)*PI/2
        vertices.push(x,cy+cos(a)*bevel,cz+sin(a)*bevel)
        colors.push(tint.r,tint.g,tint.b)
        if(i){
          const b=i*20+k*5+j,c=i*20+(k*5+j+1)%20
          indices.push(b-20,c-20,b,b,c-20,c)
        }
      }
    }
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}
const pleats=bellowsMesh()

function casework(parent,left){
  const s=left?-1:1,w=left?6.8:9
  panel(parent,purple,s*w*.5,0,0,w,20.3,11.6,1.34)
  panel(parent,grape,s*(w*.5+.2),0,0,w-.95,20.52,11.74,1.23)
  panel(parent,shell,.49*s,0,0,1.48,20.55,11.92,.69)
  panel(parent,brass,.82*s,0,0,.49,20.72,12.12,.22)
  for(const sy of [-1,1]){
    panel(parent,brass,s*(w*.5+.42),sy*9.43,.06,w-1.34,1.24,11.64,.55)
  }
  panel(parent,leather,s*w*.55,0,-5.68,w*.65,16,.85,.39)
}

function makeKeyboard(parent){
  casework(parent,false)
  panel(parent,night,5,0,5.75,7.24,18.8,1.12,.51)
  const keys=[]
  for(let i=0;i<11;i++){
    const y=(i-5)*1.62
    const key=panel(parent,pearl,5.07,y,6.29,6.12,1.5,.89,.18)
    if(i>=2 && i<=8)key.userData.dynamic=true
    keys.push(key)
    if([0,1,3,4,5,7,8].includes(i))
      panel(parent,night,3.64,y+.81,6.88,3.4,.87,.86,.23)
  }
  return keys
}

function makeButtons(parent){
  casework(parent,true)
  panel(parent,shell,-3.58,0,5.77,4.34,17.2,.74,.34)
  for(let i=0;i<6;i++){
    for(let j=0;j<2;j++){
      oval(parent,j?pearl:brass,-2.76-j*1.61,(i-2.5)*2.53+j*.88-.44,6.21,.57,.65,.5)
    }
  }
  // A bowed hand strap. The palm passes beneath it on the bass side.
  cord(parent,leather,.84,[-6.2,7.95,1.55],[-8.5,5.7,3.3],[-10.4,0,4.5],[-8.7,-5.7,3.5],[-6.1,-7.95,1.55])
  for(const side of [-1,1])
    oval(parent,brass,-6.78,side*7.68,1.85,.45,.72,.72)
}

const upperCut=lathe([[0,-.18],[1.66,-.16],[2.84,-.09],[3.54,.02],[3.77,.12],
  [3.58,.29],[3.05,.63],[3.03,.8],[3.16,.85],[2.96,.92],[2.84,1],[2.4,1.1],[1.1,1.16],[0,1.17]])
const lowerCut=lathe([[0,-.16],[1.45,-.13],[2.37,-.08],[2.9,.02],[3.07,.19],[2.71,.52],
  [2.7,.64],[2.84,.68],[2.66,.72],[2.42,.79],[2.25,.97],[0,1]])
const cuffCut=lathe([[0,.735],[2.49,.735],[2.56,.754],[2.55,.778],[2.34,.94],[2.21,.971],[0,.971]])
const rim=lathe([[0,.795],[2.55,.795],[2.57,.81],[2.53,.844],[2.48,.85],[0,.85]])
const lining=lathe([[0,.918],[2.28,.918],[2.29,.958],[2.16,.994],[0,.994]])


// Pose the full arm from an anchored shoulder and a grip on the moving
// case. The bend vector points down and out, away from the ribs.
function arm(root,grip,side){
  const shoulder=V(side*8.2,44,0), target=V(0,0,0), elbow=V(0,0,0)
  const delta=V(0,0,0),bend=V(0,0,0),axis=V(0,0,0)
  const upper=group(root),lower=group(root)
  solid(upper,upperCut,fabric)
  solid(lower,lowerCut,fabric)
  solid(lower,cuffCut,purple)
  solid(lower,rim,brass)
  solid(lower,lining,piping)
  const cuff=group(grip)
  oval(cuff,palm,0,0,0,1.98,2.31,1.75)
  function segment(node,a,b) {
    node.position.copy(a)
    axis.subVectors(b,a)
    node.scale.y=axis.length()
    node.quaternion.setFromUnitVectors(Y,axis.normalize())
  }
  return (caseGroup,box,step)=>{
    // Convert only to torso space. Main supplies gait and world rotation.
    target.copy(grip.position).applyQuaternion(caseGroup.quaternion).add(caseGroup.position)
    target.applyQuaternion(box.quaternion).add(box.position)
    delta.subVectors(target,shoulder)
    const d=delta.length()
    delta.normalize()
    const half=d*.5
    const arc=Math.sqrt(Math.max(2,14.45*14.45-half*half))
    bend.set(side*(.67+step*.045),-1,-.23)
    bend.addScaledVector(delta,-delta.dot(bend)).normalize()
    elbow.copy(shoulder).addScaledVector(delta,half).addScaledVector(bend,arc)
    segment(upper,shoulder,elbow)
    segment(lower,elbow,target)
  }
}

function rightGrip(owner){
  const grip=group(owner,10.9,0,5.5)
  oval(grip,hand,-.83,0,1.12,2.01,2.19,1.43)
  const fingers=[]
  for(let j=0;j<3;j++){
    const pivot=group(grip,-1.55,(j-1)*1.49,1.98)
    const m=oval(pivot,hand,-1.31,0,-.02,1.9,.68,.63)
    m.rotation.y=-.1
    fingers.push(pivot)
  }
  const thumb=oval(grip,hand,-1.85,-1.74,-.22,1.43,.9,1.1)
  thumb.rotation.z=.39
  return {grip,fingers}
}

function leftGrip(owner){
  const grip=group(owner,-8.55,0,4.3)
  oval(grip,hand,.31,0,1.23,1.62,2.32,1.56)
  for(let j=-1;j<2;j++){
    const finger=oval(grip,hand,1.94,1.43*j,2.33,1.82,.64,.62)
    finger.rotation.y=-.13
  }
  oval(grip,hand,1.18,1.19,-1.04,1.33,.93,.98)
  return grip
}

function harness(root){
  for(const s of [-1,1]){
    // Crossed in back, turned over the shoulders and down to the frame.
    cord(root,s<0?shell:leather,1.07,[-s*7.5,31,-3.15],[-s*3.5,34,-6.08],
      [s*3,41,-6.24],[s*6.1,45,-4.55],[s*6.3,47.92,-1.3],
      [s*6,47.9,3.1],[s*5.4,45.4,7.76],[s*5.52,41.1,8.87])
    panel(root,brass,s*5.56,46.61,5.79,2.46,1.49,1.2,.43).rotation.x=.52
  }
  panel(root,brass,0,37.82,-7.32,3.28,3.28,.94,.42).rotation.z=PI/4
  panel(root,purple,0,37.82,-7.84,2.05,2.05,.33,.15).rotation.z=PI/4
  oval(root,brass,0,37.82,-8.04,.51,.51,.27)
}

export function makeKeys(){
  const root=new T.Group()
  root.name='Sol • Lantern Quay'
  harness(root)
  const box=group(root,0,36.72,12.62)
  const keyboard=group(box,5.55,0,0)
  const buttons=group(box)
  const folds=group(box)
  solid(folds,pleats,satin)
  const keys=makeKeyboard(keyboard)
  makeButtons(buttons)
  const {grip,fingers}=rightGrip(keyboard)
  const right=arm(root,grip,1),left=arm(root,leftGrip(buttons),-1)

  let breath=0,energy=0,emphasis=0
  function animate(p){
    const play=p.playing && p.expression!=='refuse'
    const live=p.reduced ? .13 : 1
    const beat=p.beat||0,step=sin((p.stride||0)*2*PI)*(p.walk||0)
    const accent=p.expression==='answer'||p.cheer||p.expression==='lead'
    const draw=sin(beat*PI*.5-.4)
    // The player can join mid-phrase. Ease the draw, including the keyboard
    // hand, without resetting the phase or snapping the case to a new width.
    const follow=p.reset || !p.dt || p.reduced ? 1 : 1-Math.exp(-p.dt*16)
    breath+=((play?1:0)-breath)*follow
    energy+=(breath-energy)*follow
    emphasis+=((accent?1:0)-emphasis)*follow
    const amount=.56+energy*(4.34+1.1*emphasis)
    const width=11.3+3.4*energy+live*amount*draw
    box.rotation.set(-.083+live*.019*cos(beat*PI),
      -.034+live*(step*.04-draw*.048),
      -.048+live*(.019*step+(.037+.051*emphasis)*draw))
    box.position.set(.84+live*.52*draw,36.53+live*(.29*step+.26*sin(beat*PI)),12.72)
    buttons.position.x=keyboard.position.x-width
    folds.position.x=buttons.position.x
    folds.scale.x=width
    // Move along the piano register. Three softly bent fingers take turns
    // answering on the downbeat. Depress only the white key under the pad.
    const range=live*energy*2.2*sin(beat*PI*.5+.74)
    grip.position.y=range*1.62
    for(let j=2;j<=8;j++)keys[j].position.z=6.29
    for(let j=0;j<fingers.length;j++){
      const force=Math.max(0,cos(beat*PI*2-j*2.094))**2*live*energy
      fingers[j].rotation.y=.065-force*.145
      fingers[j].position.z=1.95-force*.225
      const key=5+Math.round(range)+j-1
      keys[key].position.z-=force*.19
    }
    right(keyboard,box,step)
    left(buttons,box,step)
  }
  animate({beat:0,walk:0,stride:0,playing:false})
  return {root,animate}
}
