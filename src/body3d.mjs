import * as T from './three.mjs'

const tau = Math.PI * 2
const navy = 0x142041, sole = 0x111530, gold = 0xffbe32, bone = 0xfff1be
const red = 0xfa3a2e, wine = 0xa21940, mint = 0x76efcf
const bolts = {
  drum:  {skin:0xa65337, coat:red,      pants:0x284987, trim:gold,     facing:wine},
  bass:  {skin:0xc07548, coat:0x119787, pants:0x24325d, trim:mint,     facing:0x105068},
  brass: {skin:0x74382d, coat:0xffb620, pants:0x933353, trim:bone,     facing:0xe56025},
  keys:  {skin:0xe4a471, coat:0x8852ce, pants:0x363469, trim:0xf0baff, facing:0x552d85}
}

const paints = new Map()
const bead = new T.SphereGeometry(1,16,10)
function piece(parent,geometry,color,x=0,y=0,z=0) {
  let material=paints.get(color)
  if (!material) {
    const brass=color===gold
    material=new T.MeshStandardMaterial({
      color,roughness:brass?.56:.79,metalness:brass?.26:0,
      side:T.FrontSide
    })
    paints.set(color,material)
  }
  const mesh=new T.Mesh(geometry,material)
  mesh.position.set(x,y,z)
  parent.add(mesh)
  return mesh
}

function swivel(parent,x=0,y=0,z=0) {
  const node=new T.Group()
  node.position.set(x,y,z)
  parent.add(node)
  return node
}

function stud(parent,color,x,y,z,w,h,d) {
  const mesh=piece(parent,bead,color,x,y,z)
  mesh.scale.set(w,h,d)
  return mesh
}

// Each cross-section specifies height, half width, half depth, and optional
// fore/aft and lateral offsets. Close the seam with shared vertex normals.
function cut(parent,color,rows,warp=null,n=24) {
  const positions=[],indices=[]
  for(let j=0;j<rows.length;j++) {
    const [y,w,d,z=0,x=0]=rows[j]
    for(let i=0;i<n;i++) {
      const a=tau*i/n
      const u=x+w*Math.sin(a), v=z+d*Math.cos(a)
      if(warp) positions.push(...warp(u,y,v,a,j))
      else positions.push(u,y,v)
      if(!j) continue
      const l=(j-1)*n+i, r=(j-1)*n+(i+1)%n
      indices.push(l,r,l+n,r,r+n,l+n)
    }
  }
  const top=(rows.length-1)*n
  for(let i=1;i<n-1;i++) indices.push(0,i+1,i,top,top+i,top+i+1)
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return piece(parent,geometry,color)
}

function cord(parent,color,radius,points) {
  const curve=new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v)))
  return piece(parent,new T.TubeGeometry(curve,points.length*3,radius,7,false),color)
}

function badge(parent,color,shape,x,y,z,depth=.27) {
  const geometry=new T.ExtrudeGeometry(shape,{
    depth,curveSegments:16,bevelThickness:.08,bevelSize:.065,bevelSegments:2
  })
  const mesh=piece(parent,geometry,color,x,y,z)
  mesh.rotation.y=Math.PI
  return mesh
}

function brogue(parent,trim) {
  // Raised welt, low heel, long toe box and a contrasting wing tip.
  cut(parent,sole,[
    [0,2.84,5.05,1.57],[.13,3.1,5.22,1.57],[.51,3.19,5.34,1.57],
    [.94,3.12,5.2,1.58],[1.07,2.86,4.99,1.58]
  ])
  cut(parent,trim,[[.68,3.15,5.32,1.57],[.86,3.21,5.37,1.57],[1.12,3.04,5.08,1.57]])
  cut(parent,navy,[
    [1,3.05,5.19,1.56],[1.63,3.11,5.25,1.56],[2.18,3,5.02,1.49],
    [2.8,2.93,4.3,1.07],[3.53,2.84,3.54,.45],[4.31,2.76,3,.02],
    [5.27,2.52,2.66],[6.16,2.35,2.48]
  ])
  cut(parent,bone,[
    [1.04,2.73,2.64,4.22],[1.58,2.84,2.76,4.18],[2.21,2.8,2.68,4.06],
    [2.91,2.31,2.15,3.89],[3.28,1.53,1.6,3.64],[3.42,.8,.9,3.51]
  ])
  stud(parent,trim,0,2.51,-3.26,1.67,.48,.32)
}

