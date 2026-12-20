import * as T from './three.mjs'

// Bellwater's night shift. Pieces with the same silhouette share one draw
// across the whole audience, including the left and right limbs.
const limit=66
const {sin,cos,PI}=Math
const tau=2*PI
const white=0xffffff, ink=0x202040, trim=0xffdc83, pearl=0xfff0c8
const tones=[0x854733,0x663028,0xc27947,0xe8a871,0xb95738,0x995039,0xf1c084]
const hair=[0x241b32,0x391e2e,0x21172b,0x492132,0xe0be9e,0x7a3b35,0x151933]
// Coat, headwear, neckerchief, trousers, hat cut, build.
const looks=[
  [0x237eb7,0xffb32f,0xf5774e,0x313069,0,1.05], // deck crew
  [0xee8446,0x25847e,0x8be9cb,0x2f365b,1,.96], // market porter
  [0x279e92,0xe1708a,0xffd359,0x263960,2,.95], // flower stall
  [0x5845a5,0x355386,0xffca50,0x26335b,3,1.11], // tram guard
  [0xd55355,0x3779ae,0xffdda6,0x453160,1,.88],
  [0x1e6485,0xd2424e,0xffb32e,0x203255,0,1.16],
  [0xeba233,0x306584,0x7addbd,0x493457,3,.99],
  [0x854c9c,0xffac36,0xf98660,0x3c2757,2,1.02],
  [0x6ac1b0,0x275187,0xffebaf,0x273c65,1,1.04],
  [0xd64869,0xe87954,0xffcd53,0x542846,2,.91],
  [0x317989,0xd79fec,0xffdf9b,0x292958,3,.98],
  [0x536cc3,0x52878a,0xff824d,0x293561,0,.96]
]
const inks=new Map()
function color(hex) {
  if(!inks.has(hex))inks.set(hex,new T.Color(hex))
  return inks.get(hex)
}

// Profile rows run bottom to top. Elliptic cross sections can move forward
// or sideways between rows, for a folded hat, forward toe or tapered jaw.
function pattern(draw) {
  const xyz=[],rgb=[],idx=[]
  function vertex(x,y,z,hex) {
    xyz.push(x,y,z)
    const c=color(hex)
    rgb.push(c.r,c.g,c.b)
  }
  function cut(n,rows,hex=white,caps=3) {
    const base=xyz.length/3
    for(let j=0;j<rows.length;j++) {
      const [h,w,d,offset=0,side=0,tint=hex]=rows[j]
      for(let i=0;i<n;i++){
        const a=i*tau/n
        vertex(side+w*sin(a),h,offset+d*cos(a),tint)
        if(!j)continue
        const b=base+n*j+i,c=base+n*j+(i+1)%n
        idx.push(b-n,c-n,b,b,c-n,c)
      }
    }
    const cap=base+n*(rows.length-1)
    for(let i=1;i<n-1;i++) {
      if(caps&1)idx.push(base,base+i+1,base+i)
      if(caps&2)idx.push(cap,cap+i,cap+i+1)
    }
  }
  function round(x,y,z,w,h,d,hex=white,n=6) {
    const base=xyz.length/3
    vertex(x,y-h,z,hex)
    vertex(x,y+h,z,hex)
    for(let i=0;i<n;i++) {
      const a=i*tau/n,u=x+w*sin(a)*.94,v=z+d*cos(a)*.94
      vertex(u,y-h*.48,v,hex)
      vertex(u,y+h*.48,v,hex)
      const b=base+2+2*i,c=base+2+2*((i+1)%n)
      idx.push(base,c,b,b,c,b+1,b+1,c,c+1,base+1,b+1,c+1)
    }
  }
  function patch(hex,...v) {
    const start=xyz.length/3
    for(let i=0;i<v.length;i+=3){
      vertex(v[i],v[i+1],v[i+2],hex)
      if(i>=6)idx.push(start,start+i/3-1,start+i/3)
    }
  }
  draw(cut,round,patch)
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  return geo
}

