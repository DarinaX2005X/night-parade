// Project street geometry in the same coordinates as the walkers' feet.
// Up is +Z. The river plane sits twenty-two units below the deck.
import {roads} from './map.mjs'
import {districts,districtAt,outerRoads} from './districts.mjs'
const tau=2*Math.PI, ink='#101629', night='#182542', deep='#0a1729',
  gold='#ffb547', ivory='#ffe6a7', mint='#7be5c4'
const materials={
  moon:['#376e91','#c7e5ff','#92becc'],
  glass:['#2e5663','#7de8cd','#78ccb1'],
  rail:['#404e6a','#efaa54','#91abcc'],
  ferry:['#294b63','#71d1e5','#66b9c7'],
  salt:['#544960','#ffae76','#f7a380'],
  rain:['#48435e','#ef9571','#cb777c'],
  rope:['#544253','#f8bf6a','#dea66d']
}
const north=529,south=819,water=-22
const spans=[
  [-282,-188,0],[304,576,1],
  ...outerRoads.filter(r=>r[1]<north&&r[3]>south).map(([a,,b])=>[a-14,b+14,2])
]
const ways=roads.filter((_,i)=>i!==1&&i!==2).map(r=>{
  const [l,t,u,b]=r
  const d=districtAt((l+u)/2,(t+b)/2)
  return {l,t,u,b,colors:materials[d.id],id:d.id}
})
const lamps=[
  [-161,1530,gold],[163,1340,gold],[-160,1165,gold],
  [163,1704,'#fa9754'],[-166,1797,'#e98a4b'],[186,1390,mint],
  [-559,1185,gold],[700,1450,gold],[-112,820,gold],[208,820,gold],
  [-555,844,'#ec8655'],[690,844,gold],[-548,481,gold],[690,479,gold]
]
for(const d of districts)for(const s of [-1,1]){
  lamps.push([d.x+s*(d.id==='moon'?318:344),d.y+45,materials[d.id][1]])
}
function noise(u,v){
  let n=Math.imul(u,242123873)^Math.imul(v,658938983)
  n=Math.imul(n^n>>>15,157436677)
  return ((n^n>>>16)>>>0)/4294967296
}
function grad(c,x,y,u,v,...colors){
  const g=c.createLinearGradient(x,y,u,v)
  for(let i=0;i<colors.length;i++)g.addColorStop(i/(colors.length-1),colors[i])
  return g
}
function painter(c,lens){
  const {w,h,x,y,forward,right,focal,height,horizon,far}=lens
  const cut=height*focal/(h-horizon)*.81
  const fov=(w*.5+16)/focal
  const scale=Math.sqrt(fov*fov+1)
  function distance(u,v){return (u-x)*forward.x+(v-y)*forward.y}
  function visible(u,v,r,limit=far){
    const d=distance(u,v)
    return d+r>cut&&d-r<limit&&Math.abs((u-x)*right.x+(v-y)*right.y)<d*fov+r*scale
  }
  function bounds(limit){
    const a=x+forward.x*cut,b=y+forward.y*cut
    const u=x+forward.x*limit,v=y+forward.y*limit
    const dx=Math.abs(right.x*fov),dy=Math.abs(right.y*fov)
    return [Math.min(a-dx*cut,u-dx*limit),Math.min(b-dy*cut,v-dy*limit),
      Math.max(a+dx*cut,u+dx*limit),Math.max(b+dy*cut,v+dy*limit)]
  }
  // Clip near-plane intersections in world space before perspective division.
  function path(p,z=0){
    let i=p.length-2,a=p[i],b=p[i+1],d=distance(a,b)
    let first=true
    for(i=0;i<p.length;i+=2) {
      const u=p[i],v=p[i+1],q=distance(u,v)
      if((q<cut)!==(d<cut)){
        const t=(cut-d)/(q-d),k=focal/cut
        const px=w*.5+((a+t*(u-a)-x)*right.x+(b+t*(v-b)-y)*right.y)*k
        const py=horizon+(height-z)*k
        if(first)c.moveTo(px,py)
        else c.lineTo(px,py)
        first=false
      }
      if(q>=cut){
        const k=focal/q,px=w*.5+((u-x)*right.x+(v-y)*right.y)*k
        const py=horizon+(height-z)*k
        if(first)c.moveTo(px,py)
        else c.lineTo(px,py)
        first=false
      }
      a=u;b=v;d=q
    }
    if(!first)c.closePath()
  }
  function fill(color){c.fillStyle=color;c.fill()}
  function poly(color,p,z=0){c.beginPath();path(p,z);fill(color)}
  function box(a,b,u,v,z=0){path([a,b,u,b,u,v,a,v],z)}
  function rect(color,a,b,u,v,z=0){c.beginPath();box(a,b,u,v,z);fill(color)}
  function arc(x,y,r,s,n,start=0,end=tau) {
    const p=[]
    for(let j=0;j<=n;j++){
      const a=start+(end-start)*j/n
      p.push(x+Math.cos(a)*r,y+Math.sin(a)*s)
    }
    return p
  }
  function oval(color,x,y,r,s,z=0,n=32){poly(color,arc(x,y,r,s,n),z)}
  function ring(color,x,y,r,s,thick,z=0,start=0,end=tau){
    poly(color,arc(x,y,r,s,48,start,end).concat(arc(x,y,r-thick,s-thick,48,end,start)),z)
  }
  function pool(x,y,r,col,z=0,ratio=.85){
    if(!visible(x,y,r,1080))return
    const count=distance(x,y)>580||r<65?6:20
    for(let j=0;j<count;j++){
      const u=r*(1-j*.96/count)
      oval(col+(count===6?'0b':j<6?'03':'07'),x,y,u,u*ratio,z,count===6?14:30)
    }
  }
  function wall(a,b,u,v,depth,color){
    let d=distance(a,b),q=distance(u,v)
    if(d<cut&&q<cut)return
    if(d<cut||q<cut){
      const t=(cut-d)/(q-d),tx=a+(u-a)*t,ty=b+(v-b)*t
      if(d<cut){a=tx;b=ty;d=cut}else{u=tx;v=ty;q=cut}
    }
    const k=focal/d,j=focal/q
    const px=w*.5+((a-x)*right.x+(b-y)*right.y)*k
    const ux=w*.5+((u-x)*right.x+(v-y)*right.y)*j
    c.beginPath();c.moveTo(px,horizon+height*k);c.lineTo(ux,horizon+height*j)
    c.lineTo(ux,horizon+(height+depth)*j);c.lineTo(px,horizon+(height+depth)*k)
    fill(color)
  }
  return {c,lens,visible,distance,bounds,fill,path,box,rect,poly,oval,ring,pool,wall}
}