function trouser(parent,s,palette,thigh) {
  const rows=thigh ? [
    [-16.15,1.21,1.56],[-15.66,2.13,2.44],[-14.31,3.11,3.29],
    [-12.46,3.42,3.77],[-11.13,3.5,3.85,.11],[-8.63,3.7,4.04,.06],
    [-4.83,3.99,4.54,-.04],[-1.4,4.18,4.79,-.23],[.12,4.14,4.76,-.18],
    [1.6,3.78,4.12],[2.87,2.55,2.64],[3.24,1.35,1.32]
  ] : [
    [-12.6,2.56,2.69],[-12.37,2.86,2.96],[-11.53,2.94,3.03],
    [-10.6,2.79,2.91],[-9.4,3.05,3.18,-.09],[-8.35,2.9,3.17,-.17],
    [-6.8,3.18,3.59,-.36],[-4.63,3.41,3.75,-.33],[-2.8,3.28,3.57,-.14],
    [-1.6,3.2,3.44],[.3,3.33,3.54],[1.85,2.91,3.19],[3,1.81,2.15],[3.38,.86,1]
  ]
  cut(parent,palette.pants,rows,null,18)
  const seam=rows.filter(row=>row[0]>=-14.4&&row[0]<=.4).map(([y,x])=>[s*(x-.08),y,.24])
  cord(parent,palette.trim,.34,seam)
  if(!thigh) cut(parent,palette.trim,[
    [-12.34,2.86,2.98],[-12.12,3.04,3.13],[-11.45,3.06,3.16],[-11.27,2.92,3.03]
  ],null,18)
}

// Aim the local -Y axis at the next joint. Round trouser ends overlap
// through the bend so there are no visible ball joints or open knees.
function align(node,y,z,Y,Z) {
  node.position.set(0,y,z)
  node.rotation.x=Math.atan2(z-Z,y-Y)
  node.scale.y=Math.hypot(y-Y,z-Z)/13
}

function leg(parent,s,palette) {
  const track=swivel(parent,s*4.09)
  const thigh=swivel(track),calf=swivel(track),shoe=swivel(track)
  trouser(thigh,s,palette,true)
  trouser(calf,s,palette,false)
  brogue(shoe,palette.trim)
  return p=>{
    const cycle=p.stride+(s===1 ? .5 : 0)
    const phase=cycle-Math.floor(cycle)
    const walk=p.walk*(p.reduced?.42:1)
    // One half-stride is 33.5 street units. The planted sole travels
    // straight back. The swing reverses smoothly at each change of support.
    const swing=Math.max(0,2*phase-1)
    const lift=Math.sin(swing*Math.PI)**2*walk
    const z=(16.75-67*phase+67*swing*swing*(3-2*swing))*walk
    const toeOff=.5+.5*Math.cos(Math.PI*Math.min(1,Math.abs(phase-.52)/.16))
    const heelStrike=.5+.5*Math.cos(Math.PI*Math.min(1,Math.min(phase,1-phase)*10))
    const roll=walk*(.45*toeOff-.15*heelStrike)+.29*lift
    const pivot=roll>0 ? 6.62 : -3.48
    shoe.rotation.x=roll
    shoe.position.set(0,5.8*lift+pivot*Math.sin(roll),z+pivot*(1-Math.cos(roll)))
    const ankleY=shoe.position.y+4*Math.cos(roll)
    const ankleZ=shoe.position.z+4*Math.sin(roll)
    const hip=28+p.bob
    const dy=hip-ankleY, length=Math.hypot(dy,ankleZ)
    const bend=1.5+6.55*lift
    const kneeZ=ankleZ*.5+dy*bend/length
    const kneeY=(hip+ankleY)*.5+ankleZ*bend/length
    align(thigh,hip,0,kneeY,kneeZ)
    align(calf,kneeY,kneeZ,ankleY,ankleZ)
  }
}