const coat=pattern(cut=>{
  cut(10,[[-4.1,6.87,4.99],[-3.3,7.04,4.92],[2,6.32,4.17],
    [8,6.34,4.4],[11.6,7.15,4.46],[13.2,6.05,3.64],[14.3,3.26,3]],white,1)
})
const kerchief=pattern((cut,round,patch)=>{
  cut(9,[[11.7,5.1,4.12],[12.8,5.6,4.38],[14.7,3.72,3.26]],white,2)
  round(1.75,12.6,4.18,1.41,1.46,1.02)
  patch(white,-1.25,7.2,4.58,3,12.5,4.36,.04,12.58,4.61)
  patch(white,3.12,8.56,4.21,3.14,12.32,4.11,1.12,12.21,4.51)
  // A chevron carries the scarf colour around the back of the coat.
  patch(white,0,7.18,-4.58,-4.11,11.86,-3.82,0,12.64,-4.59)
  patch(white,0,7.18,-4.58,0,12.64,-4.59,4.11,11.86,-3.82)
})
const jacket=pattern((cut,round,patch)=>{
  cut(10,[[-3.98,6.98,5.11],[-3.27,7.14,5.04]],ink,0)
  for(let i=0;i<3;i++){
    const y=.1+i*2.65
    patch(trim,-.37,y,4.51,0,y-.47,4.51,.37,y,4.51,0,y+.47,4.51)
  }
  patch(pearl,-5.5,7.2,2.81,-3.09,7.2,4.12,-3.09,8.12,4.12,-5.5,8.12,2.81)
})
const apron=pattern((cut,round,patch)=>{
  cut(10,[[-6.1,7.92,5.57],[2,6.46,4.62]],0x313460,1)
  cut(10,[[-5.67,8.01,5.64],[-4.98,7.87,5.59]],trim,0)
  patch(0x292954,-3.9,1.18,4.42,3.9,1.18,4.42,3.26,8.31,4.51,-3.26,8.31,4.51)
  patch(trim,-2.9,7.15,4.64,2.9,7.15,4.64,2.9,7.87,4.64,-2.9,7.87,4.64)
})

const face=pattern((cut,round)=>{
  cut(10,[[-5.79,2.35,2.97,1],[-4.7,4.03,4.17,.75],[-2.19,5.14,4.94,.36],
    [.7,5.71,5.38],[3.6,5,4.92]],white,1)
  cut(7,[[-9,2.67,2.32],[-4,2.43,2.45]],white,0)
  round(0,-1.24,5.22,.96,1.41,1.15,white,5)
  for(const side of [-1,1])round(5.42*side,-.71,-.02,1,1.51,1.27,white,4)
})
const hairline=pattern((cut,round)=>{
  cut(10,[[-4.3,3.76,2.15,-2.41],[-2.45,5.03,3.18,-2.33],
    [1.11,5.84,4.38,-1.61],[3.4,5.95,5.84,-.38]],white,1)
  round(-3.53,2.1,3.72,2.03,1.21,1)
})
const features=pattern((cut,round,patch)=>{
  for(const side of [-1,1]){
    const x=side*2.17
    round(x,-.24,5.06,.54,.89,.42,0x271734,4)
    patch(0x321c32,x-.89,.96,5.18,x+.89,.96,5.18,x+.89,1.43,5.18,x-.89,1.43,5.18)
  }
  patch(0x632032,-1.65,-2.86,5.01,0,-3.89,5.18,1.65,-2.86,5.01)
  patch(pearl,-1.28,-2.85,5.05,0,-3.32,5.2,1.28,-2.85,5.05)
})
const hats=[
  pattern((cut,round)=>{
    cut(10,[[2.28,5.76,5.88],[3.06,6.43,6.18],[4.61,6.45,6.1],
      [4.9,5.99,5.8],[6.8,5.42,5.23],[8.34,3.72,3.83],[8.79,2.32,2.1]],white,2)
    round(.22,9.22,-.94,1.93,1.63,1.86,0xffdf9b)
  }),
  pattern(cut=>{
    cut(10,[[2.05,5.61,5.91],[2.87,6.04,6.08],[3.38,7.62,7.78,.71],
      [4.28,7.36,7.42,.69],[6.31,5.11,5.13],[6.68,2.61,3.01]],white,2)
  }),
  pattern((cut,round)=>{
    cut(10,[[1.99,5.8,5.97],[3.28,6.48,6.36],[4.19,6.38,6.21],
      [6.18,5.25,5.36,-.81,1],[7.31,3.01,3.56,-1.62,2.35]],white,2)
    round(3.6,6.9,-3.92,3.57,3.66,3.5,white,8)
  }),
  pattern(cut=>{
    cut(10,[[2.19,5.88,6.0],[3.61,6.19,6.25],[5.26,6.79,6.43,.94],[6.36,6.3,6.5,1.08],[6.92,4.17,4.55,1]],white,2)
    cut(10,[[2.04,4.67,2.12,5.24],[2.68,5.03,2.56,5.19]],0x232445)
  })
]


