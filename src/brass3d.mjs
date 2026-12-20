// Inez. The mouthpiece, valve action and both hands share the same moving frame.
// Each arm reaches back from its cuff to the shoulder in torso coordinates.
import * as T from './three.mjs'

const V = T.Vector3, up = new V(0,1,0), pi = Math.PI
const {sin,cos,sqrt,max,min}=Math
const gold = '#ffc149', light = '#fff0a8', bronze = '#a65326', night = '#291c35'
const yellow = '#ffb620', poppy = '#ed6b19', bone = '#fff1be'
const shapes = new Map(), finishes = new Map()
function shared(id,make) {
  if (!shapes.has(id)) shapes.set(id,make())
  return shapes.get(id)
}
function finish(color,metal=false) {
  const id=(metal?'metal':'matte')+color
  if (!finishes.has(id)) finishes.set(id,new T.MeshStandardMaterial({
    color:color||'white',vertexColors:!color,metalness:metal ? .31 : 0,roughness:metal ? .55 : .76
  }))
  return finishes.get(id)
}
function group(parent,x=0,y=0,z=0) {
  const g=new T.Group()
  parent.add(g)
  g.position.set(x,y,z)
  return g
}
function add(parent,shape,mat,x,y,z) {
  const part=new T.Mesh(shape,mat)
  part.position.set(x,y,z)
  parent.add(part)
  return part
}
function oval(parent,mat,x,y,z,w,h,d,tilt=0) {
  const part=add(parent,shared('oval',()=>new T.SphereGeometry(1,16,12)),mat,x,y,z)
  part.scale.set(w,h,d)
  part.rotation.z=tilt
  return part
}
// Axial station, radius, pigment. A second set of inward-facing stations
// forms the actual dark throat inside the bell and the lining inside each cuff.
function spun(id,profile,segments=24,folds=false) {
  return shared(id,()=>{
    const g=new T.LatheGeometry(profile.map(([y,r])=>new T.Vector2(r,y)),segments)
    const p=g.attributes.position, colors=[]
    const dye=profile.map(row=>new T.Color(row[2]))
    for(let i=0;i<p.count;i++){
      const ring=i%profile.length, y=p.getY(i), a=2*pi*Math.floor(i/profile.length)/segments
      const strength=folds ? min(1,max(0,(y-2)/8)) : 0
      const pleat=cos(7*a+.075*y)
      const r=1+strength*(.045*pleat+.025*cos(3*a))
      const c=dye[ring].clone().multiplyScalar(1+strength*.115*pleat)
      if(strength) p.setXYZ(i,p.getX(i)*r,y+.21*strength*pleat,p.getZ(i)*r)
      colors.push(c.r,c.g,c.b)
    }
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    if(folds){
      g.computeVertexNormals()
      const n=g.attributes.normal
      for(let j=0;j<profile.length;j++){
        const k=j+segments*profile.length
        const avg=new V().fromBufferAttribute(n,j).add(new V().fromBufferAttribute(n,k)).normalize()
        n.setXYZ(j,avg.x,avg.y,avg.z); n.setXYZ(k,avg.x,avg.y,avg.z)
      }
    }
    return g
  })
}
function tube(parent,mat,id,r,points,n=18) {
  const shape=shared(id,()=>{
    const path=new T.CatmullRomCurve3(points.map(x=>new V(...x)))
    return new T.TubeGeometry(path,n,r,10,false)
  })
  return add(parent,shape,mat,0,0,0)
}
const lacquer=finish(null,true), cloth=finish(null), brass=finish(gold,true)
const copper=finish('#e48831',true), bright=finish(light,true)
const hand=finish('#74382d'), finger=finish('#834032'), tip=finish('#994b39')
const stemProfile=[
  [-6.6,0,bronze],[-6.6,.84,bronze],[-6.48,.96,gold],[-6.25,.96,light],[-6.12,.81,bronze],
  [-5.92,.8,gold],[-4.98,.8,gold],[-4.87,.83,bronze],[-4.69,.84,bronze],[-4.54,.84,gold],
  [.45,.84,gold],[.57,.91,bronze],[.86,.98,light],[1.12,.98,gold],[1.18,.66,bronze],[1.19,0,night]
]
function buildHorn(horn) {
  // Turned cup, mouthpiece receiver and the long U of the tuning slide.
  const cup=spun('cup',[
    [-.25,.03,bronze],[-.25,1.03,light],[-.11,1.15,light],[.2,1.15,'#fff9dd'],
    [.3,.99,gold],[.62,.97,light],[1.04,.68,gold],[1.22,.44,bronze],
    [2.58,.42,light],[2.7,.76,bronze],[2.92,.8,gold],[3.42,.74,light],
    [3.51,.57,bronze],[5.56,.55,gold],[5.66,.53,bronze],[5.66,.01,gold]
  ])
  add(horn,cup,lacquer,0,0,0).rotation.x=pi/2
  tube(horn,brass,'slide',.54,[
    [0,0,5],[0,0,12],[0,0,18.95],[0,-.3,20.55],[.04,-1.32,21.66],
    [.17,-2.75,21.98],[.4,-4.28,21.47],[.65,-5.02,20.43],[.71,-5.12,19],[.71,-5.12,13]
  ],38)
  // The return crook leads to the bell, just left of the valve block.
  tube(horn,copper,'crook',.64,[
    [.7,-3.86,9],[.95,-3.86,6.65],[1.14,-3.65,5.2],[1.45,-2.87,4.46],
    [1.82,-1.45,4.46],[2.03,-.33,5.08],[2.19,.12,6.4],[2.2,.16,8.56]
  ],24)
  const flare=spun('flare',[
    [7.55,.58,bronze],[7.79,.72,gold],[15,.81,gold],[17.74,.89,'#ffc540'],[17.9,1.06,bronze],
    [18.24,1.12,light],[18.46,1.05,gold],[18.55,.98,'#e18624'],
    [20.65,1.19,'#ffb026'],[22.34,1.48,gold],[23.65,1.84,gold],
    [23.9,1.95,bronze],[24,2.06,light],[24.14,2.12,light],[24.2,2.1,'#a53926'],
    [24.62,2.29,'#b34121'],[24.68,2.4,light],[24.86,2.46,light],[25,2.38,'#ffca40'],
    [26.05,3.04,gold],[26.84,3.85,'#ed8122'],[27.22,4.39,'#ffb626'],
    [27.54,5.05,'#ffbe25'],[27.81,5.95,gold],[27.92,6.7,bronze],
    [27.85,6.92,'#cd7020'],[27.95,7.18,gold],[28.16,7.31,light],[28.4,7.29,light],
    [28.58,7.13,gold],[28.59,6.86,light],[28.48,6.66,'#ffe589'],
    [28.29,6.56,'#cb501e'],[28.12,5.85,'#fa8126'],[27.86,5.1,'#ec611f'],
    [27.44,4.31,'#bb401e'],[26.67,3.41,'#a22e1b'],[25.65,2.66,'#701f22'],
    [24.65,2.14,'#491926'],[23.09,1.53,night],[21,.92,'#211428'],[18,.66,night],[17,0,night]
  ],48)
  add(horn,flare,lacquer,2.2,.16,0).rotation.x=pi/2
  const band=spun('coupler',[
    [0,.55,bronze],[.04,.68,gold],[.18,.7,light],[.26,.63,'#ce7024'],[.8,.63,gold],[.9,.56,bronze]
  ],16)
  for(const y of [0,-5.12]){
    const x=y===0?0:.71
    add(horn,band,lacquer,x,y,16.43).rotation.x=pi/2
    add(horn,band,lacquer,x,y,18.23).rotation.x=pi/2
  }
  tube(horn,bright,'strut',.23,[[.04,-.36,17.74],[.36,-2.7,17.74],[.69,-4.9,17.74]],6)
  tube(horn,brass,'strutTop',.23,[[0,0,16.76],[1,.07,16.76],[2.17,.17,16.76]],4)
  tube(horn,brass,'bow',.45,[[1,-2.4,13.16],[1,-2.4,16.76],[1,-2.91,17.67],[1,-3.65,17.19],[1,-3.76,13.1]])
  tube(horn,bright,'hook',.22,[[0,.38,14.1],[0,1.23,14.22],[0,1.57,14.75],[0,1.35,15.24]],12)
  const buttons=[]
  for(let i=0;i<3;i++){
    const z=8.87+2.12*i
    add(horn,spun('barrel',stemProfile,20),lacquer,.78,0,z)
    const piston=group(horn,.78,0,z)
    add(piston,spun('pearl',[
      [.1,.32,bronze],[1.78,.32,gold],[1.91,.51,'#e48831'],[2.05,.8,bronze],
      [2.23,.81,gold],[2.32,.73,light],[2.38,.53,'#fffcdf'],[2.4,0,'#fff9d2']
    ],18),lacquer,0,0,0)
    buttons.push(piston)
  }
  return buttons
}

