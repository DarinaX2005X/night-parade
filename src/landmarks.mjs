// Architectural ornaments built once in local coordinates. Each queue entry
// is a continuous piece of scenery. Upright profiles use [across, height,
// depth toward the viewer] so an arch can lean and fold in real space.
import {districts} from './districts.mjs'

const ink='#0d172c',night='#172642',blue='#33466c',teal='#146367',jade='#238f82',
  mint='#8ce6bd',cream='#ffedbe',gold='#ffbd53',copper='#bd6441',red='#e94f35',
  wine='#72333d',deep='#271f38',iron='#455374',petrol='#143c4c'
const pi=Math.PI,tau=2*pi,cos=Math.cos,sin=Math.sin
const pieces=[]
function curve(n,fn){return Array.from({length:n+1},(_,j)=>fn(j/n))}
function arc(x,z,w,h,y=0,start=0,end=tau,n=32) {
  return curve(n,t=>[x+w*cos(start+t*(end-start)),z+h*sin(start+t*(end-start)),y])
}
function piece(x,y,r,build,side=false,moving=false) {
  const shapes=[]
  const path=(color,width,points)=>shapes.push({color,width,points})
  const face=(color,...points)=>path(color,0,points)
  const line=(color,width,...points)=>path(color,width,points)
  const rect=(x,z,w,h,col,d=0)=>face(col,[x,z,d],[x+w,z,d],[x+w,z+h,d],[x,z+h,d])
  const circle=(x,z,r,col,d=0)=>path(col,0,arc(x,z,r,r,d,0,tau,r<16?16:48))
  const lamp=(u,z,r,color=gold,d=0,phase=-1)=>shapes.push({lamp:true,u,z,r,color,d,phase})
  const star=(a,z,r,d=0)=>face(cream,...curve(8,i=>{
    const l=Math.round(i*8)%2?r*.19:r
    return [a+l*cos(i*tau),z+1.5*l*sin(i*tau),d]
  }))
  function panes(u,z,w,h,n=4,d=0,c=gold){
    rect(u-5,z-4,w+10,h+8,ink,d)
    for(let j=0;j<n;j++){
      const t=u+j*w/n,b=w/n-4
      rect(t,z,b,h,j%3===1?cream:c,d)
      face('#fff8ce73',[t,z,d],[t+b*.26,z,d],[t+b,h*.78+z,d],[t+b,z+h,d],[t+b*.78,z+h,d])
      rect(t,z+h*.78,b,2,deep,d)
    }
  }
  function girder(u,z,w,h,d=0){
    rect(u,z,w,h,ink,d);rect(u+2,z,w*.38,h,iron,d)
    rect(u+1,z+h-3,w-2,3,copper,d)
    rect(u,z,w,2,gold,d)
  }
  // Select the visible wall of a closed form before filling its details.
  function wall(axis,sign,fn){
    const start=shapes.length
    fn()
    for(let j=start;j<shapes.length;j++)shapes[j][axis]=sign
  }
  build({face,line,path,rect,circle,lamp,star,panes,girder,shapes,wall})
  let u1=0,u2=0,z1=0,z2=0,d1=0,d2=0,margin=0
  const pulses=[]
  for(const shape of shapes){
    if(shape.lamp){
      const {u,z,d,r,phase}=shape
      u1=Math.min(u1,u-r);u2=Math.max(u2,u+r)
      z1=Math.min(z1,z-r);z2=Math.max(z2,z+r)
      d1=Math.min(d1,d-r);d2=Math.max(d2,d+r)
      if(phase>=0)pulses.push(shape)
    }
    if(!shape.points)continue
    margin=Math.max(margin,shape.width*.5)
    for(const [u,z,d=0] of shape.points){
      u1=Math.min(u1,u);u2=Math.max(u2,u)
      z1=Math.min(z1,z);z2=Math.max(z2,z)
      d1=Math.min(d1,d);d2=Math.max(d2,d)
    }
  }
  const corners=[]
  for(const u of [u1-margin,u2+margin])for(const d of [d1-margin,d2+margin])
    corners.push([x+(side?d:u),y+(side?u:d)])
  pieces.push({x,y,r,side,moving,shapes,pulses,corners,z1:z1-margin,z2:z2+margin})
}