function medallion(p,x,y,r,col){
  const {visible,oval,ring,poly}=p
  if(!visible(x,y,r,1490))return
  oval('#1224402e',x,y,r,r)
  ring(col+'88',x,y,r,r,2)
  ring(col+'60',x,y,r-6,r-6,1.5)
  for(let j=0;j<16;j++){
    const a=tau*j/16,u=Math.sin(a),v=Math.cos(a),h=j%2?.52:j%4?.73:.93
    const tipX=x+r*h*u,tipY=y+r*h*v
    poly('#0e233e75',[x,y,x+r*(.21*u-.06*v),y+r*(.21*v+.06*u),tipX,tipY])
    poly(col+'9a',[x,y,x+r*(.21*u+.06*v),y+r*(.21*v-.06*u),tipX,tipY])
  }
  oval('#20334a',x,y,r*.235,r*.235)
  ring(col+'88',x,y,r*.235,r*.235,1.5)
  oval(col+'c0',x,y,r*.146,r*.146)
  oval('#20334a',x+.06*r,y-.04*r,r*.135,r*.135)
}


// Paving details are stable in world coordinates. Batch every visible face of
// the same ink into one path, dropping small cuts before they become subpixel.
function flags(p,wet,seen){
  const {c,bounds,visible,distance,path,box,fill}=p
  const [l,t,u,b]=bounds(620)
  const list=[]
  for(let y=Math.floor(t/29)*29;y<b;y+=29){
    const lead=(y/29&1)*33
    for(let x=Math.floor(l/66)*66-lead;x<u;x+=66){
      if(!visible(x+33,y+14,37,620))continue
      for(const a of seen){
        if(x<a.u+46&&x>a.l-106&&y<a.b+46&&y>a.t-70){
          list.push(x,y,distance(x+33,y+14),noise(x,y))
          break
        }
      }
    }
  }
  const shades=['#0e24414b','#9ee6df30','#141c3519','#bddee813','#0e213455',
    wet?'#a2ebde52':'#91dad92b','#f9c46579']
  for(let j=0;j<shades.length;j++){
    c.beginPath()
    for(let i=0;i<list.length;i+=4){
      const x=list[i],y=list[i+1],d=list[i+2],n=list[i+3]
      if(j>1&&d>516)continue
      if(j===0){
        path([x,y,x+66,y,x+66,y+2,x+5,y+2,x+1.6,y+6,x+1.6,y+29,x,y+29])
      }else if(j===1&&n>.18){
        path([x+4,y+1.8,x+42+n*21,y+1.8,x+33,y+3,x+3,y+3.4])
      }else if(j===2&&n<.34||j===3&&n>.63){
        path([x+4,y+2,x+66,y+2,x+66,y+26,x+62,y+29,x+1,y+29,x+1,y+6])
      }else if(j===4&&n<.25){
        box(x+9,y+11,x+52-n*129,y+13)
        box(x+22,y+15,x+27,y+17)
      }else if(j===5&&n>.57){
        const a=x+29*n,v=y+11+(n-.57)*27
        path([a,v,a+31,v-2,a+27,v+1,a-8,v+1])
        box(a-8,v+3,a+11,v+4.3)
      }else if(j===6&&n>.95){
        path([x+18,y+7,x+24,y+9,x+21,y+14,x+15,y+17])
      }
    }
    fill(shades[j])
  }
}
function belowStreet(p){
  const {c,lens,bounds,visible,path,fill}=p
  const {w,h,horizon}=lens
  c.fillStyle=grad(c,0,horizon,0,h,night,'#23415b','#182942')
  c.fillRect(0,horizon,w,h-horizon)
  // Distant tidal basins sit between streets. A few long broken reflections
  // give the lower row of windows a contact plane without competing with feet.
  const [l,t,u,b]=bounds(1400)
  for(let j=0;j<2;j++){
    c.beginPath()
    for(let v=Math.floor(t/111)*111;v<b;v+=111){
      for(let a=Math.floor(l/128)*128;a<u;a+=128){
        if(!visible(a,v,148,1290))continue
        const x=a+noise(a,v)*66,y=v+noise(v,a)*71
        if(j===1){
          if(noise(a,v)<.71)continue
          path([x,y,x+20,y-4,x+24,y+35,x+1,y+37])
          path([x,y+47,x+18,y+43,x+11,y+58,x-2,y+57])
        }else path([x,y,x+113,y-6,x+83,y+6,x-21,y+13])
      }
    }
    fill(j?'#ffcc7a27':'#5cbbb729')
  }
}
function streets(p,wet){
  const {c,rect,poly,bounds,visible,pool}=p
  const [l,t,u,b]=bounds(p.lens.far)
  const seen=ways.filter(r=>r.l-74<u&&r.t-74<b&&r.u+74>l&&r.b+74>t)
  // Build sidewalks and both edges of the kerb around the union, so no
  // gold line cuts across a legitimate turn.
  for(const [d,col] of [[68,'#253d58'],[25,'#142538'],[21,'#64818b'],[16,'#192a40'],[13,'#ba9463'],[11,null]]){
    for(const a of seen)rect(col||a.colors[0],a.l-d,a.t-d,a.u+d,a.b+d)
  }
  flags(p,wet,seen)
  // Retain long perspective lines where individual cuts have become too
  // fine to resolve, particularly when facing the high end of Salt Road.
  c.beginPath()
  for(const a of seen){
    const wide=a.u-a.l>a.b-a.t
    const start=wide?a.l:a.t,end=wide?a.u:a.b
    const low=wide?a.t:a.l,high=wide?a.b:a.u
    if(end-start<618||high-low>302)continue
    for(let v=start+49;v<end;v+=97){
      const x=wide?v:(low+high)/2,y=wide?(low+high)/2:v
      const d=p.distance(x,y)
      if(d<550||!visible(x,y,158,1600))continue
      if(wide)p.box(v,low,v+4,high)
      else p.box(low,v,high,v+4)
    }
  }
  p.fill('#a2ddd536')
  for(const a of seen){
    if(a.id==='moon'||a.u-a.l>720&&a.b-a.t>320)continue
    const wide=a.u-a.l>a.b-a.t
    const q=wide?a.l:a.t,v=wide?a.u:a.b,slot=wide?a.t:a.l,other=wide?a.b:a.u
    if(a.id==='rail'){
      for(const s of [-1,1]){
        const pos=(slot+other)/2+s*37
        for(const [width,color] of [[4,'#15213a'],[1.7,'#85a8af']]){
          if(wide)rect(color,q,pos-width,v,pos+width)
          else rect(color,pos-width,q,pos+width,v)
        }
      }
    }
    for(let i=q+199;i<v;i+=447){
      if(wide)pool(i,slot,123,a.colors[1])
      else pool(slot,i,123,a.colors[1])
    }
  }
  for(const [x,y,r] of [[0,1492,111],[0,985,135],[530,1304,106],[-434,1262,85]]){
    medallion(p,x,y,r,'#9abbb5')
  }
  for(const s of [-1,1]){
    rect('#9ebcba80',s*135,1145,s*135+2,1398)
    rect('#9ebcba5e',s*140,1145,s*140+1,1398)
    for(const y of [1240,1609])for(const x of [-1,1]){
      const u=s*(y===1240?135:143),v=y+9*x
      poly('#d1c4889a',[u-6,v,u,v-14,u+6,v,u,v+14])
    }
  }
  for(const [x,y,col] of lamps){
    if(!visible(x,y,190,970))continue
    pool(x,y,133,col)
    const count=p.distance(x,y)>560?6:19
    for(let i=0;i<count;i++){
      const u=x+(noise(i,x)-.5)*101,v=y+noise(i,y)*127-36
      rect(col+(i%4===0?'77':'39'),u,v,u+noise(i,3)*29,v+1.9)
    }
    if(Math.abs(x)>=155)ovalBase(p,x,y)
  }
  for(const [x,y,col] of [[0,1264,ivory],[0,1553,ivory],[-235,869,ivory],[440,869,mint]]){
    if(!visible(x,y,50,996))continue
    for(let i=0;i<2;i++){
      const v=y+15*i
      poly(col+'a5',[x,v-11,x+23,v+7,x,v-3,x-23,v+7])
    }
  }
}
function ovalBase(p,x,y){
  p.oval('#10162968',x,y,17,13)
  p.poly('#08133343',[x-3,y,x+5,y,x+31,y+76,x+25,y+74])
}

