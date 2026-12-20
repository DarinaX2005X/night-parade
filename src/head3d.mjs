import * as T from './three.mjs'

// All facial measurements are local to the cheekbones, y = 56.5. The silhouette,
// the bridge of the nose and the orbits belong to the same continuous surface.
const {sin, cos, PI, pow, max, min, sqrt, abs, exp} = Math
const TAU = PI * 2
const dark = 0x271734, ink = 0x142041, gold = 0xffbe32, bone = 0xfff1be
const brass = 0xe28422, hair = 0x26142d, copper = 0x96433c
const casts = {
  drum:  [0xa65337,0x713027,0xe88752],
  bass:  [0xc07548,0x8c3928,0xffaf65],
  brass: [0x74382d,0x47182a,0xc06743],
  keys:  [0xe4a471,0xb96646,0xffc98a]
}
const sphere = new T.SphereGeometry(1,20,13)
const colors = new Map()
function pigment(color) {
  if (colors.has(color)) return colors.get(color)
  const metal = color===gold || color===brass
  const m = new T.MeshStandardMaterial({color, roughness:metal?.57:.81, metalness:metal?.27:0})
  colors.set(color,m)
  return m
}
function locate(parent,object,x=0,y=0,z=0) {
  object.position.set(x,y,z)
  parent.add(object)
  return object
}
function group(parent,x,y,z) {
  return locate(parent,new T.Group(),x,y,z)
}
function piece(parent,geometry,color,x,y,z) {
  return locate(parent,new T.Mesh(geometry,pigment(color)),x,y,z)
}
function oval(parent,color,x,y,z,a,b,d,tilt=0) {
  const mesh=piece(parent,sphere,color,x,y,z)
  mesh.scale.set(a,b,d)
  mesh.rotation.z=tilt
  return mesh
}
function grid(count,rows,point,closed=false,reverse=false) {
  const xyz=[],index=[],n=closed?count:count+1
  for(let j=0;j<=rows;j++){
    for(let i=0;i<n;i++){
      xyz.push(...point(i/count,j/rows))
      if(j<rows&&i<count){
        const a=j*n+i,b=j*n+(i+1)%n
        if(reverse)index.push(a,a+n,b,b,a+n,b+n)
        else index.push(a,b,a+n,b,b+n,a+n)
      }
    }
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  return geometry
}
function trace(parent,color,r,coords,segments=13,closed=false) {
  const curve=new T.CatmullRomCurve3(coords.map(p=>new T.Vector3(...p)),closed)
  return piece(parent,new T.TubeGeometry(curve,segments,r,7,closed),color)
}
function loop(parent,color,x,y,z,radius,thickness,ratio=1) {
  const ring=piece(parent,new T.TorusGeometry(radius,thickness,8,34),color,x,y,z)
  ring.scale.y=ratio
  return ring
}
function lathe(parent,color,rings,depth=1) {
  const body=piece(parent,new T.LatheGeometry(rings.map(([x,y])=>new T.Vector2(x,y)),44),color)
  body.scale.z=depth
  return body
}
// Horizontal sections [height, half width, center of section, forward radius].
const sections=[
  [-8.08,.03,2.9,.04],[-7.74,2.43,2.28,2.74],[-6.93,4.4,1.9,4.18],
  [-5.6,5.97,1.28,5.61],[-4.05,7.06,.71,6.69],[-2.5,7.84,.37,7.34],
  [-1,8.34,.09,7.65],[.75,8.4,-.12,7.86],[2.45,8.36,-.27,7.97],
  [4.45,7.86,-.43,7.64],[6.65,6.33,-.5,6.26],[8.33,3.76,-.5,3.91],[8.98,.04,-.5,.04]
]
function contour(y,kind) {
  const end=sections.length-1
  let j=0
  while(j<end-1&&y>sections[j+1][0])j++
  const a=sections[max(0,j-1)],b=sections[j],c=sections[j+1],d=sections[min(end,j+2)]
  const t=min(1,max(0,(y-b[0])/(c[0]-b[0]))),q=t*t
  const interpolate=k=>b[k]+.5*((c[k]-a[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*q+
    (-a[k]+3*b[k]-3*c[k]+d[k])*t*q)
  const jaw=max(0,-y/7)
  return [interpolate(1)*(kind==='bass'?1+.12*jaw:kind==='brass'?.947:kind==='keys'?1.03:1), interpolate(2),interpolate(3)]
}
function nose(x,y,k) {
  const bridge=k==='keys'?1.94:k==='brass'?1.35:k==='bass'?1.62:1.38
  const width=k==='drum'?1.1:.94
  const eye=abs(x)-3.13
  return .7*exp(-x*x/.94-y*y/8.3) +
    bridge*exp(-x*x/(width*width)-pow(y+1.26,2)/.8)+
    .55*exp(-pow(abs(x)-1,2)/.62-pow(y+1.6,2)/.45)-
    .48*exp(-eye*eye/3.4-pow(y-.49,2)/1.91)+
    .35*exp(-pow(abs(x)-4.38,2)/3.5-pow(y+1.67,2)/2.3)
}
function facialSurface(kind){
  return (x,y)=>{
    const [a,b,r]=contour(y,kind)
    const front=sqrt(max(0,1-(x/a)**2))
    return b+r*front+nose(x,y,kind)*front
  }
}
function skull(parent,kind) {
  const [skin,shade,light]=casts[kind]
  const geometry=grid(80,61,(u,v)=>{
    const y=-8.08+17.06*v, [a,b,r]=contour(y,kind)
    const theta=(u-.5)*TAU,x=a*sin(theta),front=cos(theta)
    return [x,y,b+r*front+nose(x,y,kind)*max(0,front)]
  },true)
  piece(parent,geometry,skin)
  for(const s of [-1,1]){
    oval(parent,skin,7.85*s,-.74,.14,1.65,2.23,1.49,-.17*s)
    const inner=oval(parent,shade,8.46*s,-.44,1.32,.81,1.32,.32,-.21*s)
    inner.rotation.y=.52*s
    const depth=facialSurface(kind)(s*.87,-1.77)
    oval(parent,shade,s*.87,-1.77,depth,.34,.145,.15,.16*s)
    if(kind==='drum'||kind==='brass'){
      oval(parent,gold,8.4*s,-2.12,1.3,.69,.67,.61)
      const hoop=loop(parent,gold,8.52*s,-3.64,1.22,1.29,.28,1.29)
      hoop.rotation.y=.37*s
      oval(parent,bone,8.23*s,-2.23,1.75,.24,.26,.22)
    }
  }
  if(kind==='drum'){
    const z=facialSurface(kind)
    for(const [x,y] of [[4.1,-1.55],[4.79,-1.29],[4.77,-2.05],[-4.46,-1.41],[-5,-1.17]]){
      oval(parent,light,x,y,z(x,y),.12,.13,.13)
    }
  }
}
function browsAndEyes(parent,kind,eyes,brows){
  const z=facialSurface(kind), glasses=kind==='bass'||kind==='keys'
  for(const s of [-1,1]){
    const eyebrow=group(parent,0,0,0)
    brows.push(eyebrow)
    const y0=glasses?3.53:kind==='brass'?2.36:2.61
    const edge=kind==='keys'?0xe3c397:hair
    const brow=grid(17,6,(u,v)=>{
      const x=s*(1.13+u*4.5),y=y0+.57*sin(PI*u)-.29*u+(.77*sin(PI*(.02+.94*u))+.08)*(v-.5)
      return [x,y,z(x,y)+.12+.16*sin(PI*v)]
    },false,s<0)
    piece(eyebrow,brow,edge)
    if(glasses)continue
    // The eyes are curved enamel inlays with dark upper lids. The blink pivot
    // passes through a closed lash line rather than the middle of the pupil.
    const y0Eye=kind==='brass'?.52:.66
    const eyelid=group(parent,0,y0Eye,0)
    const closed=group(parent,0,0,0)
    eyes.push({eyelid,closed})
    const aperture=(color,w,h,offset)=>{
      const mask=grid(24,9,(u,v)=>{
        const x=s*(3.34+(u-.5)*w),arc=sin(PI*u)**.82
        const y=.34*(u-.5)+arc*(v-.4)*h
        return [x,y,z(x,y+y0Eye)+offset+.18*arc*sin(v*PI)]
      },false,s<0)
      piece(eyelid,mask,color)
    }
    aperture(dark,4.43,2.26,.11)
    aperture(0xffefcd,4,1.73,.18)
    const x=s*3.23,d=z(x,y0Eye)
    oval(eyelid,0x462032,x,.11,d+.34,1.03,1.03,.36).rotation.y=.34*s
    oval(eyelid,0x1b1129,x+.08,.16,d+.57,.70,.82,.27)
    oval(eyelid,0xfffbdf,x-.23,.54,d+.78,.257,.24,.19)
    const lash=[],upper=[]
    for(let i=0;i<=10;i++){
      const a=i/10,lx=s*(1.43+4.27*a),ly=y0Eye-.15+.27*a-.21*sin(PI*a)
      lash.push([lx,ly,z(lx,ly)+.14])
      const h=.29*(a-.5)+1.12*pow(sin(PI*a),.79)
      upper.push([lx,h,z(lx,h+y0Eye)+.27])
    }
    for(const [part,line] of [[closed,lash],[eyelid,upper]]) {
      trace(part,dark,.177,line,14)
      const tip=line[10]
      trace(part,dark,.163,[line[8],tip,[tip[0]+.6*s,tip[1]+.58,tip[2]-.42]],6)
    }
  }
}
function mouth(parent,kind) {
  const z=facialSurface(kind)
  if(kind==='brass'){
    oval(parent,0x943b38,0,-3.06,7.37,1.55,.8,.55)
    oval(parent,0xff9a69,0,-3.42,7.64,.77,.24,.26)
    return
  }
  const smile=group(parent,0,-3.88,0)
  const arc=(w,top,bottom,offset,color,layer=smile)=>{
    const geometry=grid(24,7,(u,v)=>{
      const x=(u-.5)*w,h=1-(2*u-1)**2,y=.72-h*(bottom+(top-bottom)*v)
      return [x,y,z(x,y-3.88)+offset+.11*sin(v*PI)]
    })
    piece(layer,geometry,color)
  }
  const width=kind==='bass'?5.73:kind==='keys'?5.3:6.35
  arc(width+.31,.62,2.32,.14,kind==='drum'?0x9e302e:0x803d35)
  arc(width,.83,2.15,.29,0x41142b)
  const teeth=group(smile,0,0,0)
  arc(width-.32,.88,1.62,.43,0xfff3da,teeth)
  return {smile,teeth}
}
// Tapered sweeps carry the rhythms of hair, moustache, braided cord and quill.
function sweep(parent,color,coords,size,depth=1,axis=[0,0,1],rows=18){
  const curve=new T.CatmullRomCurve3(coords.map(p=>new T.Vector3(...p)))
  const frames=Array.from({length:rows+1},(_,i)=>{
    const t=i/rows,c=curve.getPoint(t),tangent=curve.getTangent(t)
    const a=tangent.clone().cross(new T.Vector3(...axis)).normalize()
    const b=tangent.cross(a)
    return {c,a,b}
  })
  const shape=grid(12,rows,(u,t)=>{
    const {c,a,b}=frames[Math.round(t*rows)]
    const w=max(.008,typeof size==='function'?size(t):size*pow(sin(PI*t),.64))
    return c.clone().addScaledVector(a,w*cos(u*TAU)).addScaledVector(b,w*depth*sin(u*TAU)).toArray()
  },true)
  return piece(parent,shape,color)
}
function curls(parent,kind) {
  const mara=kind==='drum'
  oval(parent,hair,0,2,-2.74,8.84,8.02,7.19)
  if(!mara){
    oval(parent,hair,0,4.52,-.49,8.37,5.73,8.17)
    oval(parent,hair,-1.4,3.3,-9.1,6.8,6.5,6)
    loop(parent,0xf4473d,-1,3.1,-8.2,5.75,.54)
    sweep(parent,0x45213f,[[-6,5,-10],[-5,8,-13],[.5,7.5,-14.6],[3.8,4.8,-13.7],[1,3,-14.9]],1.24,.66)
    sweep(parent,0x42203b,[[6,4,4.9],[1,7.44,5.6],[-4.6,5.3,6.1],[-7.9,2,4.1]],1.7,.88)
    sweep(parent,0x3b1934,[[1,6.7,4.9],[-1.4,4.96,6.72],[-5,3.59,6.03],[-7.91,1.97,3.1]],1.31,.97)
    sweep(parent,hair,[[-7.78,4.9,-3.8],[-8.7,1,-3.2],[-7.41,-.81,-4.3],[-6.4,-2.45,-5.42]],1.15,1)
    return
  }
  for(let j=0;j<11;j++){
    const a=(j-5)*.407,x=8.3*sin(a),z=-8.16*cos(a)
    const y=1.68+sin(2.31*j)*.64
    const b=2.96+.46*cos(1.9*j)
    oval(parent,j%3===0?0x391c39:hair,x,y,z,b,b*1.2,b,-.26*sin(a))
  }
  // Deep C-shaped locks curve inward at the nape, with a narrow warm contour.
  for(let j=0;j<6;j++){
    const a=(j-2.5)*.61
    const coil=group(parent,8.65*sin(a),-1.6+.61*cos(j*2.15),-8.7*cos(a))
    coil.rotation.y=PI-a
    const r=2.88+.21*sin(j*1.75)
    oval(coil,j%2?hair:0x331a37,0,0,0,r,r*1.06,r)
    sweep(coil,0x4a2342,[[-2.48,1.6,.85],[-1.82,-1.55,1.64],[.69,-2,2.19],[2.21,.34,1.95],[.42,1.56,2.49],[-.65,.45,2.69]],.74,.72)
  }
  for(const s of [-1,1]){
    sweep(parent,hair,[[2*s,6.3,4],[6.5*s,4.66,5.24],[7.74*s,2,4],[6.91*s,.86,4.42]],1.51,.92)
  }
}
function spectacles(parent,kind) {
  const warm=kind==='bass',frame=warm?ink:gold,y=warm?.21:.38
  trace(parent,frame,.27,[[-1,.4,7.74],[0,1.12,8.51],[1,.4,7.74]])
  for(const s of [-1,1]) {
    const lens=group(parent,3.51*s,y,7.68)
    lens.rotation.y=.356*s
    loop(lens,frame,0,0,0,2.72,.34,warm?.83:1)
    oval(lens,warm?0x123e4e:0x302351,0,0,-.07,2.56,warm?2.09:2.58,.32)
    // Slanted strokes on the lenses echo the four-pane harbor lights.
    trace(lens,warm?0x65f1cf:0xb2a2eb,.2,[[-1.52,-.45,.33],[-.73,.42,.35],[.07,1.43,.31]],6)
    trace(lens,warm?0xffefaa:0x71cdc7,.105,[[-.68,-.55,.35],[-.29,-.12,.36],[.51,.87,.33]],6)
    trace(parent,frame,.24,[[5.92*s,y+.18,6.58],[7.7*s,y+.32,4.7],[8.3*s,.53,.45]])
    oval(lens,gold,2.71*s,.16,.09,.38,.36,.36)
  }
}
function chin(parent,kind){
  const sol=kind==='keys', white=0xffdfac
  const color=sol?0xedd1b0:hair
  const beard=grid(56,20,(a,v)=>{
    const u=(a-.5)*TAU,f=cos(u)
    const top=f>0?-1.36-4.14*pow(f,1.65):-1.36-4.85*pow(-f,.93)
    const base=sol?-9.35:-8.53
    const y=base+(top-base)*v
    const [width,middle,depth]=contour(max(-6.94,y),kind)
    const taper=y< -6.94?sqrt(max(.001,1-pow((-6.94-y)/(-6.94-base),2))):1
    const chin=sol?4.64:3.37
    const extra=(1-v)*.54+.19
    return [sin(u)*(width+extra)*taper,y,
      chin+(middle-chin)*taper+f*taper*(depth+extra+.46*max(0,f))]
  },true)
  piece(parent,beard,color)
  for(const s of [-1,1]){
    sweep(parent,sol?white:dark,[[0,-2.91,7.79],[1.77*s,-2.87,7.89],[3.95*s,-3.5,6.97],[5.39*s,-2.97,5.89]],sol?1.05:.76,.99)
    if(sol)sweep(parent,white,[[3.68*s,-5.26,6.46],[2.11*s,-6.71,7.18],[.81*s,-8.63,6.65]],.39,.69)
  }
}
function solHair(parent){
  const shade=0xceafb0, grey=0xf3debc,light=0xffefc3
  oval(parent,grey,0,3.68,-1.8,9.15,7.42,7.98)
  for(const s of [-1,1]){
    sweep(parent,grey,[[5.9*s,8.58,.2],[8.12*s,5.36,.58],[8.31*s,1,.95],[7.63*s,-1.5,2.71]],1.72,2.04)
    sweep(parent,grey,[[6.4*s,6.5,-6.2],[6.43*s,2,-7.33],[3.68*s,-1.6,-7.81],[.8*s,-3.64,-6.52]],2.1,.95)
    sweep(parent,light,[[7.06*s,5.3,-5.21],[6.44*s,1,-6.5],[4.66*s,-1.71,-7.89]],.54,.8)
  }
  // Locks overlap in a continuous backwards sweep under the quiff.
  for(let i=-2;i<=2;i++) {
    const a=abs(i)
    sweep(parent,grey,[[i*2.18-1.3,10.07-a*.44,-1.95],
      [i*2.69-1,7.83-a*.6,-6.88+a*.62],[i*2.86+.36,4.05-a*.7,-9.13+a*.7],
      [i*2.36+.87,.62-a*.74,-8.65+a*.54],[i*1.26+.53,-3.4-a*.28,-6.82]],
      t=>2.62*pow(sin(PI*t),.63),.73,[0,0,-1],22)
  }
  sweep(parent,grey,[[-7.61,2.35,2],[-5.9,7.16,4.52],[1.49,7.47,5.13],[7.53,7.74,4.24],[9.65,11.65,2.35]],t=>3.8*sin(t*PI)**.59,1.16)
  sweep(parent,light,[[-6.6,3.31,4],[-5.07,5.53,7.12],[-1.15,5.7,7.79],[5.57,6.01,7.44],[8.4,8.71,4]],1.45,.88)
  sweep(parent,light,[[-7,5.4,3],[-6,8.83,4],[2.01,10.46,4.86],[6.76,10.49,4.11],[8.8,12.2,3]],1.22,1.18)
  sweep(parent,shade,[[-5.7,6.91,7],[-.35,7.54,9.05],[6.37,7.8,7.23]],.29,.57)
}
function watchCap(parent){
  const cap=group(parent,0,1.2,0)
  cap.rotation.set(-.077,.08,-.085)
  oval(cap,hair,0,1.08,-1.2,8.84,6.83,7.84)
  lathe(cap,0xd33128,[[.15,2],[8.9,1.7],[9.12,3.38],[8.21,6.99],[7,8.48],[4.25,10.1],[2.34,10.72],[0,10.89]],.977)
  lathe(cap,0xff522e,[[8.73,1.71],[9.46,1.86],[9.75,2.5],[9.73,4.31],[9.51,4.8],[8.57,4.97]],.977)
  for(let i=0;i<16;i++){
    const a=i*TAU/16
    const points=[[9.64,2.27],[9.76,3.4],[9.54,4.51]]
    trace(cap,0xee4424,.124,points.map(([r,h])=>[sin(a)*r,h,cos(a)*r*.977]),5)
  }
  for(let i=0;i<4;i++){
    const angle=-.62+.127*i
    const light=oval(cap,bone,9.84*sin(angle),3.24,9.58*cos(angle),.34,.74,.22)
    light.rotation.y=angle
  }
}
function kerchief(parent){
  const band=group(parent,0,.6,-.3)
  band.rotation.set(.1,0,.12)
  lathe(band,0xe75435,[[8.2,3.3],[9.11,3.68],[9.33,5.1],[9.03,6.4],[8,7.2]],1.01)
  lathe(band,gold,[[9.18,4.26],[9.54,4.54],[9.46,5.4],[9,5.58]],1.01)
  oval(band,0x40d7b2,-6.74,4.68,7.14,1.35,1.3,1.18)
  oval(band,bone,-7.29,5.18,7.96,.34,.38,.33)
  sweep(band,0xfa5737,[[-4,5.97,-7.59],[-8.14,4.8,-9.46],[-10.52,1.12,-9.23],[-9.94,-2.35,-10.03]],1.54,.56)
  sweep(band,0xd34131,[[-5.54,5.73,-7.54],[-9.21,5.21,-8.8],[-11.42,2.9,-10.41]],1.33,.74)
}
function quill(parent,shade,span,rise,width) {
  // Opposed vanes, widening near the curved tip. The cut-outs run across
  // one vane at a time so the shaft always reads against the sky.
  function axis(t){
    const sweep=.38*t+.62*t*t
    return [-span*sweep,rise*(t*2.6-t*t*1.6),-3*t+1.75*sin(PI*t)]
  }
  const body=grid(12,44,(u,t)=>{
    const [x,y,z]=axis(t),q=cos(u*TAU),s=sin(u*TAU)
    const cut=max(0,1-abs(t-.386)*24)*max(0,q)+max(0,1-abs(t-.773)*24)*max(0,-q)
    const w=width*pow(max(0,sin(PI*t)),.73)*(.36+.9*t)*(1-.64*cut)+.01
    const dx=-span*(.38+1.24*t),dy=rise*(2.6-3.2*t),m=Math.hypot(dx,dy)
    return [x+w*q*dy/m,y-w*q*dx/m,z-w*.37*s]
  },true)
  piece(parent,body,shade)
  const shaft=[]
  for(let i=0;i<10;i++){
    const t=i*.098,[x,y,z]=axis(t)
    shaft.push([x,y,z+width*.37*pow(max(0,sin(PI*t)),.73)*(.36+.9*t)])
  }
  sweep(parent,0xf7b74d,shaft,t=>.24*(1-t)+.04,.85)
}
function capMara(parent,stage) {
  const cap=group(parent,0,0,0)
  cap.rotation.set(.02,-.065,-.088)
  lathe(cap,stage?ink:0xfa3a2e,[[0,4.57],[8.89,4.56],[9.44,4.9],[9.61,6.18],[10.17,9.24],
    [10.22,10.6],[9.88,11.28],[8.36,11.94],[4.74,12.51],[0,12.74]],.966)
  lathe(cap,ink,[[9.46,4.88],[9.59,5.03],[9.8,6.22],[9.55,6.43]],.968)
  lathe(cap,gold,[[9.48,5.01],[9.7,5.15],[9.77,5.56],[9.69,5.79]],.968)
  lathe(cap,gold,[[10.06,10.57],[10.29,10.59],[10.21,10.95],[9.98,10.94]],.972)
  const brim=grid(34,12,(u,v)=>{
    const a=(u-.5)*2.49,b=cos(v*TAU),f=sin(u*PI)**1.33
    const radius=9.41+(.5+.5*b)*4.52*f
    return [radius*sin(a),4.97-.55*f*b+.37*sin(v*TAU)*f,radius*cos(a)*.98]
  },false)
  piece(cap,brim,ink)
  const rail=[]
  for(let i=0;i<=24;i++){
    const a=(i/24-.5)*2.45,f=sin(i/24*PI)**1.33,r=9.41+4.5*f
    rail.push([r*sin(a),4.93-.55*f,r*cos(a)*.98])
  }
  trace(cap,gold,.19,rail,30)
  const crescent=group(cap,0,8.34,9.89)
  crescent.rotation.x=.13
  oval(crescent,ink,0,0,0,2.38,2.45,.55)
  loop(crescent,gold,0,0,.31,2.38,.19)
  const disc=new T.Shape()
  disc.moveTo(.67,1.83)
  disc.bezierCurveTo(-2.86,2.5,-2.95,-2.75,.84,-1.71)
  disc.bezierCurveTo(-1.26,-1.26,-1.42,1.2,.67,1.83)
  const geometry=new T.ExtrudeGeometry(disc,{depth:.14,bevelSize:.07,bevelThickness:.08,bevelSegments:3,curveSegments:14})
  piece(crescent,geometry,gold,0,0,.51)
  oval(crescent,bone,.91,.08,.6,.49,.51,.21)
  for(const s of [-1,1]){
    oval(cap,gold,8.35*s,5.88,4.8,.69,.7,.65)
    if(stage)trace(cap,gold,.19,[[8.42*s,5.94,4.84],[6.41*s,5.21,8.01],[3.67*s,5.22,9.67],[1.7*s,6.9,9.76]])
  }
  const plume=group(cap,-6.61,8.95,4.78)
  if(stage){
    for(let i=0;i<3;i++){
      const branch=group(plume,0,0,-i*.55)
      branch.rotation.z=[.38,-.047,-.65][i]
      branch.rotation.y=[-.43,.18,.6][i]
      quill(branch,[0xffca58,bone,0xffe595][i],12+i*.47,7.41,3.82)
    }
  }else quill(plume,bone,17.29,8.42,4.1)
  oval(cap,gold,-7.6,9.49,6.37,1.53,1.79,1.12)
  oval(cap,stage?0x42d3bf:0xe72c28,-7.91,9.76,7.02,.91,1.04,.71)
  return plume
}

export function makeHead(kind,stage=false) {
  const root=new T.Group()
  const horn=kind==='brass'
  // Keep contact with Inez's mouthpiece throughout the entire breath.
  const pivot=group(root,0,horn?53.5:51,horn?7.7:0)
  const head=group(pivot,0,56.5-pivot.position.y,-pivot.position.z)
  const eyes=[],brows=[]
  skull(head,kind)
  browsAndEyes(head,kind,eyes,brows)
  const lips=mouth(head,kind)
  let plume
  if(kind==='drum'||horn) {
    curls(head,kind)
    if(horn)kerchief(head)
    else plume=capMara(head,stage)
  }else{
    chin(head,kind)
    spectacles(head,kind)
    if(kind==='bass')watchCap(head)
    else solHair(head)
  }
  const phase=kind==='drum'?0:kind==='keys'?1.72:kind==='brass'?3.89:2.4
  let previous
  const pose={nod:0,yaw:0,tilt:0,brow:0,smirk:0,warmth:1,open:1}
  function animate(p) {
    const motion=p.reduced?0:1,t=motion*(p.t||0)
    const beat=(p.beat||0)*TAU*motion,step=(p.stride||0)*TAU*motion,walk=(p.walk||0)*motion
    const e=p.expression
    const lead=e==='lead'||e==='answer',refuse=e==='refuse',wait=e==='wait'
    const welcome=p.cheer||e==='cheer',listen=e==='listen'
    const breath=sin(t*2.68+phase), offbeat=sin(beat-.44+phase)
    const f=horn?.28:1
    const nod=offbeat*(p.playing?.05:.017)+breath*.024+walk*.033*sin(step-.84)
    const shake=refuse?.21*sin(t*10+phase):lead?.057*sin(beat*.5):0
    const amount=previous==null||p.reset||!motion||t<previous?1:1-exp(-min(t-previous,.28)*16)
    previous=t
    const ease=(key,value)=>pose[key]+=amount*(value-pose[key])
    pivot.rotation.x=f*(nod+ease('nod',wait?.155:welcome?-.137:lead?-.066:listen?-.042:0))
    pivot.rotation.y=f*(shake+.066*walk*sin(step+.27)+.059*breath+ease('yaw',listen?.138:0))+(horn?.175:0)
    pivot.rotation.z=f*(.029*offbeat+.053*walk*cos(step)+.023*breath+ease('tilt',listen?-.148:wait?.077:refuse?-.061:0))
    if(plume){
      plume.rotation.z=-.08*sin(beat-.99)-.138*walk*sin(step-1.43)-.038*breath
      plume.rotation.x=-walk*.17+.048*offbeat
      plume.rotation.y=.082*walk*cos(step-.33)
    }
    const cycle=(t+.94+phase)%4.94
    const blink=motion*max(0,1-abs(cycle-2.38)*9.3,1-abs(cycle-4.34)*12.12)
    const closed=horn&&p.playing&&!listen&&!wait&&!refuse
    const openness=(1-.973*blink)*ease('open',closed?.01:refuse?.64:welcome?.83:1)
    for(const eye of eyes) {
      eye.eyelid.scale.y=openness
      eye.eyelid.visible=openness>.15
      eye.closed.visible=!eye.eyelid.visible
    }
    const lift=ease('brow',listen?.56:refuse?-.25:welcome?.21:0)
    brows.forEach((b,i)=>{
      b.position.y=(listen&&!i?0:lift)+.067*breath
      b.rotation.z=(refuse?.11:wait?-.071:0)*(i?1:-1)
    })
    if(lips){
      lips.smile.scale.y=ease('warmth',wait||refuse?.27:welcome?1.07:listen?.75:1)
      lips.smile.rotation.z=ease('smirk',wait?.05:refuse?-.12:0)
      lips.teeth.visible=lips.smile.scale.y>.6
    }
  }
  return {root,animate}
}