// The copper bowl, back wall and ribbed canopy occupy different depth planes.
// Alternating radial facets run from the footlights to a rolled brass lip.
function shell({face,line,path,rect,circle,lamp,star}) {
  const rib=(a,s,d)=>[s*302*cos(a),22+s*222*sin(a),d]
  face(night,...arc(0,17,294,205,-128,0,pi),[-295,-2,-128],[295,-2,-128])
  for(let j=0;j<22;j++){
    const a=j*pi/22,b=(j+1)*pi/22
    face(j%2?blue:petrol,rib(a,1,-45),rib(b,1,-45),rib(b,.76,-126),rib(a,.76,-126))
  }
  face(ink,...arc(0,8,238,170,-115,0,pi,48))
  face('#203150',...arc(0,8,228,154,-112,0,pi,48))
  for(let i=0;i<24;i++){
    const x=(i*137%329)-164,z=28+(i*31%69)
    if(Math.abs(x)>52)star(x,z,1.4+(i%4),-107)
  }
  lamp(0,91,87,'#ffb644',-105,-2)
  path(gold,2,arc(0,91,50,50,-103,0,tau,64))
  line(gold,2,[0,142,-103],[0,170,-103])
  face(gold,...arc(0,91,43,43,-101,pi*.44,pi*1.56),
    ...arc(20,91,45,45,-101,pi*1.421,pi*.579))
  star(19,99,13,-101);star(6,78,5,-101)
  face('#38293c',[-243,0,-122],[243,0,-122],[241,0,3],[-241,0,3])
  for(let j=0;j<6;j++){
    const y=-119+j*20
    line('#99563e',2,[-221,0,y],[221,0,y])
  }
  line(copper,4,[-240,2,2],[240,2,2])
  rect(-245,0,490,9,copper,-85)
  for(const s of [-1,1]){
    face(wine,[s*164,147,-60],[s*258,61,-20],[s*270,0,-19],[s*180,0,-34],[s*199,49,-35])
    face('#b64139',[s*166,148,-56],[s*203,50,-33],[s*233,46,-27])
    face('#ef7650',[s*196,108,-38],[s*225,48,-24],[s*245,46,-22])
    line(gold,4,[s*165,142,-54],[s*197,49,-32],[s*180,4,-33])
    line(gold,8,[s*196,50,-31],[s*250,44,-18])
  }
  const scallops=13
  for(let j=0;j<scallops;j++){
    const a=j*pi/scallops,span=pi/scallops
    const outer=t=>rib(a+t*span,1+.045*sin(t*pi),-16+14*sin(t*pi))
    for(let k=0;k<4;k++){
      const t=k/4,u=t+.25
      face([petrol,teal,jade,'#315b71'][k],rib(a+t*span,.79,-23),rib(a+u*span,.79,-23),
        ...curve(4,f=>outer(u-f*.25)))
    }
    line(gold,3,rib(a,.79,-22),outer(0))
    path(copper,10,curve(10,outer));path(gold,4,curve(10,outer))
    for(const t of [.22,.52,.82]){
      const [x,z,d]=outer(t)
      lamp(x*.988,z*.987,3.9,cream,d)
    }
  }
  for(const [s,col,w] of [[.82,ink,26],[.823,copper,9],[.835,gold,3],[.79,night,11]]){
    path(col,w,curve(56,f=>rib(f*pi,s,-12)))
  }
  for(let j=1;j<36;j++) {
    const [x,z,d]=rib(j*pi/36,.787,-10)
    lamp(x,z,3.1,cream,d,j%4)
  }
  for(const s of [-1,1]){
    const x=s*262
    rect(x-25,0,50,100,ink)
    rect(x-21,3,42,93,blue)
    for(const z of [28,73]){
      circle(x,z,19,ink);circle(x,z,15,'#5b6172');circle(x,z,13,deep);circle(x,z,8,night)
    }
    rect(x-26,99,52,3,gold)
  }
}
piece(0,53,338,shell)