function slipways(p,t){
  const {c,bounds,visible,pool,box,fill,wall,rect,poly}=p
  const [l,top,u,bottom]=bounds(p.lens.far*1.2)
  if(top>south+85||bottom<north-85)return
  const x0=Math.floor(l/75)*75-75,x1=Math.ceil(u/75)*75+75
  // Erase any pavement below the cut in the bank, then place the water at
  // its own height. The stone wall conceals the back seam of the channel.
  rect(deep,x0,north,x1,south)
  c.save();c.beginPath();box(x0,north,x1,south);c.clip()
  rect('#113b52',x0,north,x1,south,water)
  for(let j=0;j<3;j++){
    c.beginPath()
    for(let x=x0;x<=x1;x+=75){
      if(!visible(x,671,205,1110))continue
      const count=p.distance(x,671)>617?2:5
      for(let i=0;i<count;i++){
        const k=i*4+j,y=541+noise(k,x)*272
        const a=x+noise(x,k)*72+Math.sin(t*.85+k)*8
        const w=13+noise(x+7,k)*58
        pathWave(p,a,y,w,k)
      }
    }
    fill(['#4eabb638','#217080a8','#0c203262'][j])
  }
  // Strips of reflected light are anchored to their lamps. Only the lengths
  // and lateral displacement change as the wave crests pass underneath.
  for(const [x,col] of [[-480,gold],[-297,gold],[-171,gold],[73,ivory],[288,mint],[589,mint],[834,gold]]){
    if(!visible(x,677,188,1240))continue
    pool(x,665,68,col,water,2.2)
    const stride=p.distance(x,677)>580?3:1
    for(let band=0;band<2;band++){
      c.beginPath()
      for(let j=0;j<32;j+=stride){
        if((j%4===0)!==!!band)continue
        const a=x+(noise(x,j)-.5)*64+7*Math.sin(t+j*1.8)
        const y=535+j*8.3+Math.sin(j+2*t)*1.7
        box(a,y,a+9+noise(x-1,j)*29,y+3,water)
      }
      fill(col+(band?'a4':'59'))
    }
  }
  if(visible(59,685,143))p.oval('#051229ad',59,685,128,45,water)
  for(const y of [north,south]){
    wall(x0,y,x1,y,22,'#131d34')
    wall(x0,y,x1,y,7,'#46657c')
    for(let x=x0;x<x1;x+=75){
      if(visible(x,y,98,1380))wall(x,y,x+7,y,22,'#0c1729')
    }
  }
  for(const [a,b,k] of spans){
    if(!visible((a+b)*.5,677,270))continue
    for(const x of [a,b]){
      wall(x,north,x,south,22,ink)
      wall(x,north,x,south,7,k===0?'#ad5c43':'#277477')
    }
  }
  c.restore()
  for(const y of [north,south]){
    rect('#182336',x0,y-6,x1,y+6)
    rect('#65818d',x0,y-5,x1,y+2)
    rect('#b0cdc6',x0,y-4,x1,y-2)
  }
  for(const [a,b,k] of spans){
    if(!visible((a+b)*.5,677,270))continue
    const copper=k===0,color=copper?gold:k===1?mint:ivory
    const w=b-a,pitch=copper?14:18
    const detail=p.distance((a+b)/2,676)<743
    rect(deep,a,516,b,830)
    const step=detail?pitch:pitch*2
    for(let y=516;y<829;y+=step){
      const n=noise(a,y),v=Math.min(830,y+step-1)
      const shades=copper?['#8f4943','#a45647','#874743']:k===1?['#235f66','#236c70','#255d6b']:['#42556c','#4b6175','#344865']
      rect(shades[Math.floor(n*3)],a,y,b,v)
      if(!detail)continue
      rect(color+'65',a,y,b,y+1.7)
      rect('#161e3266',a+w*.56*n+9,y+6,a+w*.56*n+24,y+7.5)
    }
    if(detail){
      c.beginPath()
      for(let y=516;y<829;y+=step)for(const x of [a+11,b-11]){
        p.path([x-2,y+7,x,y+5,x+2,y+7,x,y+9])
      }
      fill(ink)
    }
    for(const x of [a,b-7]){
      rect(copper?'#713534':'#0e444e',x,516,x+7,830)
      rect(color,x+2,516,x+4,830)
      for(let y=518;y<=821;y+=copper?150:75){
        pool(x,y,59,color)
        poly('#10162954',[x,y-5,x+8,y,x+43,y+39,x+30,y+35])
      }
    }
    if(k===1)medallion(p,440,684,69,'#85bcb7')
    if(copper)for(let x=a+16;x<b-10;x+=14)rect(ivory,x,774,x+8,778)
  }
}
function pathWave(p,x,y,w,k){
  p.path([x,y,x+w,y-3,x+w*.73,y+1.4,x+4,y+4+k%3],water)
}


