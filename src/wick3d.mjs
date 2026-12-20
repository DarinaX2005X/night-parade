import * as T from './three.mjs'

// Wick Lane, from the inside of a shop looking out to the water. In shop
// coordinates +z faces the lane. Only the two narrow first blocks use this set.
const {PI, sin, cos, min, max, round} = Math
const night=0x101935, dark=0x152441, iron=0x263a57, gold=0xffb557, milk=0xffebbb
const toast=0xdb7353, ruby=0x9a3850, glass=0x84f5db
const shops=[
  {title:'COFFEE',wall:0x33929b,high:0x60c4bb,shade:0x21586b,cloth:0xf94b30,stripe:0xffc75b,trim:0x772f40},
  {title:'FLORA',wall:0xbd5578,high:0xec958e,shade:0x852e58,cloth:0x12aa92,stripe:0xb8ffd1,trim:0x1b4954},
  {title:'45 RPM',wall:0x7262b0,high:0xb1a4e3,shade:0x473d7c,cloth:0xef4663,stripe:0xffcb76,trim:0x492c54},
  {title:'PIER 6',wall:0x2f8ba9,high:0x7ad6de,shade:0x1e5775,cloth:0x1697a2,stripe:0xacedcf,trim:0x17405b}
]
const hex=n=>'#'+n.toString(16).padStart(6,'0')
const rgb=new Map()
function paint(col){
  if(!rgb.has(col))rgb.set(col,new T.Color(col))
  return rgb.get(col)
}