function fingers(horn,buttons) {
  // Her right hand arches above the valve block. One hinge per finger
  // carries the pad down to the pearl, with the piston following the pad.
  oval(horn,hand,-3.71,.65,10.82,1.84,2.32,3.22,-.55)
  tube(horn,finger,'right-thumb',.77,[[-4,-.43,10],[-2.98,-1.58,9.52],[-1.71,-1.87,9.43],[-.49,-1.65,9.6]])
  oval(horn,tip,-.45,-1.65,9.6,.75,.72,.68)
  const digits=buttons.map(({position:{z}},i)=>{
    const base=group(horn,-3.99,1.83,z)
    const arch=[1.54,1.79,1.47][i]
    const spread=[.54,0,-.5][i]
    tube(base,finger,'valve-finger-'+i,.68,[[0,-.59,spread],[.77,.68,spread],[2.09,arch,spread*.58],
      [3.5,arch+.16,0],[4.4,1.62,0],[4.77,1.1,0]])
    oval(base,tip,4.79,1.16,0,.6,.61,.59)
    oval(base,finish('#c5755b'),5.23,1.4,0,.15,.35,.34,.4)
    return base
  })
  tube(horn,finger,'pinky',.51,[[-3.99,.6,12.85],[-3,1.8,13.93],[-1.25,2.21,14.8],[0,1.9,15.05],[.2,1.03,15.19]])
  oval(horn,tip,.2,1.03,15.19,.53,.53,.51)
  // Left thumb braces the back. The remaining fingers curl around the
  // bottom of the valve stack and leave the main tuning slide clear.
  oval(horn,hand,3.59,-3.39,11.46,1.87,2.14,2.57,.46)
  tube(horn,finger,'left-thumb',.76,[[3.65,-3.4,10.77],[3.63,-2.56,8.93],[2.57,-1.91,8.04],[1.27,-1.97,7.73]])
  oval(horn,tip,1.26,-1.97,7.73,.69,.68,.73)
  for(let i=0;i<4;i++) {
    const y=-1.75-i*1.27
    const reach=[-.43,-.91,-.62,.05][i]
    tube(horn,finger,'wrap-'+i,.62,[[3.57,y+.2,11.92],[3.09,y+.21,13.67],
      [1.82,y,14.49],[.73,y-.21,14.64],[reach,y-.08,13.97-i*.17]])
    oval(horn,tip,reach,y-.08,13.97-i*.17,.61,.62,.62)
  }
  return digits
}