function aprons(p){
  for(const d of districts){
    const core=d.id==='moon',x=d.x,y=core?60:d.y-120
    if(!p.visible(x,y,438))continue
    const color=core?gold:materials[d.id][1],r=core?232.5:310,s=core?150:190
    for(const [w,a,col] of [[18,12,ink],[12,9,color],[8,6,ink],[0,0,core?'#864740':materials[d.id][0]]]){
      const points=[x-r-w,y]
      for(let j=0;j<=48;j++){
        const angle=j*Math.PI/48
        points.push(x+(r+w)*Math.cos(angle),y+(s+a)*Math.sin(angle))
      }
      p.poly(col,points)
    }
    for(let i=1;i<=9;i++){
      const w=Math.sqrt(1-(i/10)**2)*r,v=y+s*i/10
      p.rect('#2119325c',x-w,v,x+w,v+1.7)
    }
    p.ring(color+'cc',x,y,r-17,s-14,2,0,0,Math.PI)
    for(let j=0;j<24;j++){
      const a=(j+.5)*Math.PI/24
      p.oval(ivory,x+Math.cos(a)*(r+4),y+Math.sin(a)*(s+3),3.1,3.1,0,8)
    }
    p.pool(x,y+60,r*.82,color)
  }
}

function paint(c,lens,shift) {
  const {w,h,horizon}=lens
  c.save()
  c.beginPath();c.rect(0,horizon,w,h-horizon);c.clip()
  const p=painter(c,lens)
  belowStreet(p)
  streets(p,shift===1)
  slipways(p,0)
  aprons(p)
  const fog=grad(c,0,horizon,0,horizon+lens.height*lens.focal/535,
    night,'#182542a7','#1825424d','#17234418','#18254200')
  c.fillStyle=fog;c.fillRect(0,horizon,w,h-horizon)
  if(shift===2){
    c.fillStyle='#ffb67811';c.fillRect(0,horizon,w,h-horizon)
  }
  c.restore()
}