// A single mipmapped sheet contains the illuminated letterpress, panes and
// back walls of the stores. Objects in front of those surfaces have real depth.
function artwork(){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=2048
  const c=canvas.getContext('2d')
  const areas={}
  function tile(name,x,y,w,h,draw){
    areas[name]=[(x+3)/2048,1-(y+h-3)/2048,(w-6)/2048,(h-6)/2048]
    c.save();c.translate(x,y)
    c.beginPath();c.rect(0,0,w,h);c.clip()
    draw(w,h)
    c.restore()
  }
  function rect(x,y,w,h,col){ c.fillStyle=col;c.fillRect(x,y,w,h) }
  function dot(x,y,r,col) {
    c.beginPath();c.arc(x,y,r,0,2*PI);c.fillStyle=col;c.fill()
  }
  function shape(d,col){ c.fillStyle=col;c.fill(new Path2D(d)) }
  function stripe(a,b,x,y,thick,col) {
    c.strokeStyle=col;c.lineWidth=thick;c.beginPath();c.moveTo(a,b);c.lineTo(x,y);c.stroke()
  }
  function gradient(x,y,u,v,stops){
    const g=c.createLinearGradient(x,y,u,v)
    stops.forEach((s,i)=>g.addColorStop(i/(stops.length-1),s))
    return g
  }
  function halo(x,y,r,col){
    const g=c.createRadialGradient(x,y,0,x,y,r)
    g.addColorStop(0,col);g.addColorStop(1,'#fff87000')
    rect(x-r,y-r,2*r,2*r,g)
  }
  function letters(word,x,y,w,h,col){
    const n=word.length,step=w/n
    c.font='800 '+round(h*1.3)+'px Barlow, Impact, Arial, sans-serif'
    c.textAlign='center';c.textBaseline='middle';c.fillStyle=col
    for(let i=0;i<n;i++)c.fillText(word[i],x+(i+.5)*step,y,step*.91)
  }
  function moon(x,y,r,fill,sky) {
    dot(x,y,r,fill);dot(x+r*.41,y-r*.26,r*.86,sky)
  }
  function icon(id,x,y,s,paper,base){
    c.save();c.translate(x,y);c.scale(s,s)
    if(!id){
      dot(54,0,27,paper);dot(54,0,15,base)
      shape('M-64 -25H49Q49 45 -7 45Q-56 45 -64 -25',paper)
      shape('M-74 46H66L48 55H-59Z',paper)
      for(let i=-1;i<=1;i++){
        c.save();c.translate(25*i-6,0)
        shape('M0 -32Q-15 -42 -5 -53Q2 -59 -3 -70Q17 -62 5 -48Q-1 -40 7 -32Z',paper)
        c.restore()
      }
    }else if(id===1){
      for(let i=0;i<7;i++){
        c.rotate(2*PI/7);c.beginPath();c.ellipse(0,34,20,30,0,0,PI*2)
        c.fillStyle=paper;c.fill()
      }
      dot(0,0,26,'#ffad47');dot(-6,-6,12,'#ffd674')
    }else if(id===2){
      for(const [r,color] of [[65,'#1a2540'],[54,'#43506e'],[48,'#121e35'],[39,'#43506e'],[34,'#121e35'],[25,'#ffc54c'],[7,'#1a2540']])dot(0,0,r,color)
      shape('M-22 -22L-49 -38Q-33 -58 -7 -61L-7 -30Z M20 21L45 44L24 56L9 28Z','#9cdad882')
    }else{
      moon(-8,-10,51,paper,base)
      shape('M28 -38L31 -25L44 -22L31 -19L28 -6L25 -19L12 -22L25 -25Z',paper)
      for(let j=0;j<2;j++){
        c.translate(0,12);shape('M-77 32Q-60 20 -43 32T-7 32T29 32T65 32L65 37Q50 27 30 37T-6 37T-42 37T-77 37Z',paper)
      }
    }
    c.restore()
  }
  shops.forEach(({cloth,stripe:ed,title,trim},i)=>{
    const color=hex(cloth),border=hex(ed),darkInk=hex(trim),paper='#fff6c7'
    tile('blade'+i,512*i,0,512,384,(w,h)=>{
      rect(0,0,w,h,color)
      rect(0,0,w,244,gradient(0,0,0,244,[darkInk+'37',color,color,color]))
      halo(232,86,220,'#fffeb23d')
      icon(i,256,127,1.47,paper,color)
      rect(0,237,w,147,darkInk)
      rect(0,239,w,6,border)
      letters(title,30,317,452,91,'#0f1731')
      letters(title,28,312,452,91,paper)
      for(let j=0;j<3;j++){
        const r=6+(j%2)*5
        dot(48+j*26,122,r,paper);dot(464-j*26,122,r,paper)
      }
    })
    tile('title'+i,512*i,384,512,100,(w,h)=>{
      rect(0,0,w,h,'#141f39')
      letters(title,51,52,410,69,'#ffecb4')
      for(const x of [28,484])dot(x,50,7,border)
      rect(0,4,w,4,border);rect(0,92,w,4,border)
    })
    tile('mural'+i,512*i,484,512,488,(w,h)=>{
      rect(0,0,w,h,darkInk)
      dot(256,228,202,border);dot(256,228,190,color)
      icon(i,256,224,2.18,paper,color)
      rect(0,390,w,99,'#161c34')
      letters(title,52,438,408,64,paper)
      for(let j=0;j<31;j++)rect((j*237)%506,j*17,46,2,'#49243b28')
    })
    tile('room'+i,(i%2)*1024,972+Math.floor(i/2)*300,1024,300,(w,h)=>{
      rect(0,0,w,h,gradient(0,0,0,h,['#73364a','#e37957','#ffb360','#e88444','#672638']))
      for(let j=0;j<82;j++)rect(1+(j*323)%w,(j*47)%h,29,4,'#61254516')
      for(let j=0;j<4;j++){
        const x=19+j*251
        rect(x,32,231,221,'#66233474')
        rect(x+8,42,215,197,j%2?'#e67643':'#f99950')
        if((j+i)%3===1){
          rect(x+19,43,190,185,darkInk)
          dot(x+115,128,64,color)
          icon(i,x+113,132,.8,paper,color)
          stripe(x+24,211,x+200,211,6,border)
        }else{
          for(let a=0;a<3;a++){
            const y=97+a*61
            rect(x-2,y,235,12,'#813a40')
            rect(x-2,y,235,3,'#ffd47b')
            for(let b=0;b<8;b++){
              const u=x+14+b*26
              const high=24+((b*59+a*17+i*43)%21)
              const glass=['#742939','#fff0ab',darkInk,'#315360'][(b+a*j+i)%4]
              rect(u,y-high,19,high,glass)
              if(i===3||i===0)rect(u+5,y-high-7,8,8,glass)
              rect(u+1,y-high*.65,17,8,border);rect(u+1,y-high,3,high,'#fffad75e')
            }
          }
        }
      }
      halo(207,124,233,'#ffeaae9f');halo(696,101,265,'#ffecadac')
      rect(0,0,w,24,'#63243988');rect(0,245,w,60,'#61344486')
    })
  })
  for(let i=0;i<8;i++)tile('pane'+i,i*256,1572,256,428,(w,h)=>{
    const lit=i<6
    rect(0,0,w,h,gradient(0,0,45,h,lit?['#9c4242','#ffd276','#ffedac','#ffa547','#a94842']:['#101b35','#33506d','#212b51']))
    if(lit){
      halo(135,125,148,'#fff3b589')
      if(i%3!==1){
        shape('M0 0H80Q74 133 29 245Q32 310 65 428H0Z',i%2?'#9d4142':'#b8584c')
        shape('M256 0H177Q170 128 219 230Q217 314 166 428H256Z',i%2?'#bb5748':'#853948')
        stripe(8,229,37,236,8,'#ffc562');stripe(215,227,253,223,8,'#ffc562')
      }else{
        for(let j=0;j<8;j++)rect(0,j*14,256,10,'#9f4d4b')
        rect(171,288,6,108,'#773440')
        shape('M125 299L147 251H205L225 299Z','#78324f')
      }
      if(i%2)for(let j=0;j<5;j++)rect(45+22*j,346-(j*29)%52,16,95,'#773445')
    }
    shape('M0 0H100L3 358ZM194 0H224L109 428H78Z','#fff6e52a')
    rect(0,0,w,29,'#070c2c46')
  })
  const texture=new T.CanvasTexture(canvas)
  texture.colorSpace=T.SRGBColorSpace
  texture.anisotropy=4
  return {texture,areas}
}