const sleeve=spun('upper',[
  [-3.17,.01,poppy],[-2.97,1.55,yellow],[-2.51,2.56,yellow],[-1.73,3.28,yellow],[-.54,3.71,yellow],
  [.75,3.76,yellow],[1.92,3.63,yellow],[4.2,3.35,yellow],[6.8,3.11,'#ffa824'],
  [8.2,3.02,'#ffaf21'],[9.57,2.91,poppy],[10.16,3.04,yellow],[10.63,3.11,'#ffbe39'],
  [11.16,2.83,'#fa8c1e'],[12.35,2.87,'#f59519'],[13.5,2.8,'#ec7e1e'],
  [14.45,2.54,'#ef8222'],[15.27,1.86,'#f58920'],[15.86,.9,poppy],[16.06,0,poppy]
],24)
const bellSleeve=spun('bell sleeve',[
  [-2.5,.01,poppy],[-2.32,1.15,'#ee751c'],[-1.69,1.97,'#f99018'],[-1.0,2.53,poppy],
  [.32,2.82,yellow],[1.2,2.98,'#ffba2e'],[1.81,2.85,poppy],[2.66,2.97,'#ffa51d'],
  [4.7,3.19,yellow],[6.51,3.69,yellow],[7.9,4.24,yellow],[8.03,4.28,poppy],
  [8.15,4.39,bone],[8.48,4.5,bone],[8.54,4.47,'#f38620'],[9.16,4.73,yellow],
  [9.27,4.78,'#de5c18'],[9.41,4.9,bone],[10.49,5.25,bone],[10.63,5.31,'#ffbc30'],
  [10.73,5.35,poppy],[10.93,5.4,'#dd4523'],[11.11,5.32,'#b83227'],[11.13,5.06,'#8b2430'],
  [10.98,4.95,'#ad322e'],[10.12,4.55,'#942531'],[8.8,3.44,'#65192c'],[8.1,1.74,night]
],42,true)
const cuff=spun('cuff',[
  [6,2.02,poppy],[9.1,2.18,night],[11.04,2.12,'#8e3424'],[11.13,2.26,gold],
  [11.39,2.29,bone],[11.63,2.22,bronze],[11.74,2.22,night],[12.35,2.23,'#18344a'],
  [12.45,2.23,gold],[12.84,2.15,gold],[12.94,1.71,bronze],[12.95,0,night]
],20)
function makeArm(root,side) {
  const upper=group(root), lower=group(root)
  add(upper,sleeve,cloth,0,0,0)
  add(lower,bellSleeve,cloth,0,0,0)
  add(lower,cuff,cloth,0,0,0)
  oval(lower,hand,0,13.64,0,1.56,2.51,1.68)
  // Each shoulder stays sewn to the coat, even at the top of a high note.
  const shoulder = new V(side*8,44,0)
  const local = side<0 ? new V(-4.76,-.54,10.19) : new V(4.88,-4.05,11.26)
  const axis=new V(), pole=new V(), dir=new V(), elbow=new V(), wrist=new V()
  function segment(g,a,b,nominal){
    dir.subVectors(b,a)
    g.position.copy(a)
    g.scale.y=dir.length()/nominal
    g.quaternion.setFromUnitVectors(up,dir.normalize())
  }
  return horn=>{
    wrist.copy(local).applyQuaternion(horn.quaternion).add(horn.position)
    axis.subVectors(wrist,shoulder)
    const reach=axis.length()
    axis.normalize()
    pole.set(1.02*side,-1.38,.28)
    pole.addScaledVector(axis,-pole.dot(axis)).normalize()
    const arm=13.55, fore=14.74
    const along=(arm*arm-fore*fore+reach*reach)/(2*reach)
    elbow.copy(shoulder).addScaledVector(axis,along)
      .addScaledVector(pole,sqrt(max(0,arm*arm-along*along)))
    segment(upper,shoulder,elbow,13.55)
    segment(lower,elbow,wrist,14.74)
  }
}