// A fixed-heading walk changes the projected ground by a homography. At any
// one screen height its source interval is exactly linear in X. Keep a modest
// border so a slight pan costs no repaint, then sample short horizontal runs.
// Uprights, footsteps and moving water are still projected every frame.
let frame, fallback, worker, busy=false, lastHeading, serial=0
function bake(lens,shift,canvas){
  const w=Math.ceil(lens.w*1.33),h=Math.ceil(lens.h*1.19)
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  paint(canvas.getContext('2d',{alpha:false}),{...lens,w,h},shift)
}
if(typeof WorkerGlobalScope!=='undefined' && self instanceof WorkerGlobalScope &&
   self.location.href===import.meta.url){
  const canvas=new OffscreenCanvas(1,1)
  self.onmessage=({data})=>{
    bake(data.lens,data.shift,canvas)
    const image=canvas.transferToImageBitmap()
    self.postMessage({...data,image},[image])
  }
}
function replace(next) {
  frame?.image.close?.()
  frame=next
  serial++
}
function queue(l,shift){
  if(worker===null||busy)return
  if(!worker){
    if(typeof Worker==='undefined'||typeof OffscreenCanvas==='undefined'){
      worker=null
      return
    }
    try{
      worker=new Worker(import.meta.url,{type:'module',name:'Bellwater paving'})
    }catch{worker=null;return}
    worker.onerror=()=>{
      worker?.terminate()
      worker=null;busy=false
    }
    worker.onmessage=({data})=>{
      busy=false
      if(data.serial!==serial||lastHeading!==data.lens.yaw)data.image.close()
      else replace(data)
    }
  }
  const {project,...lens}=l
  busy=true
  worker.postMessage({lens,shift,serial})
}