// Batch by finish and by house. Nothing in the per-frame loop rebuilds geometry.
// Vertices are transformed into a common local frame while the house is built.
function batch(material){
  const verts=[],normals=[],tints=[],uv=[],indices=[]
  return {
    vert(x,y,z,nx,ny,nz,color,a=0,b=0,light=1){
      const col=paint(color)
      verts.push(x,y,z);normals.push(nx,ny,nz)
      tints.push(light*col.r,light*col.g,light*col.b);uv.push(a,b)
    },
    size(){return verts.length/3},
    square(a,b,c,d){indices.push(a,b,d,b,c,d)},
    mesh(){
      const g=new T.BufferGeometry()
      g.setIndex(indices)
      for(const [k,a,size] of [['position',verts,3],['normal',normals,3],['color',tints,3],['uv',uv,2]])g.setAttribute(k,new T.Float32BufferAttribute(a,size))
      return new T.Mesh(g,material)
    }
  }
}
function tools(materials,areas){
  const [wall,light,art,sheen]=materials.map(batch)
  let X=0,Z=0,C=1,S=0
  function align(x,z,yaw=0){
    X=x;Z=z;C=Math.cos(yaw);S=Math.sin(yaw)
  }
  function vertex(b,x,y,z,nx,ny,nz,color,u,v,k=1){
    b.vert(X+C*x+S*z,y,Z+C*z-S*x,C*nx+S*nz,ny,C*nz-S*nx,color,u,v,k)
  }
  function quad(b,color,a,d,e,f,nx,ny,nz,k=1){
    const v=b.size()
    for(const [x,y,z] of [a,d,e,f])vertex(b,x,y,z,nx,ny,nz,color,0,0,k)
    b.square(v,v+1,v+2,v+3)
  }
  function box(color,x,y,z,w,h,d,b=wall) {
    const l=x-w/2,r=x+w/2,t=y+h/2,o=y-h/2,F=z+d/2,B=z-d/2
    quad(b,color,[l,o,F],[r,o,F],[r,t,F],[l,t,F],0,0,1)
    quad(b,color,[r,o,B],[l,o,B],[l,t,B],[r,t,B],0,0,-1)
    quad(b,color,[l,t,F],[r,t,F],[r,t,B],[l,t,B],0,1,0)
    quad(b,color,[l,o,B],[r,o,B],[r,o,F],[l,o,F],0,-1,0,.77)
    quad(b,color,[l,o,B],[l,o,F],[l,t,F],[l,t,B],-1,0,0)
    quad(b,color,[r,o,F],[r,o,B],[r,t,B],[r,t,F],1,0,0)
  }
  function plate(name,x,y,z,w,h,flip=false){
    const [l,v,du,dv]=areas[name],u=flip?-1:1,n=art.size()
    for(const [a,b] of [[0,0],[1,0],[1,1],[0,1]])vertex(art,x+u*(a-.5)*w,y+(b-.5)*h,z,0,0,u,0xffffff,l+a*du,v+b*dv)
    art.square(n,n+1,n+2,n+3)
  }
  // The floors use a continuous, smoothly shaded fillet around all four corners.
  function stone(color,x,y,z,w,h,d,r,b=wall){
    r=min(r,w*.499,d*.499)
    const pts=[]
    for(let i=0;i<4;i++){
      const ox=x+(i<2?1:-1)*(w/2-r),oz=z+(i===0||i===3?1:-1)*(d/2-r)
      for(let j=0;j<=6;j++){
        const a=(i+j/6)*PI/2,nx=sin(a),nz=cos(a)
        pts.push([ox+r*nx,oz+r*nz,nx,nz])
      }
    }
    const n=b.size(),N=pts.length,top=y+h/2,bottom=y-h/2
    for(const [x,z,nx,nz] of pts) {
      vertex(b,x,bottom,z,nx,0,nz,color,0,0,.87)
      vertex(b,x,top,z,nx,0,nz,color)
    }
    for(let i=0;i<N;i++){
      const a=n+2*i,j=n+2*((i+1)%N)
      b.square(a,j,j+1,a+1)
    }
    for(const u of [-1,1]){
      const m=b.size(),y=u===1?top:bottom
      vertex(b,x,y,z,0,u,0,color)
      for(let i=0;i<N;i++){
        const [a,d]=pts[u===1?i:N-1-i]
        vertex(b,a,y,d,0,u,0,color)
      }
      for(let i=0;i<N;i+=2)b.square(m,m+1+i,m+1+(i+1)%N,m+1+(i+2)%N)
    }
  }
  function post(color,x,y,z,r,h,b=wall){
    const n=b.size()
    for(let i=0;i<10;i++){
      const a=i*PI/5,u=sin(a),v=cos(a)
      for(const dy of [-h/2,h/2])vertex(b,x+u*r,y+dy,z+v*r,u,0,v,color)
    }
    for(let i=0;i<10;i++){
      const a=n+2*i,j=n+2*((i+1)%10)
      b.square(a,j,j+1,a+1)
    }
    const m=b.size()
    vertex(b,x,y+h*.5,z,0,1,0,color)
    for(let i=0;i<10;i++){
      const a=i*PI/5
      vertex(b,x+sin(a)*r,y+h*.5,z+cos(a)*r,0,1,0,color)
    }
    for(let i=0;i<10;i+=2)b.square(m,m+i+1,m+i+2,m+1+(i+2)%10)
  }
  function ring(color,x,y,z,r,b=wall,open=0,segments=20){
    const v=b.size()
    for(let i=0;i<segments;i++){
      const a=i*PI*2/segments
      for(const k of [open,r])vertex(b,x+cos(a)*k,y+sin(a)*k,z,0,0,1,color)
    }
    for(let i=0;i<segments;i++){
      const a=v+2*i,j=v+2*((i+1)%segments)
      b.square(a,a+1,j+1,j)
    }
  }
  function pane(color,x,y,z,w,h,b=light){
    const l=x-w/2,r=x+w/2,t=y+h/2,o=y-h/2
    quad(b,color,[l,o,z],[r,o,z],[r,t,z],[l,t,z],0,0,1)
  }
  function band(color,x0,y0,x1,y1,z,width,b=wall){
    const k=width/(2*Math.hypot(y1-y0,x1-x0))
    const dx=(y0-y1)*k,dy=(x1-x0)*k
    quad(b,color,[x0-dx,y0-dy,z],[x1-dx,y1-dy,z],[x1+dx,y1+dy,z],[x0+dx,y0+dy,z],0,0,1)
  }
  function finish(root) {
    for(const b of [wall,light,art,sheen])if(b.size())root.add(b.mesh())
  }
  return {align,vertex,box,plate,quad,stone,post,ring,pane,band,finish,wall,light,sheen}
}