function glass({face,line,path,rect,panes,star,lamp}){
  rect(-309,0,618,134,ink,-90)
  for(const j of [-1,1,0]){
    const x=j*199,r=j?103:163,d=j?-90:-41
    face(teal,...arc(x,114,r,r,d,0,pi))
    for(let i=0;i<9;i++){
      const a=i*pi/9,b=(i+1)*pi/9
      face([jade,petrol,'#266f73'][i%3],[x,114,d],...arc(x,114,r,r,d,a,b,5))
      line(mint,1,[x,114,d],[x+r*cos(a),114+r*sin(a),d])
    }
    for(const k of [.26,.55,.81,1])path(ink,4,arc(x,114,r*k,r,d+3,0,pi))
    for(let i=1;i<5;i++){
      const l=r*Math.sqrt(1-(i/5)**2)
      line(petrol,5,[x-l,114+r*i/5,d+3],[x+l,114+r*i/5,d+3])
    }
    path(mint,3,arc(x,114,r,r,d+3,0,pi))
    for(let i=-3;i<=3;i++){
      const u=x+r*i*.23
      for(const s of [-1,1])face(ink,[u,108,d+6],[u+s*13,132,d+6],
        [u+s*28,149+i*4,d+6],[u+s*23,124,d+6])
    }
    panes(x-r+14,15,r*2-24,84,j?5:7,d+7,j?mint:gold)
  }
  rect(-315,101,630,12,teal,-23)
  rect(-315,111,630,4,mint,-23)
  panes(-52,269,104,29,4,-59)
  face(ink,[-74,298,-62],[0,344,-71],[74,298,-62])
  line(mint,5,[-74,298,-60],[0,344,-69],[74,298,-60])
  star(0,347,11,-66);lamp(0,347,4,cream,-66)
}
function rail({face,line,rect,panes,circle,girder,lamp}){
  for(let j=0;j<4;j++){
    const x=j*148-296
    rect(x,0,148,179,blue,-60)
    face(iron,[x,178,-60],[x,246,-60],[x+148,178,-60])
    face(cream,[x+9,184,-59],[x+9,232,-59],[x+113,184,-59])
    line(gold,4,[x,246,-62],[x+148,178,-62])
    panes(x+9,121,128,45,5,-55)
    rect(x+12,0,125,104,petrol,-58)
    for(let i=0;i<8;i++)rect(x+12,i*13,125,4,night,-56)
    girder(x-3,0,12,188,-47)
  }
  rect(-305,99,610,14,ink,-40);rect(-305,111,610,4,mint,-39)
  for(const [r,c] of [[78,ink],[71,copper],[66,gold],[62,night],[54,cream]])circle(0,204,r,c,-31)
  for(let i=0;i<12;i++){
    const a=i*pi/6
    line(ink,4,[43*cos(a),204+43*sin(a),-30],[50*cos(a),204+50*sin(a),-30])
  }
  line(ink,6,[-28,218,-29],[0,204,-29],[17,244,-29]);circle(0,204,6,red,-28)
  for(const s of [-1,1]){
    girder(254*s-8,0,16,190,-20)
    line(ink,19,[s*254,178,-19],[s*316,214,-19])
    line(red,11,[s*254,178,-19],[s*316,214,-19])
    circle(s*254,178,19,ink,-17);lamp(s*254,178,11,mint,-16)
  }
}
function pier({face,line,panes,rect,circle,lamp,star}){
  rect(-294,0,425,110,ink,-91)
  face(teal,[-309,108,-80],[-245,180,-165],[66,180,-165],[138,108,-80])
  for(let i=0;i<10;i++)line(petrol,4,[-296+i*43,108,-80],[-235+i*31,180,-165])
  panes(-276,21,375,73,10,-73)
  for(let i=0;i<5;i++)rect(-281+94*i,0,11,112,night,-57)
  rect(-310,106,446,6,gold,-65)
  const x=181
  const band=(z,h,c)=>{
    const r=89-z*.19
    face(c,[x-r,z,-40],[x+r,z,-40],[x+r-h*.19,z+h,-40],[x-r+h*.19,z+h,-40])
  }
  band(0,250,cream);band(36,48,red);band(153,49,red)
  face('#26294f70',[x-89,0,-39],[x,0,-13],[x-7,250,-16],[x-42,250,-39])
  rect(x-19,0,38,67,wine,-11);circle(x,65,19,wine,-11)
  rect(x-73,244,146,18,ink,-14);rect(x-73,258,146,4,gold,-11)
  panes(x-52,267,104,47,4,-30,cream)
  face(ink,[x-70,320,-20],[x,359,-44],[x+70,320,-20])
  lamp(x,287,80,gold,-22,-2);star(x,361,11,-42)
}
function pipes({face,rect,path,panes,lamp}){
  for(let j=-4;j<=4;j++){
    const x=j*64,h=314-Math.abs(j)*42,d=-45-Math.abs(j)*12
    let u=x-29
    for(const [w,c] of [[6,wine],[8,copper],[7,gold],[5,cream],[15,gold],[10,copper],[7,wine]]){
      rect(u,38,w,h-38,c,d)
      u+=w
    }
    for(const z of [51,h-14]){
      rect(x-32,z,64,11,deep,d+1)
      rect(x-32,z+6,64,5,copper,d+1)
      rect(x-32,z+10,64,2,cream,d+1)
    }
    rect(x-16,73,32,28,ink,d+1)
    rect(x-16,73,32,4,red,d+1)
    face(copper,...arc(x,h,31,8,d+2))
    face(ink,...arc(x,h,25,5,d+2))
    path(cream,2,arc(x,h,30,8,d+2))
    lamp(x,83,4,gold,d+4,j+4)
  }
  rect(-307,0,614,43,night)
  panes(-270,10,540,22,16,0,mint)
}
function cloth({face,line,panes,rect}){
  for(const j of [-1,1,0]){
    const x=j*197,h=j?136:188,d=j?-82:-43
    rect(x-100,0,200,h,deep,d)
    panes(x-89,22,178,h-30,5,d+2)
    for(let i=0;i<10;i++){
      const u=x-100+20*i,c=i%2?[wine,teal,red][j+1]:cream
      const tip=i===9?x+101:u+20
      face(i%2?wine:'#c27451',[u,h+30,d],[x,h+149,d-89],[tip,h+30,d])
      face(c,[u,h+31,d],[tip,h+31,d],[tip,h-15,d+37],[u,h-15,d+37])
      face(c,...arc(u+10,h-15,10,15,d+37,pi,tau,10))
      const z=40+(i*17)%44
      rect(u,4,18,z,[teal,deep,wine][i%3],d+21)
      rect(u+4,4,4,z,'#fff4ce42',d+21)
      face(cream,...arc(u+9,z+4,9,4,d+21))
    }
    line(gold,3,[x-102,h+30,d],[x,h+149,d-89],[x+102,h+30,d])
  }
}
function spindle({face,line,rect,circle,path,panes}){
  rect(-296,0,592,182,wine,-94)
  face(deep,[-314,181,-92],[-227,252,-149],[227,252,-149],[314,181,-92])
  line(gold,4,[-314,181,-92],[-227,252,-149],[227,252,-149],[314,181,-92])
  for(const s of [-1,1]){
    panes(s*212-60,99,120,66,4,-73)
    line(copper,13,[s*318,0,-77],[s*205,226,-82],[0,317,-101])
    line(cream,2,[s*314,0,-77],[s*201,225,-82],[0,315,-101])
    for(let j=0;j<7;j++)path(gold,4,arc(s*221,11+j*8,51,8,-18))
  }
  circle(0,154,150,ink,-65)
  for(const [r,c,w] of [[144,copper,10],[147,gold,3],[131,wine,7],[104,copper,4]])
    path(c,w,arc(0,154,r,r,-55,0,tau,54))
  for(let j=0;j<20;j++){
    const a=j*pi/10
    line(copper,7,[0,154,-36],[138*cos(a),154+138*sin(a),-55])
    line(gold,2,[0,156,-36],[138*cos(a),156+138*sin(a),-55])
  }
  circle(0,154,37,gold,-35);circle(0,154,28,wine,-30);circle(0,154,15,ink,-24)
}
const venues={glass,rail,ferry:pier,salt:pipes,rain:cloth,rope:spindle}
for(const d of districts.slice(1))piece(d.x,d.y-123,367,tools=>{
  const {face,line}=tools
  // The front of each auditorium is set back from the apron. Lead the
  // stage colour up to the foot of the building, including side returns.
  const trim=['glass','ferry'].includes(d.id)?mint:gold
  face(ink,[-320,0,-104],[320,0,-104],[320,0,3],[-320,0,3])
  for(let i=0;i<4;i++){
    const u=317-i*6,v=1-i*26,h=2+i*3
    face('#293450',[-u,h,v],[u,h,v],[u-6,h,v-26],[-u+6,h,v-26])
    face(ink,[-u,h,v],[u,h,v],[u,h-3,v],[-u,h-3,v])
    line(i===0?trim:'#986753',2,[-u,h,v],[u,h,v])
  }
  venues[d.id](tools)
})