function reproject(c,l,shift) {
  const {x,y,w,h,height,horizon,focal,forward,right}=l
  const {lens:base,image}=frame
  const dx=(x-base.x)*right.x+(y-base.y)*right.y
  const dy=(x-base.x)*forward.x+(y-base.y)*forward.y
  const A=focal*height,B=base.focal*base.height,V=h-horizon
  const den=A+dy*V
  if(den<=0||dy>56||base.horizon+B*V/den>image.height-1||
    base.focal*(w*.5*height+Math.abs(dx)*V)/den>image.width*.5-1)return false
  if(Math.abs(dx)>10||dy>22||dy< -9)queue(l,shift)
  const density=c.getTransform().d||1
  const first=Math.ceil(horizon*density),end=Math.ceil(h*density)
  const overlap=(image.width-w)/2
  if(Math.abs(dx)+Math.abs(dy)<.001 && base.focal===focal){
    c.drawImage(image,overlap,horizon,w,V,0,horizon,w,V)
    return true
  }
  // Bound the lateral error at the edges during a strafe. Integer physical
  // destination rows avoid seams on non-integral device scale factors.
  const shear=(Math.abs(dx)+Math.abs(dy)*w/(2*focal))/height
  const rows=Math.max(1,Math.min(8,Math.round(density*.62/(shear+.01))))
  c.save();c.scale(1,1/density)
  let v0=first/density-horizon
  let from=base.horizon+B*v0/(A+dy*v0)
  for(let z=first;z<end;z+=rows){
    const step=Math.min(rows,end-z)
    const v1=(z+step)/density-horizon
    const v=(v0+v1)*.5
    const alpha=base.focal/(A+dy*v)
    const left=image.width*.5+alpha*(dx*v-w*.5*height)
    const to=base.horizon+B*v1/(A+dy*v1)
    c.drawImage(image,left,from,w*alpha*height,to-from,0,z,w,step)
    from=to;v0=v1
  }
  c.restore()
  return true
}