// Ends extend into their neighbours so there are no exposed hinges.
const sleeve=pattern(cut=>cut(7,[[-.2,1.22,1.15],[.04,2.76,2.87],
  [.32,2.53,2.54],[.95,2.15,2.23],[1.14,1.28,1.23]]))
const wrist=pattern(cut=>cut(7,[[-.16,1.38,1.42],[.06,2.18,2.19],
  [.62,2.07,2.08],[1.02,1.87,1.87,0,0,0xffdc92]],white,0))
const palm=pattern((cut,round)=>{
  round(0,0,0,1.95,2.6,1.98)
  round(1.21,.09,1,.84,1.21,.83,white,4)
})
const thigh=pattern(cut=>cut(7,[[0,2.01,2.12],[.39,2.42,2.41],[.8,2.34,2.36],[1.14,1.92,1.94]],white,0))
const shin=pattern(cut=>cut(7,[[-.11,1.86,1.94],[.1,2.52,2.48],[.56,2.19,2.32],[1.09,2.32,2.19]]))
const shoe=pattern(cut=>{
  cut(8,[[0,2.48,4.26,1],[.71,2.6,4.44,1.2],[1.21,2.62,4.4,1.21,0,pearl],
    [2.39,2.4,3.87,.97,0,0x5a3746],[3.45,2.06,2.77,.18,0,ink]],0x24182b)
})

const material=new T.MeshLambertMaterial({vertexColors:true})
const up=new T.Vector3(0,1,0)
const vector=new T.Vector3()
const point=new T.Vector3()
const spin=new T.Quaternion()
const euler=new T.Euler()
const local=new T.Matrix4()

function compose(matrix,base,x,y,z,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1) {
  euler.set(rx,ry,rz,'YXZ')
  spin.setFromEuler(euler)
  local.compose(point.set(x,y,z),spin,vector.set(sx,sy,sz))
  matrix.multiplyMatrices(base,local)
}
function segment(matrix,base,x,y,z,u,v,w) {
  vector.set(u-x,v-y,w-z)
  const length=vector.length()
  spin.setFromUnitVectors(up,vector.multiplyScalar(1/length))
  local.compose(point.set(x,y,z),spin,vector.set(1,length,1))
  matrix.multiplyMatrices(base,local)
}