// A small packet boat. Both rails have tire fenders and cabin windows.
piece(59,685,128,({face,line,rect,panes,path,wall})=>{
  for(const s of [-1,1]){
    const y=35*s
    face(ink,[-118,19,0],[-84,-2,y*.75],[87,-2,y*.75],[118,19,0],[66,21,y],[-68,21,y])
    face(copper,[-110,16,0],[-82,2,y*.75],[83,2,y*.75],[110,16,0],[65,14,y],[-68,14,y])
    line(gold,3,[-117,18,0],[-68,19,y],[68,19,y],[117,18,0])
  }
  face(iron,[-113,20,0],[-68,21,-35],[68,21,-35],[113,20,0],[68,21,35],[-68,21,35])
  for(const s of [-1,1]){
    const x=s*61
    wall('endCap',s,()=>{
      face(petrol,[x,21,-29],[x,21,29],[x,68,29],[x,68,-29])
      for(const t of [-1,1])face(gold,[x,36,t*3],[x,36,t*20],[x,59,t*20],[x,59,t*3])
    })
    wall('facing',s,()=>{
      rect(-61,21,122,49,blue,s*29)
      panes(-53,31,110,29,4,s*29)
      line(cream,2,[-59,26,s*29],[59,26,s*29])
      for(const u of [-79,79]){
        const ring=arc(u,17,11,11,s*29)
        path(ink,7,ring);path(gold,2,ring)
      }
    })
  }
  for(const s of [-1,1]){
    wall('facing',s,()=>{
      face(teal,[-71,68,s*36],[71,68,s*36],[52,83,s*21],[-52,83,s*21])
      line(gold,4,[-71,68,s*36],[71,68,s*36])
    })
    wall('endCap',s,()=>{
      face(jade,[71*s,68,-36],[71*s,68,36],[52*s,83,21],[52*s,83,-21])
      line(copper,4,[71*s,68,-36],[71*s,68,36])
    })
  }
  face(petrol,[-52,83,-21],[52,83,-21],[52,83,21],[-52,83,21])
  rect(-36,83,22,32,ink);rect(-36,97,22,13,red);rect(-38,111,26,6,night)
  line(ink,3,[25,81],[25,131])
  face(red,[27,129],[63,122,7],[27,114])
},false,true)