function shimmer(c,l,t) {
  if(Math.abs(l.y-675)>1540)return
  const p=painter(c,l)
  const [left,top,right,bottom]=p.bounds(1220)
  if(top>south||bottom<north)return
  const focus=l.x+l.forward.x*400
  // A glint projected at water level must still fall inside the opening at
  // street level. The distinction matters when looking down from a bank.
  const ratio=l.height/(l.height-water)
  for(let j=0;j<2;j++){
    c.beginPath()
    for(let x=Math.floor(left/90)*90;x<=right;x+=90){
      if(!p.visible(x,675,197,1180))continue
      for(let k=0;k<4;k++){
        const a=x+noise(x,k+j)*78+Math.sin(t*1.23+k+x)*7
        const b=546+noise(k*7+13*j,x)*249+Math.sin(t*1.2+x)*2
        const deckX=l.x+(a-l.x)*ratio,deckY=l.y+(b-l.y)*ratio
        if(deckY<north+4||deckY>south-7)continue
        if(spans.some(s=>deckX>s[0]-32&&deckX<s[1]+6))continue
        if(Math.abs(a-focus)>1420)continue
        const len=18+9*Math.cos(t*.94+k+x)
        p.box(a,b,a+len,b+2.3,water)
      }
    }
    p.fill(j?'#fcbd6669':'#81fbd979')
  }
}
export function ground(c,lens,env={}){
  const shift=env.shift||0
  const turning=lastHeading!==undefined && lastHeading!==lens.yaw
  lastHeading=lens.yaw
  if(turning){
    paint(c,lens,shift)
  }else if(!frame||frame.shift!==shift||frame.lens.w!==lens.w||
    frame.lens.h!==lens.h||frame.lens.yaw!==lens.yaw||!reproject(c,lens,shift)){
    fallback??=document.createElement('canvas')
    bake(lens,shift,fallback)
    replace({lens,image:fallback,shift})
    reproject(c,lens,shift)
  }
  shimmer(c,lens,env.reduced?0:env.t||0)
}