function canopy(g,s,w,center=0,level=0,projection=33) {
  const {vertex,box,wall,light,quad}=g
  const panels=max(5,2*round(w/36)+1)
  const pitch=w/panels, steps=10,rows=12
  const lip=level+73,H=20
  // Sailcloth runs smoothly from the wall batten to a turned eave. The
  // stripe changes exactly on a shared crease, never on two overlapping faces.
  function fabric(b,i,j,color){
    const u=i/steps,x=center-w*.5+u*pitch,roll=u*PI*2
    const fold=.46*(1-cos(roll))
    const a=PI*.5*min(j,rows)/rows
    const h=lip+H*cos(a)
    const z=3+projection*sin(a)
    const nx=-PI/pitch*sin(roll),ny=projection*cos(a),nz=H*sin(a)
    const length=Math.hypot(ny,nz),scale=1/Math.hypot(1,nx)
    const scallop=sin(PI*(i%steps)/steps)
    const end=j>rows
    vertex(b,x,end?lip-5.1-4.7*scallop:h+fold*ny/length,
      z+(end?fold+.3:fold*nz/length),nx*scale,ny/length*scale,nz/length*scale,
      color,0,0,(end?.71:1)*(.86+fold*.23))
  }
  for(let section=0;section<panels;section++){
    const color=section%2?s.stripe:s.cloth
    const n=wall.size()
    for(let j=0;j<=rows+1;j++)for(let i=0;i<=steps;i++){
      fabric(wall,i+section*steps,j,color)
      if(i&&j){
        const r=n+j*(steps+1)+i
        wall.square(r-1,r,r-steps-1,r-steps-2)
      }
    }
    const start=wall.size()
    for(let i=0;i<=steps;i++){
      const a=i/steps,x=center-w*.5+(section+a)*pitch
      const y=lip-5.1-4.7*sin(PI*a),z=3.78+projection-.46*cos(a*2*PI)
      vertex(wall,x,y,z+.15,0,0,1,s.stripe)
      vertex(wall,x,y+.81,z+.15,0,0,1,s.stripe)
      const r=start+i*2
      if(i)wall.square(r-2,r,r+1,r-1)
    }
    if(section%2===0)box(milk,center-w*.5+(section+.5)*pitch,lip-1,projection-4,3,1.6,2,light)
  }
  for(const sign of [-1,1]){
    const x=center+sign*w/2
    for(let i=0;i<rows;i++){
      const a=PI*.5*i/rows,b=PI*.5*(i+1)/rows
      const z=3+projection*sin(a),z2=3+projection*sin(b)
      quad(wall,s.cloth,[x,lip-3,z],[x,lip-3,z2],[x,lip+H*cos(b),z2],[x,lip+H*cos(a),z],sign,0,0,.82)
    }
  }
  box(s.trim,center,lip-1,projection-.15,w,2.95,2)
}
function counter(g,s,id,x,w) {
  const {box,wall,light,ring,post,stone,band}=g
  box(0x8f4340,x,21,-10,w,14,15)
  box(gold,x,28.3,-10,w+2,2.4,17,light)
  box(night,x,26,-1,w+2,1.8,2.4)
  for(let j=-1;j<=1;j++){
    const u=x+j*w*.32
    if(id===0){
      // Porcelain with a dark rim and a curved handle.
      stone(milk,u,31,-8,25,2,13,6)
      post(0xffe2a0,u,37,-8,7.8,11,light)
      post(s.trim,u,42,-8,8.6,1.7)
      post(0x5a2630,u,42.92,-8,7.21,.3)
      ring(milk,u+8,37,-8,4.5,light,2.47)
      band(ruby,u-4,33,u-3,41,.01,1.6)
      band(ruby,u-1,33,u,41,.01,1.6)
    }else if(id===1){
      // A florist's folded papers, porcelain vases and ribbons.
      const h=17-j*3
      post(j===0?glass:milk,u,32+h*.24,-9,7.1,h*.69)
      post(j===0?glass:milk,u,34+h*.67,-9,3.8,h*.58)
      post(s.trim,u,33+h*.93,-9,4.77,2)
      ring(ruby,u,34+h*.21,-1.6,2.8,wall)
      for(let k=-1;k<=1;k++){
        band(k===0?milk:0xff6765,u,34+h*.95,u+9*k,48+h*.66,-8,4,light)
      }
    }else if(id===2){
      const c=[0xe96452,0x20b4a3,0xffab48][j+1]
      box(c,u,42,-7,25,25,3,light)
      ring(night,u+3,44,-4.5,11.68,light)
      ring(0x53406c,u+3,44,-4,8.71,light,7.61)
      ring(gold,u+3,44,-3.6,4.6,light)
      ring(night,u+3,44,-3,1.21,light)
      band(milk,u-13,39,u+1,30,-3.1,3,light)
    }else{
      for(const k of [-1,1]){
        const h=16+k*j*5
        post(0x3f4750,u+k*6,30+h*.5,-8,4.92,h)
        post(j===0?milk:gold,u+k*6,30+h*.5,-8,5.15,h*.41,light)
        post(0x253c57,u+k*6,33+h,-8,2.56,7)
        post(0xa75043,u+k*6,37+h,-8,3.21,2.72)
      }
    }
  }
}
function store(g,s,id,w){
  const {box,plate,stone,light,post,band,ring,pane,sheen}=g
  const L=-w*.5+12,R=w*.5-12,door=.15*w
  const mid=(L+door-4)/2,width=door-4-L
  // Rear counter, door reveals and ceiling sit well behind the threshold.
  plate('room'+id,0,46,-29.4,w-17,87)
  box(s.trim,0,88,-10,w-11,10,39)
  box(night,0,8,-6,w-18,10,22)
  box(s.trim,mid,12,-1,width,19,10)
  counter(g,s,id,mid,width-6)
  for(let i=0;i<=4;i++){
    const x=L+width*i/4
    box(night,x,51,3,3,64,4)
    box(s.trim,x,53,5,1.17,58,1.1)
    if(i<4){
      band(milk,x+4,24,x+width*.14,67,4.1,5.6,sheen)
      band(milk,x+9,31,x+width*.14+4,70,4.2,1.1,sheen)
    }
  }
  box(iron,mid,59,3,width,2.1,4.5)
  box(night,mid,19,3,width,3.4,7.5)
  box(gold,mid,20.7,5.8,width,.96,2,light)
  box(s.high,mid,7.6,3.4,width,2.12,3)
  for(let j=0;j<4;j++){
    const x=L+width*(j+.5)/4
    box(0x301f37,x,12.33,4.6,width/4-5,6.5,1)
    box(s.trim,x,12.33,5.3,width/4-7,4.5,1)
  }
  const leaf=(R-door)/2
  for(let i=0;i<2;i++){
    const x=door+leaf*(i+.5)
    box(s.trim,x,16,-2,leaf-1,27,4)
    box(night,x,16,.1,leaf-7,15,2)
    box(s.wall,x,16,1.4,leaf-10,12.5,1)
    box(0xffba62,x,55,-14,leaf-2,59,2,light)
    box(s.trim,x,62,-2,leaf,2.4,5)
    box(night,x,51,-1,1.25,47,2.6)
    band(milk,x-11,31,x+5,74,0,4,sheen)
  }
  for(let i=0;i<=2;i++)box(i===1?s.trim:night,door+leaf*i,44,-2,4,86,7)
  for(const a of [-1,1]){
    post(gold,door+leaf+a*5.1,34,3,1.26,13,light)
    box(toast,door+leaf+a*5.1,38,1,3,2.5,5)
  }
  stone(iron,door+leaf,1,4,leaf*2+12,5,23,4)
  stone(0x8f6a72,door+leaf,4,3,leaf*2+6,3,15,3)
  box(gold,door+leaf,5.5,10,leaf*2+4,.65,1,light)
  for(const x of [L-6,door-2,R+6]){
    stone(s.trim,x,45,-13,12,92,36,3.5)
    post(night,x,43,5,5.21,83)
    post(s.wall,x-1,46,7,3.52,68)
    for(const h of [9,14,67,71])post(h%2?gold:s.trim,x,h,5,6,2.77)
  }
  box(night,0,101,0,w-2,34,10)
  box(s.trim,0,105,4.3,w-4,25,4.5)
  plate('title'+id,0,104,7.02,132,24)
  for(const sign of [-1,1]){
    const x=sign*(w+135)*.25
    pane(s.stripe,x,104,7,(w-170)/2,1.5)
    ring(gold,sign*(w/2-11),104,7,2.68,light)
  }
  canopy(g,s,w-11,0,0,id<2?20:28)
}
function floors(g,s,id,w,h,main=false,side=0){
  const {box,plate,pane,ring,post,light,band}=g
  const count=max(2,Math.floor((w-6)/55))
  const pitch=(w-18)/count
  const tall=h>260
  const lower=main?139:35
  const rows=main?(tall?2:1):(tall?4:3)
  for(let j=0;j<rows;j++){
    const start=main?lower+j*68:lower+j*62
    const columns=side&&j<2?0:count
    for(let i=0;i<columns;i++){
      const x=(i-(count-1)*.5)*pitch
    const day=(i*3+id*3+side*2+j*11+18)%8
      const wide=min(pitch-12,main?36:31),half=wide/2
      const H=main?45:39,y=start+H*.5
      box(night,x,y,1.1,wide+7,H+7,3.4)
      box(s.shade,x,y,2.4,wide+4,H+5,2.8)
      plate('pane'+day,x,y,4.01,wide,H)
      for(const sign of [-1,1]){
        box(iron,x+sign*(half+.5),y,4.5,2.4,H+2.1,2.24)
        if(main&&day<6)box(s.high,x+sign*(half+2.6),y+3,3,1.21,H-2,1.42)
      }
      box(night,x,y,4.3,2.2,H,2.52)
      box(iron,x,y+3.1,4.35,wide,2.3,2.75)
      box(night,x,start-3.6,4.75,wide+12,4.94,9.78)
      box(main?s.high:iron,x,start-.8,4.88,wide+11,2.38,9.7)
      box(main?s.trim:iron,x,start+H+3.4,3,wide+10,4.7,6.4)
      if(main){
        box(s.high,x,start+H+6,3.1,wide+12,1,7.26)
        box(gold,x,start+H+4.6,5.92,5.47,5.78,3.8)
      }
    }
  }
  if(side){
    const width=min(89,w*.58)
    box(s.trim,0,77,1.8,width+7,width+7,3)
    plate('mural'+id,0,77,3.51,width,width)
    for(let i=-1;i<=1;i++)box(s.high,i*width*.41,74-width*.5,2.1,5,8,3)
    box(night,0,10,1,w-14,15,3.14)
  }
  if(!main)return
  // A cast iron balcony. A single buried rail holds all its small arches.
  const rail=w-27
  box(night,0,127,8,rail,6,22)
  box(s.high,0,130,8.3,rail+1,2.1,22.5)
  for(let i=-1;i<=1;i+=2){
    box(iron,rail*.5*i,151,9,2.8,2.6,18)
    post(gold,rail*.5*i,143,17,1.88,22)
  }
  box(iron,0,151,17.64,rail,3.38,3.03)
  box(gold,0,152.28,18,rail,1.17,2.67)
  box(iron,0,134,17.6,rail,2.1,2.36)
  const N=Math.ceil(rail/15)
  for(let i=1;i<N;i++){
    const x=rail*(i/N-.5)
    post(night,x,141.8,17.6,1.24,19.8)
    if(!(i%2))ring(s.trim,x,142,18,4.9,g.wall,3.4,12)
  }
  for(let i=0;i<6;i++){
    const x=rail*(i/5-.5)*.93
    box(night,x,121,8.1,4,8.6,13)
    pane(s.stripe,x,120,14.71,3,2.25)
  }
}
function blade(g,s,id,u) {
  const {box,post,ring,pane,plate,align,light,band}=g
  align(u,53,PI/2)
  box(night,7,161,0,100,4.8,6)
  for(const k of [-1,1]) {
    post(iron,k*25,153,0,1.81,15)
    post(gold,k*25,155,0,2.11,3)
    box(gold,7,162,3*k,100,1.62,1)
    band(iron,52,137,28,161,1.7*k,5.51)
  }
  box(night,0,124,0,73,53,7.4)
  box(night,0,124,0,69,57,7.47)
  for(const side of [1,-1]){
    align(u,53,side*PI/2)
    box(s.stripe,0,124,4,68,51,1.65,light)
    plate('blade'+id,0,124,5.1,64,47.2)
    for(const x of [-33,33])for(const y of [99.7,148.3]){
      ring(night,x,y,5.17,1.14,light)
      ring(gold,x-.22,y+.19,5.28,.65,light)
    }
    pane(night,0,97.1,4,48,5.2)
    for(let j=0;j<4;j++)pane(toast,(j-1.5)*10,97.1,4.19,5.7,2.7)
  }
}
function house(b,materials,areas){
  const id=b.id,s=shops[id],root=new T.Group()
  const g=tools(materials,areas)
  const {stone,box,post,align,band}=g
  const w=b.b-b.t,d=b.r-b.l,h=b.h||[295,238,242,305][id]
  const direction=id%2?-1:1
  root.name='Wick Lane · '+s.title
  root.position.set(direction===1?b.r:b.l,0,(b.t+b.b)/2)
  root.rotation.y=direction*PI/2
  stone(s.wall,0,(89+h)/2,-d*.5,w,h-89,d,9)
  stone(s.shade,0,43,-d*.5-15.3,w,92,d-30.6,9)
  stone(night,0,5,-d*.5-12.5,w+3,12,d-24,8)
  for(const [y,p,trim,rise] of [
    [90,1.23,s.trim,4],[116,3.8,s.shade,5],[119,4.22,s.high,2],
    [h-20,1.22,s.shade,3.1],[h-11,3.66,iron,11],
    [h-5,5.5,night,7],[h-.21,6.18,s.high,3.12],[h+2,4.2,night,3.1]
  ])stone(trim,0,y,-d/2,w+p*2,rise,d+p*2,10+p)
  for(let i=1;i<Math.floor(w/14);i++)
    box(s.trim,-w/2+14*i,h-15,2.6,5,8.2,4.4)
  for(const side of [-1,1]){
    post(s.shade,(w/2-6)*side,(h+121)/2,-.6,3.88,h-124)
    post(s.high,(w/2-6)*side,(h+121)/2,1.96,1.36,h-124)
  }
  store(g,s,id,w)
  floors(g,s,id,w,h,true)
  // Attic, parapet, chimney cowls and a maritime burgee above Pier 6.
  if(id===3){
    post(night,w*.28,h+18,-14,2.62,49)
    band(s.cloth,w*.28,h+35,w*.28+23,h+29,-14,13,g.light)
    band(s.stripe,w*.28,h+37,w*.28+19,h+31,-13.86,2,g.light)
  }else{
    const u=w*(id===1?-.31:.31)
    stone(s.trim,u,h+11,-20,22,24,19,2.4)
    stone(night,u,h+25,-20,27,5.6,23,2.8)
    stone(s.high,u,h+28,-20,27,1.8,23,2.7)
  }
  stone(s.shade,-23,h+9,-d*.53,w*.4,17,d*.46,10)
  stone(iron,-23,h+20,-d*.53,w*.44,8,d*.54,13)
  for(const side of [-1,1]){
    align(side*w/2,-d*.5,side*PI/2)
    floors(g,s,id,d,h,false,side)
  }
  align(0,-d,PI)
  floors(g,s,id,w,h)
  const u=.28*w*direction
  blade(g,s,id,u)
  g.finish(root)
  const pin=new T.Mesh(new T.BoxGeometry(1,2.69,5.7),materials[1].clone())
  pin.material.vertexColors=false
  pin.material.color.setHex(milk)
  pin.position.set(u,97.2,53)
  pin.scale.x=9.12
  root.add(pin)
  return {root,pin}
}

export function makeWick(scene){
  const built=new Map()
  let materials,areas
  function update(lens,env,visible){
    for(const {root} of built.values())root.visible=false
    for(const b of visible){
      if(!Number.isInteger(b.id)||b.id<0||b.id>3)continue
      if(!materials){
        const sheet=artwork()
        areas=sheet.areas
        const base={vertexColors:true,side:T.DoubleSide}
        materials=[
          new T.MeshStandardMaterial({...base,roughness:.74}),
          new T.MeshBasicMaterial(base),
          new T.MeshBasicMaterial({...base,map:sheet.texture}),
          new T.MeshBasicMaterial({...base,transparent:true,opacity:.19,depthWrite:false})
        ]
      }
      if(!built.has(b.id)){
        const item=house(b,materials,areas)
        built.set(b.id,item)
        scene.add(item.root)
      }
      const {root,pin}=built.get(b.id)
      root.visible=true
      const phase=env.reduced?0:(Math.floor(env.beat||0)%4+4)%4
      pin.position.z=53+(phase-1.5)*10
    }
  }
  return {update}
}