function post(copperSide){
  return ({face,line,lamp,wall})=>{
    const h=copperSide?98:118
    line(ink,10,[0,-2],[0,h-21])
    line(copperSide?copper:teal,3,[-1,2],[-1,h-21])
    line(ink,16,[0,6],[0,16])
    for(const z of [15,h-26])line(gold,2,[-7,z],[7,z])
    for(const s of [-1,1])for(const front of [true,false]){
      const p=(u,z,d)=>front?[u,h+z,d*s]:[d*s,h+z,u]
      wall(front?'facing':'endCap',s,()=>{
        face(ink,p(-7,-24,7),p(7,-24,7),p(11,4,11),p(-11,4,11))
        face(copperSide?gold:mint,p(-5,-21,7),p(5,-21,7),p(8,1,11),p(-8,1,11))
        face(cream,p(-4,-21,7),p(-1,-21,7),p(1,1,11),p(-7,1,11))
        face(front?petrol:teal,p(-13,4,13),p(13,4,13),p(0,13,0))
        line(ink,2,p(-13,4,13),p(13,4,13))
      })
    }
    lamp(0,h+14,2,cream)
    lamp(0,h-9,55,copperSide?gold:mint,0,-2)
  }
}
for(const x of [-278,-192,301,579]){
  const copperSide=x<0
  const ys=copperSide?[515,665,819]:[518,593,668,743,818]
  for(const y of ys)piece(x,y,18,post(copperSide))
  for(let j=1;j<ys.length;j++){
    const half=(ys[j]-ys[j-1])/2
    piece(x,ys[j]-half,half+4,({line,path,lamp})=>{
      if(copperSide){
        const arch=curve(20,t=>[(t*2-1)*half,37+18*sin(pi*t)])
        path(ink,9,arch);path(copper,5,arch);path(gold,1.5,arch.map(([u,z])=>[u,z+3]))
        line(ink,6,[-half,10],[half,10])
        for(let i=1;i<9;i++){
          const t=i/9,u=half*(2*t-1)
          line(wine,4,[u,9],[u,36+18*sin(pi*t)])
          line(gold,1,[u+2,10],[u+2,36+18*sin(pi*t)])
        }
      }else{
        for(const z of [21,41]){
          path(ink,4,curve(10,t=>[half*(t*2-1),z-9*sin(pi*t)]))
        }
        for(const i of [-1,0,1])lamp(i*half*.5,i?34:32,3,mint,0,i+1)
      }
    },true)
  }
}