// A bar of fingering in sixteenths. Each bit is one piston, starting
// with the index finger. Overlap each change for a soft mechanical travel.
const patterns=[
  [0,0,2,5,5,4,1,1,1,0,3,5,5,5,0,0],
  [0,3,3,0,1,1,1,1,1,0,0,5,1,0,0,0],
  [0,0,2,5,5,0,1,1,1,1,0,0,3,0,5,0],
  [3,3,3,3,3,3,0,0,2,0,0,3,3,0,6,0]
]
export function makeBrass() {
  const root=new T.Group(), horn=group(root,0,53.5,7.7)
  root.name='Inez • trumpet and sleeves'
  horn.name='Mouthpiece pivot'
  const buttons=buildHorn(horn), digits=fingers(horn,buttons)
  const right=makeArm(root,-1), left=makeArm(root,1)
  let lift,turn,last
  function animate(p){
    const {t=0,beat=0,stride=0,walk=0,expression='',playing=true}=p
    const pulse=beat*2*pi, step=stride*2*pi, reduced=p.reduced
    const cheer=p.cheer||expression==='cheer'||expression==='answer'
    const low=expression==='wait'||expression==='refuse'||expression==='listen'||!playing
    const target=cheer ? .305 : expression==='lead' ? .193 : low ? -.39 : .041
    const yaw=expression==='refuse' ? .56 : expression==='listen' ? .34 : .437
    const k=last==null || reduced || p.reset || t<last ? 1 : 1-Math.exp(-min(.35,t-last)*12)
    last=t
    lift=lift==null ? target : lift+(target-lift)*k
    turn=turn==null ? yaw : turn+(yaw-turn)*k
    const breath=reduced ? 0 : .034*sin(.5*pulse-.4)+.016*sin(1.72*t)+walk*.017*cos(2*step)
    const swing=reduced ? 0 : .025*sin(.25*pulse)+.021*walk*sin(step)
    horn.rotation.set(-lift-breath,turn+swing,reduced?0:.039*sin(t*2),'YXZ')
    right(horn); left(horn)
    const tick=beat*4, n=Math.floor(tick), f=tick-n
    const now=patterns[(n>>4)&3][n&15], before=patterns[((n-1)>>4)&3][(n-1)&15]
    const a=min(1,f*2.34), smooth=a*a*(3-2*a)
    for(let i=0;i<3;i++){
      const from=(before>>i)&1, to=(now>>i)&1
      const d=playing && !reduced ? from+(to-from)*smooth : 0
      buttons[i].position.y=-d*.64
      digits[i].rotation.z=-.133*d
      digits[i].position.x=-3.99-.105*d
    }
  }
  return {root,animate}
}