function tunic(upper,palette,kind) {
  const width=kind==='bass' ? 1.05 : kind==='brass' ? .95 : 1
  const body=cut(upper,palette.coat,[
    [28.15,7.39,4.92],[28.5,8.21,5.51],[29.12,8.45,5.69],
    [30.1,8.22,5.52],[32.3,7.71,5.3],[33.57,7.68,5.29],
    [35.36,8,5.53],[38.62,8.68,5.91,.08],[41.88,9.42,6.09,.14],
    [44.23,9.79,5.97,.09],[45.32,9.57,5.64],[46.34,8.67,5.21],
    [47.24,6.77,4.57],[47.81,4.07,3.54],[47.87,2.77,2.64]
  ],null,32)
  body.scale.x=width
  cut(upper,palette.skin,[
    [46.23,3.73,3.69],[47.92,3.4,3.59],[49.14,3.23,3.47],
    [51.22,3.4,3.68,.21],[52.54,4.53,4.23,.42]
  ])
  cut(upper,palette.facing,[
    [45.44,5.44,5.42],[46.14,6.08,5.53],[47.6,5.88,5.27],
    [48.38,5.44,4.79],[48.71,4.26,4.02],[48.5,3.47,3.59]
  ],(x,y,z,a)=>[x,y-1.41*Math.max(0,Math.cos(a))**4,z])
  cut(upper,palette.trim,[
    [47.34,5.98,5.31],[47.88,5.95,5.23],[48.21,5.66,5.02]
  ],(x,y,z,a)=>[x,y-1.41*Math.max(0,Math.cos(a))**4,z])
  const belt=cut(upper,navy,[
    [30.48,8.36,5.67],[30.78,8.51,5.81],[32.54,8.14,5.58],
    [33.02,7.86,5.44],[33.13,7.33,5.21]
  ])
  belt.scale.x=width
  stud(upper,gold,0,31.78,5.69,2.12,1.43,.44)
  stud(upper,palette.facing,0,31.78,6.03,1.22,.82,.22)
  for (const s of [-1,1]) {
    cord(upper,palette.trim,.35,[
      [0,41.62,6.5],[s*3,44,5.88],[s*5.8,46.61,3.94]
    ])
    for(let j=0;j<3;j++) {
      const y=35.18+j*3.04
      stud(upper,gold,s*4.45,y,4.62+j*.47,.68,.68,.47)
    }
  }
  for(let i=0;i<3;i++){
    const y=35.18+i*3.04, z=5.63+i*.33
    cord(upper,palette.trim,.24,[
      [-4.46,y,z-.93],[-2.5,y-.34,z-.27],[0,y-.51,z],[2.5,y-.34,z-.27],[4.46,y,z-.93]
    ])
  }
}