// The foreshortened waterline at the long end of Wick Lane needs a clear lip.
for(let i=0;i<4;i++){
  const u=-135+i*126
  piece(u,819,12,({line})=>{
    line(ink,14,[0,5],[0,22])
    line(teal,3,[-3,1],[-3,20])
    line(ink,7,[-8,22],[8,22])
    line(gold,2,[-7,25],[7,25])
  })
  if(i<3)piece(u+63,819,63,({path})=>{
    path(ink,4,curve(16,t=>[(t-.5)*126,20-12*sin(pi*t)]))
    path('#7f9b93',1,curve(16,t=>[(t-.5)*126,21-12*sin(pi*t)]))
  })
}

// Clip in eye space before drawing. In particular a rail runs past the near
// plane twice on each walk, and cannot be discarded as a whole at that point.
function paint(c,lens,env,obj,dist,fade,plate=false) {
  const {side,moving,shapes}=obj
  const {near,w,h,focal,height,horizon,forward,right}=lens
  const phase=env.reduced?0:(env.t||0)
  const x=obj.x+(moving?12*sin(phase*.38):0),y=obj.y
  const base=moving?-22+2*sin(phase*1.7):0
  const depth=(x-lens.x)*forward.x+(y-lens.y)*forward.y
  const lateral=(x-lens.x)*right.x+(y-lens.y)*right.y
  const fx=side?forward.y:forward.x,fy=side?forward.x:forward.y
  const rx=side?right.y:right.x,ry=side?right.x:right.y
  const scale=focal/Math.max(near,dist)
  const viewSide=(lens.y-y)
  c.save()
  c.globalAlpha*=fade
  c.lineJoin='round'
  c.lineCap='round'
  for(const shape of shapes){
    if((shape.facing && shape.facing*viewSide<0) || (shape.endCap && shape.endCap*(lens.x-x)<0))continue
    const {color,width,points}=shape
    if(shape.lamp){
      const {u,z,d,r,phase}=shape
      const k=focal/(depth+fx*u+fy*d)
      if(k<=0 || k>focal/near)continue
      const a=w*.5+(lateral+rx*u+ry*d)*k,b=horizon+(height-z-base)*k
      const size=Math.min(r*k,h*.34)
      if(a<-size || a>w+size || b<-size || b>h+size)continue
      if(phase===-2){
        const glow=c.createRadialGradient(a,b,0,a,b,size)
        glow.addColorStop(0,color+'9c');glow.addColorStop(1,color+'00')
        c.fillStyle=glow;c.fillRect(a-size,b-size,2*size,2*size)
      }else{
        const lit=!plate && !env.reduced && phase>=0 && ((env.beat||0)|0)%4===phase%4
        c.beginPath();c.arc(a,b,Math.max(.75,size*(lit?1.25:1)),0,tau)
        c.fillStyle=lit?cream:color;c.fill()
      }
      continue
    }
    if(width>0 && width*scale<.54)continue
    let left=1e6,top=1e6,bottom=-1e6,end=-1e6,visible=0
    let pd=0,px=0,pz=0
    c.beginPath()
    for(let i=0;i<points.length;i++){
      const p=points[i],u=p[0],z=height-base-p[1],dep=p[2]||0
      const d=depth+u*fx+dep*fy,q=lateral+u*rx+dep*ry
      if(i && (d<near)!==(pd<near)){
        const t=(near-pd)/(d-pd)
        const a=w*.5+(px+(q-px)*t)*focal/near,b=horizon+(pz+(z-pz)*t)*focal/near
        if(d<near)c.lineTo(a,b)
        else c.moveTo(a,b)
        left=Math.min(left,a);end=Math.max(end,a);top=Math.min(top,b);bottom=Math.max(bottom,b)
      }
      if(d>=near){
        const k=focal/d,a=w*.5+q*k,b=horizon+z*k
        if(!i)c.moveTo(a,b)
        else c.lineTo(a,b)
        left=Math.min(left,a);end=Math.max(end,a);top=Math.min(top,b);bottom=Math.max(bottom,b)
        visible++
      }
      pd=d;px=q;pz=z
    }
    if(!visible || left>w+8 || end<-8 || top>h+8 || bottom<-8)continue
    if(width){c.strokeStyle=color;c.lineWidth=Math.max(.65,width*scale);c.stroke()}
    else {c.fillStyle=color;c.fill()}
  }
  c.restore()
}