export function makeAudience(scene) {
  const batches=[]
  function batch(name,geo,twice=false){
    const mesh=new T.InstancedMesh(geo,material,limit*(twice?2:1))
    mesh.name='Audience · '+name
    mesh.count=0
    mesh.frustumCulled=false
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.setColorAt(0,color(white))
    mesh.instanceColor.setUsage(T.DynamicDrawUsage)
    mesh.visible=false
    scene.add(mesh)
    batches.push(mesh)
    return (matrix,tint=white)=>{
      const slot=mesh.count++
      mesh.setMatrixAt(slot,matrix)
      mesh.setColorAt(slot,color(tint))
    }
  }
  const torso=batch('Coat',coat), scarf=batch('Neckerchief',kerchief)
  const shirt=batch('Buttons',jacket), bib=batch('Apron',apron)
  const skin=batch('Face',face), locks=batch('Hair',hairline), eyes=batch('Expression',features)
  const headwear=hats.map((g,i)=>batch(['Knit','Felt','Wrap','Peak'][i],g))
  const arm=batch('Sleeves',sleeve,true), forearm=batch('Cuffs',wrist,true)
  const hand=batch('Hands',palm,true), upper=batch('Trousers',thigh,true)
  const lower=batch('Legs',shin,true), sole=batch('Shoes',shoe,true)

  const origin=new T.Matrix4(), base=new T.Matrix4(), body=new T.Matrix4()
  const part=new T.Matrix4(), head=new T.Matrix4()
  const states=new Map()
  let tick=0,count=0

  function begin(){
    tick++
    count=0
    for(const mesh of batches){
      mesh.count=0
      mesh.visible=false
    }
  }

  function add(p) {
    if(count>=limit || !(p.scale>0))return
    const id=p.id??count
    count++
    const n=Math.abs(typeof id==='number'?id:[...id].reduce((a,c)=>Math.imul(a,31)+c.charCodeAt(0)|0,0))
    const [cloth,hat,trimColor,pants,cut,build]=looks[n%looks.length]
    const tone=tones[(n*5+Math.floor(n/6))%tones.length]
    const desire=Math.atan2(p.dx||0,p.dy??1)
    const cheer=p.cheer || p.expression==='cheer' || p.expression==='answer'
    const walk=p.reduced?0:Math.min(1,p.walk||0)
    const dt=p.dt??1/60
    let state=states.get(id)
    if(!state) {
      state={tick:-1,yaw:desire,raised:0}
      states.set(id,state)
    }
    const snap=p.reduced || p.reset || state.tick!==tick-1
    const turn=snap?1:1-Math.exp(-14*dt)
    const delta=desire-state.yaw
    state.yaw+=Math.atan2(sin(delta),cos(delta))*turn
    state.raised+=((cheer?1:0)-state.raised)*turn
    state.tick=tick
    const raise=state.raised
    const phase=(p.stride||0)*tau
    const stride=cos(phase)*walk
    const sway=sin(phase)*walk
    const beat=p.reduced?0:sin((p.beat||0)*tau-(n%6)*.09)
    const time=p.reduced?0:sin((p.t||0)*2.4+n)
    const accent=Math.max(0,beat)
    const hop=raise*accent*accent*(n%2?1.4:.63)
    const bob=.52*walk*cos(2*phase)+.36*beat+.14*time+hop
    const xs=p.scale*build,ys=p.scale*(.96+.025*(n%4))
    origin.makeRotationX(p.pitch??.14).scale(vector.set(xs,ys,p.scale))
    if(p.roll)origin.premultiply(part.makeRotationZ(-p.roll))
    origin.setPosition(p.x,p.y,p.z)
    base.makeRotationY(state.yaw).premultiply(origin)
    compose(body,base,.48*sway,23+bob,0,walk*.08+raise*.026,
      -.12*stride,.05*sway+.027*beat+.017*time)
    torso(body,cloth)
    scarf(body,trimColor)
    if(cut===2 || n%7===0)bib(body)
    else shirt(body)
    compose(head,body,0,22.56,0,-.035-.074*beat-.19*raise,.15*time+.05*stride,-.035*sway)
    skin(head,tone)
    locks(head,hair[n%hair.length])
    eyes(head)
    headwear[cut](head,hat)

    for(let side=-1;side<=1;side+=2) {
      // Roll through the planted sole, then lift the heel and bring the
      // knee forward. Both feet remain in the same yaw frame as the coat.
      const swing=Math.max(0,-side*sway)
      const reach=side*stride
      const z=reach*7.1
      const heel=swing*2.91+hop
      const tilt=.31*swing-.093*reach
      const hip=2.46*side+.41*sway
      const knee=3.06*side+.04*sway
      const ankle=side*(3.18+.24*(1-walk))
      const knY=13.19+.4*bob+1.8*swing, knZ=z*.48+1.24+2.87*swing
      segment(part,base,hip,21.72+bob,0,knee,knY,knZ)
      upper(part,pants)
      segment(part,base,knee,knY,knZ,ankle,heel+3.5,z)
      lower(part,pants)
      compose(part,base,ankle,heel+Math.max(4.95*tilt,-2.8*tilt),z,tilt,.076*side)
      sole(part)

      const s=side*6.55
      // Some workers answer with both hands, some tip their cap or pump
      // one fist. Even a waiting listener marks the beat at the elbow.
      const wave=raise*(n%3===0 || side===(n%2?-1:1)?1:.36)
      const arc=-reach*.59+wave*(2.23+.17*beat)
      const lift=arc+.45+.16*beat+wave*.13
      const ex=s+side*(1.82+wave*3.37), ey=11.7-8.4*cos(arc),ez=8.4*sin(arc)
      const hx=ex+side*(.26-wave*2.1),hy=ey-8*cos(lift),hz=ez+8*sin(lift)
      segment(part,body,s,11.62,0,ex,ey,ez)
      arm(part,cloth)
      segment(part,body,ex,ey,ez,hx,hy,hz)
      forearm(part,cloth)
      compose(part,body,hx,hy,hz,-lift,side<0?0:PI)
      hand(part,tone)
    }
  }
  function end(){
    for(const mesh of batches){
      mesh.visible=mesh.count>0
      if(!mesh.visible)continue
      mesh.instanceMatrix.needsUpdate=true
      mesh.instanceColor.needsUpdate=true
    }
    if(tick%120===0)for(const [id,s] of states)if(tick-s.tick>120)states.delete(id)
  }
  return {begin,add,end}
}