function braid(upper,stage) {
  const moon=new T.Shape()
  moon.moveTo(1.29,4.12)
  moon.bezierCurveTo(6.62,2.28,4.55,-4.84,-.51,-4.34)
  moon.bezierCurveTo(-2.91,-4.12,-4.34,-2.57,-4.5,-.26)
  moon.bezierCurveTo(-2.32,-3.12,1.19,-2.23,2.02,.36)
  moon.bezierCurveTo(2.44,1.58,2.09,3.09,1.29,4.12)
  const flare=new T.Shape()
  flare.moveTo(0,1.88)
  flare.lineTo(.48,.37);flare.lineTo(1.37,.08)
  flare.lineTo(.42,-.32);flare.lineTo(0,-1.57)
  flare.lineTo(-.38,-.33);flare.lineTo(-1.42,.03)
  flare.lineTo(-.42,.43);flare.closePath()
  stud(upper,stage?navy:wine,0,39.22,-5.32,5.85,6.18,1.1)
  badge(upper,gold,moon,0,39.79,-6.19,.42)
  badge(upper,bone,flare,1.48,40.84,-6.35,.32)
  for(const side of [-1,1]) {
    cord(upper,stage?bone:gold,.28,[
      [0,33.25,-5.56],[side*3.15,34.19,-5.21],[side*5.37,36.11,-4.31],
      [side*6.94,40.46,-4.05],[side*8.01,44.69,-3.53]
    ])
    for(const j of [0,1]) {
      const x=side*(4.44+.69*j)
      const bar=stud(upper,bone,x,38.05+2.12*j,-5.87+.16*j,.39,.81,.31)
      bar.rotation.z=side*(.4-.26*j)
    }
    // Nested shoulder boards, with an extra fringe for the second suit.
    const shoulder=swivel(upper,side*8.43,47.42,0)
    shoulder.rotation.z=-side*.15
    stud(shoulder,stage?bone:wine,0,-.09,0,4.06,1.15,4.02)
    stud(shoulder,gold,0,.56,0,4.24,.99,4.13)
    stud(shoulder,stage?bone:red,0,1.03,0,3.48,.7,3.35)
    if(stage) {
      for(let j=-3;j<=3;j++) {
        const a=.48*j
        const drop=stud(shoulder,j%2 ? gold : bone,side*4.03*Math.cos(a),-1.64,
          4.16*Math.sin(a),.76,2.53,.78)
        drop.rotation.z=side*.25*Math.cos(a)
        drop.rotation.x=-.29*Math.sin(a)
      }
    }
  }
}

function swallowtail(upper,side,stage) {
  const anchor=swivel(upper,side*3.84,30.55,-3.62)
  const length=stage ? 19.5 : 7
  const fold=(x,y,z)=>{
    const t=-y
    return [x+side*2*t,y*length+Math.max(0,t-.72)*side*x*2.55,z-t*(stage?7.43:3.63)+.035*x*x]
  }
  cut(anchor,stage?wine:red,[
    [-1.0,2.61,.31],[-.97,3.14,.52],[-.79,3.52,.77],
    [-.5,3.84,1.05],[-.18,4.09,1.41],[0,3.78,1.52]
  ],fold,18)
  const stripe=[]
  for(const [t,x] of [[0,3],[.2,3.27],[.5,3.03],[.74,2.83],[.95,2.56]]) {
    stripe.push(fold(side*x,-t,-1.23+.77*t))
  }
  cord(anchor,gold,.29,stripe)
  if(stage) {
    cut(anchor,red,[
      [-.87,.39,.16],[-.65,1.97,.29],[-.48,2.75,.36],[-.21,2.52,.49],[0,2.75,.39]
    ],(x,y,z)=>fold(x-side*.33,y,z-1.46-y*.85),16)
    const [x,y,z]=fold(0,-.71,-1.26)
    const pennant=stud(anchor,bone,x,y,z,.77,1.73,.33)
    pennant.rotation.x=.32
  }
  return (sway,walk,step)=>{
    anchor.rotation.x=.04+.08*walk+.42*Math.max(0,side*step)
    anchor.rotation.z=side*.074+sway*.08
  }
}