// Keep one tightly cropped raster per visible prop. It represents its last
// actual perspective projection, not a front-facing facade. Reuse on walks
// only while projected corners agree within a pixel after translation/scale.
function plate(c,lens,env,part,p,stable,ratio,dx,dz){
  if(typeof document==='undefined' || p.d<part.r+35)return false
  let cache=part.cache
  const distant=p.k<.72 || (part.r<100 && p.k<1.12)
  if(!stable && !distant)return false
  if(cache && cache.ratio===ratio && cache.w===lens.w && cache.h===lens.h){
    const k=p.k/cache.k
    let valid=k>.88 && k<1.14
    if(valid && (part.moving || cache.x!==lens.x || cache.y!==lens.y || cache.yaw!==lens.yaw || k!==1)){
      if(cache.cropped)valid=false
      const error=part.r>100?.9:.65
      for(let j=0;j<4;j++){
        const [u,v]=part.corners[j]
        const q=lens.project(u+dx,v,part.z2+dz)
        const old=cache.bounds[j]
        if(Math.abs(q.x-p.x-k*old.x)>error || Math.abs(q.y-p.y-k*old.y)>error ||
          Math.abs((q.k-old.k*k)*(part.z2-part.z1))>error){valid=false;break}
      }
    }
    if(valid){
      const {image}=cache
      c.drawImage(image,p.x+k*cache.left,p.y+k*cache.top,k*image.width/ratio,k*image.height/ratio)
      return true
    }
  }
  // Don't bake a separate image on every tick of a pan or for tiny details
  // which are cheaper to draw directly during motion.
  if(!stable && (part.shapes.length<14 || Math.abs(lens.forward.x)>.58))return false
  let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity
  const bounds=[]
  for(const [u,v] of part.corners){
    const q=lens.project(u+dx,v,part.z2+dz)
    if(q.d<lens.near)return false
    bounds.push({x:q.x-p.x,y:q.y-p.y,k:q.k})
    left=Math.min(left,q.x);right=Math.max(right,q.x)
    top=Math.min(top,q.y);bottom=Math.max(bottom,q.y+(part.z2-part.z1)*q.k)
  }
  if(right<0 || bottom<0 || left>lens.w || top>lens.h)return true
  // Crop to frame, preserving two pixels around antialiased edges.
  const cropped=left<1||top<1||right>lens.w-1||bottom>lens.h-1
  if(cropped && (!stable || part.moving))return false
  left=Math.max(0,Math.floor(left)-2);top=Math.max(0,Math.floor(top)-2)
  const width=Math.ceil((Math.min(lens.w,Math.ceil(right)+2)-left)*ratio)
  const height=Math.ceil((Math.min(lens.h,Math.ceil(bottom)+2)-top)*ratio)
  if(width<1 || height<1 || width*height>1500000)return false
  const image=cache?.image || document.createElement('canvas')
  image.width=width;image.height=height
  const ctx=image.getContext('2d',{willReadFrequently:true})
  ctx.setTransform(ratio,0,0,ratio,-left*ratio,-top*ratio)
  paint(ctx,lens,env,part,p.d,1,true)
  part.cache={image,bounds,left:left-p.x,top:top-p.y,k:p.k,ratio,cropped,
    x:lens.x,y:lens.y,yaw:lens.yaw,w:lens.w,h:lens.h}
  c.drawImage(image,left,top,width/ratio,height/ratio)
  return true
}
function glints(c,lens,env,part){
  if(env.reduced || !part.pulses.length)return
  const beat=((env.beat||0)|0)%4
  c.beginPath()
  for(const s of part.pulses){
    if(s.phase%4!==beat)continue
    const q=lens.project(part.x+(part.side?s.d:s.u),part.y+(part.side?s.u:s.d),s.z)
    const r=Math.max(.75,s.r*q.k*1.25)
    c.moveTo(q.x+r,q.y)
    c.arc(q.x,q.y,r,0,tau)
  }
  c.fillStyle=cream
  c.fill()
}
let previous=null
export function landmarks(lens,env,add){
  const lead=env.lead
  const focus=lead?lens.project(lead.x,lead.y,35):null
  const half=lens.w/(lens.focal*2)
  const stable=previous && previous.x===lens.x && previous.y===lens.y &&
    previous.yaw===lens.yaw && previous.focal===lens.focal
  previous=lens
  let ratio
  for(const part of pieces){
    const {x,y,r}=part
    const phase=part.moving&&!env.reduced?env.t||0:0
    if(env.geometry&&part.moving)continue
    const dx=part.moving?12*sin(phase*.38):0,dz=part.moving?-22+2*sin(phase*1.7):0
    const p=lens.project(x+dx,y,dz)
    if(p.d+r<lens.near || p.d-r>lens.far || (p.d<lens.near&&!part.side))continue
    if(Math.abs(p.x-lens.w*.5) > lens.w*.5+r*p.k*(1+half))continue
    if((lens.height-dz-part.z2)*lens.focal>(lens.h-lens.horizon)*(p.d+r) && !part.moving)continue
    let fade=Math.min(1,(lens.far+r-p.d)/160)
    if(focus && p.d<focus.d){
      const obstruction=Math.abs(p.x-focus.x)/p.k
      // Only soften foreground obstructions, never the footlights behind
      // the lead. Fade continuously as the camera swings past the proscenium.
      if(obstruction<r+24)fade*=1-.94*Math.min(1,(focus.d-p.d)/48)*
        Math.max(0,Math.min(1,(r+24-obstruction)/36))
    }
    if(fade>0)add(p.d,c=>{
      ratio??=Math.min(2,Math.abs(c.getTransform?.().a||1))
      if(fade===1 && plate(c,lens,env,part,p,stable,ratio,dx,dz))glints(c,lens,env,part)
      else paint(c,lens,env,part,p.d,fade)
      if(part.moving && p.k>.43 && !env.reduced){
        c.save()
        c.globalAlpha*=fade
        for(let i=0;i<5;i++){
          const t=(phase*.41+i*.2)%1
          const spot=lens.project(x+dx-25-42*t*t,y,dz+116+t*64)
          if(spot.d<lens.near)continue
          c.beginPath()
          c.arc(spot.x,spot.y,(6+11*t)*spot.k,0,tau)
          c.fillStyle='rgba(196,215,215,'+(.25*(1-t))+')'
          c.fill()
        }
        c.restore()
      }
    })
  }
}