function workCoat(upper,palette,kind) {
  const pleated=kind==='keys'
  const parts=[]
  for(const side of [-1,1]) {
    // The two rear panels part and ride up independently over a moving leg.
    const panel=swivel(upper,side*4.28,30.54,-3.98)
    parts.push(panel)
    const l=pleated ? 10.2 : 8.6
    const fold=(x,y,z)=>{
      const t=-y/l
      const tuck=pleated ? .49*t*Math.cos(x*2.31) : 0
      const width=x*(1+.21*t)
      return [width+side*t*1.43,y+side*t*x*.33,
        z+.27*x*side+.038*x*x-4.49*t+tuck]
    }
    cut(panel,palette.coat,[
      [-l,4.08,.33],[.35-l,4.37,.67],[1.18-l,4.53,.81],
      [-5,4.54,1.02],[-2.5,4.46,1.24],[.2,4.19,1.33]
    ],fold,36)
    cut(panel,palette.trim,[
      [.58-l,4.48,.86],[.79-l,4.56,.99],[1.35-l,4.58,.97]
    ],fold,36)
    if(pleated) {
      for(let j=0;j<3;j++) {
        const y=35.2+j*3.3
        cord(upper,palette.trim,.34,[
          [0,y,-5.78-j*.16],[side*2.84,y+1.2,-5.53-j*.11],
          [side*6.2,y+3.48,-4.28-j*.14]
        ])
      }
    } else {
      cord(upper,palette.trim,.37,[
        [side*8.38,44.48,-3.63],[side*5.55,40.7,-5.12],
        [side*2.69,38.94,-5.84],[0,38.52,-6.04]
      ])
      cord(upper,palette.facing,.94,[
        [side*8.02,45.27,-3.35],[side*5.55,42.28,-4.9],
        [side*2.44,40.79,-5.49],[0,40.5,-5.71]
      ])
      stud(upper,gold,side*4.31,35.85,-4.98,.68,.68,.42)
    }
  }
  return (sway,walk,step)=>{
    parts[0].rotation.x=.08*walk+.29*Math.max(0,-step)
    parts[1].rotation.x=.08*walk+.29*Math.max(0,step)
    parts[0].rotation.y=parts[1].rotation.y=.08*sway
  }
}

function scarf(upper) {
  cut(upper,red,[
    [43.63,5.72,5.05],[44.3,6.86,6.08],[45.6,7.25,6.34],
    [46.36,6.9,5.69],[47.1,6.86,5.6],[48.28,5.46,4.56]
  ],(x,y,z)=>[x,y+.16*x,z])
  stud(upper,wine,-4,45.4,-5.08,2.71,2.03,2.42)
  stud(upper,red,0,39.65,-5.75,2.24,2.28,.54)
  for(const side of [-1,1]) {
    cord(upper,bone,.36,[[0,36.96,-5.83],[side*2.81,37.76,-5.61],[side*6.14,41.33,-4.52]])
    cord(upper,bolts.brass.facing,.3,[[0,35.12,-5.53],[side*2.42,35.54,-5.38],[side*5.04,37.21,-4.74]])
  }
  const tail=swivel(upper,-4,46,-5.25)
  const ribbon=(x,y,z)=>[x+.46*y,y,z+.52*y-1.2*Math.sin(-y*.51)]
  cut(tail,red,[
    [-17.34,2.13,.17],[-16.94,2.59,.29],[-13,2.88,.37],[-9,2.14,.64],
    [-6,2.04,.54],[-3,1.65,.78],[0,1.8,.89]
  ],ribbon,16)
  cord(tail,gold,.35,[-.4,-3,-6,-8,-11,-14,-17].map(y=>ribbon(-1.31,y,-.48)))
  return (sway,walk)=>{
    tail.rotation.x=.29*walk+.14*sway
    tail.rotation.y=.19*sway
  }
}

export function makeBody(kind,stage=false) {
  const palette=bolts[kind]
  const root=new T.Group()
  const legs=swivel(root),upper=swivel(root)
  const left=leg(legs,-1,palette),right=leg(legs,1,palette)
  const cloth=[]
  // Tuck the trouser seat up under the belt, even during the belt rise.
  stud(upper,palette.pants,0,28.1,-.1,8.09,4.34,5.16)
  tunic(upper,palette,kind)
  if(kind==='drum') {
    braid(upper,stage)
    for(const side of [-1,1]) cloth.push(swallowtail(upper,side,stage))
  } else if(kind==='brass') cloth.push(scarf(upper))
  else cloth.push(workCoat(upper,palette,kind))

  function animate(p) {
    left(p)
    right(p)
    const walk=p.reduced ? 0 : p.walk
    const sway=p.reduced ? 0 : Math.sin(p.stride*tau-.7)*walk+.12*Math.sin(p.t*2.4)
    const step=Math.cos(tau*p.stride)*walk
    for(const move of cloth) move(sway,walk,step)
  }
  animate({stride:0,walk:0,bob:0,t:0,reduced:true})
  return {root,upper,legs,animate}
}
