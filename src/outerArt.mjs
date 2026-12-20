// Bellwater beyond the banks. The harbor lends its palette and drawing tools.
// Geometry belongs to the atlas, including the width of every covered lane.
import {districts, outerRoads, districtAt, interiors, streets} from './districts.mjs'

const ink='#101629',black='#091327',blue='#182542',brass='#c78547',
  gold='#ffb43f',cream='#ffe9b1',mint='#72e0c0',teal='#16777b',
  rust='#a34432',hot='#fa8151', tau=Math.PI*2

const trades={
  glass:['#306375','#1b454e','#79e8c4','#48a88c'],
  rail: ['#46516e','#202639','#f0b54d','#587e96'],
  ferry:['#2f536b','#113552','#70cfec','#227887'],
  salt: ['#64526e','#343057','#fda476','#c3737d'],
  rain: ['#4f466a','#2b2043','#ff9173','#b95563'],
  rope: ['#59455a','#302636','#f6b36e','#b36749'],
  moon: ['#344f6a','#192a45','#daac77','#375d71']
}
const tiles=new Map(), surfaces={}
let seed=0,c
function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
function hash(x,y){return Math.imul(x,374761393)^Math.imul(y,668265263)}
function range(a,b){return a+random()*(b-a)}
function colorOf(a){return a[Math.floor(random()*a.length)]}
function hit(r,x,y,w,h){return r[0]<=x+w&&r[1]<=y+h&&r[2]>=x-w&&r[3]>=y-h}

export function makeOuterArt({use,reset,rect,poly,line,oval,spark,wash,ramp,lettering,lamp,moon,tree,pots,sheet,compass}){
  function context(ctx){c=ctx;use(ctx)}
  function surface(name,size,draw){
    if(surfaces[name])return surfaces[name]
    const prev=c,old=seed,tex=sheet(size,size)
    context(tex.getContext('2d'))
    seed=117
    draw(size)
    context(prev)
    seed=old
    return surfaces[name]=c.createPattern(tex,'repeat')
  }
  function tooth(size){
    const image=c.createImageData(size,size)
    for(let i=0;i<image.data.length;i+=4){
      const g=random()>.5?255:0
      image.data[i]=image.data[i+1]=image.data[i+2]=g;image.data[i+3]=random()**2*23
    }
    c.putImageData(image,0,0)
  }
  function roadSkin(id){
    return surface(id,384,n=>{
      const [road,,light]=trades[id]
      rect(road,0,0,n,n)
      const rows=id==='rain'?12:16
      const h=n/rows
      for(let y=0;y<n;y+=h){
        const w=id==='rain'?32:id==='ferry'||id==='rope'?192:64
        for(let x=(y/h%2)*(-w/2);x<n;x+=w){
          rect(colorOf(['#15234012',light+'0b','#09122a0b','#92eabb0b']),x,y,w,h)
          rect('#14233755',x,y,w,1.9)
          rect('#071d3344',x,y,1.3,h)
          rect('#b3ebdb21',x+1,y+2,w-1,1.4)
          if(id==='rain'&&(y/h+x/w)%2===0)poly('#b9d8db14',x,y+h/2,x+w/2,y+1,x+w,y+h/2,x+w/2,y+h)
          if(id==='ferry'||id==='rope'){
            oval('#12233288',x+6,y+6,1.4);oval('#12233288',x+6,y+h-6,1.4)
            line('#ede1b319',1,x+15,y+15,x+w*.4,y+10,x+w*.85,y+12)
          }
        }
      }
      for(let i=0;i<174;i++){
        const x=random()*n,y=random()*n
        rect(colorOf([light+'2c','#14234333','#8cccdd28']),x,y,range(4,37),range(1,3))
        if(i%9===0)poly(light+'97',x,y,x+4,y-6,x+8,y-5,x+3,y)
      }
    })
  }
  function lean(x,y,fn){
    c.save();c.translate(x,y);fn();c.restore()
  }
  function rivet(u,v,r){
    oval(blue,u,v+1,r);oval(brass,u,v-1,r*.87);oval(cream,u-1,v-2,r*.45)
  }
  function fan(x,y,r,angle,n,color,ratio=1){
    c.save();c.translate(x,y);c.scale(1,ratio);c.rotate(angle)
    for(let j=0;j<n;j++){
      poly(ink,-6,0,-5,-r,5,-r,6,0)
      poly(color,-3,0,-3,-r,2,-r,4,0)
      c.rotate(tau/n)
    }
    oval(black,0,0,r,r,13);oval(color,0,0,r-2,r-2,7)
    oval(cream,0,0,r-5,r-5,1.5)
    oval(black,0,0,r*.25);rivet(0,0,r*.19);c.restore()
  }
  function windowRow(x,y,w,h,col=gold,n=4){
    const span=w/n
    rect(ink,x-4,y-4,w+8,h+8)
    for(let i=0;i<n;i++){
      const a=x+i*span
      rect(col,a+2,y,span-4,h)
      poly('#ffefbcb5',a+2,y,a+span*.8,y,a+2,y+h*.84)
      rect('#2e2643ad',a,y+h*.35,span,2)
    }
    wash(x+w*.5,y+h*.5,w,h*1.7,col+'35')
  }
  function painted(s,x,y,w,color=cream){
    rect(black,x-w/2-11,y-24,w+22,35)
    line(color,1,x-w/2-7,y+7,x+w/2+7,y+7)
    lettering(s,x,y,w,21,color)
  }
  function foliage(x,y,s){
    c.save();c.translate(x,y);c.scale(s,s)
    for(let j=0;j<14;j++){
      const u=range(-42,42),v=range(-66,-22)
      poly(colorOf(['#0b3941','#197564','#1e9379','#235a5c']),0,0,u*.55-9,v*.63,u,v,u*.61+7,v*.51)
      line('#9fd38994',1,1,-3,u,v)
    }
    c.restore()
  }


  // The high glasshouse, with folded panes following the curve of the frame.
  function glass(){
    wash(0,-220,388,268,'#52d4ab52')
    rect(ink,-292,-202,584,79)
    for(let j=0;j<3;j++){
      const x=(j-1)*181,r=j===1?162:102
      oval(ink,x,-186,r+8,r+8,0,Math.PI,tau)
      oval(ramp(0,-352,0,-185,'#224856','#258f87','#467d77'),x,-186,r,r,0,Math.PI,tau)
      c.save();c.beginPath();c.arc(x,-186,r,Math.PI,tau);c.clip()
      for(let i=-3;i<=3;i++){
        poly('#9ff4cf39',x+i*56,-360,x+15+i*56,-360,x-42+i*56,-186,x-74+i*56,-186)
      }
      for(let i=-3;i<=3;i++)foliage(x+42*i,-183,range(.75,1.6))
      for(const z of [.27,.54,.8,.99])oval('#142f48',x,-186,r*z,r,4,Math.PI,tau)
      for(let k=1;k<5;k++){
        line(blue,4,x-r,-186-k*r/5,x+r,-186-k*r/5)
        line('#82daba',1,x-r,-185-k*r/5,x+r,-185-k*r/5)
      }
      c.restore()
      oval(mint,x,-186,r+1,r+1,3,Math.PI,tau)
      windowRow(x-70,-181,140,37,j===1?cream:'#55bca8')
    }
    rect(black,-58,-363,116,29)
    windowRow(-48,-360,96,20)
    poly(ink,-72,-365,0,-399,72,-365)
    line(mint,3,-72,-365,0,-399,72,-365)
    spark(0,-397,16,cream)
    rect(teal,-291,-137,582,16)
    for(let j=-3;j<=3;j++)pots(j*83,-117,.8)
    painted('S K Y L I G H T',0,-141,170,mint)
  }
  function rail(){
    // Sawtooth freight shed, rolling doors and the clock's gilded surround.
    rect(ink,-298,-277,596,155)
    for(let i=0;i<4;i++){
      const x=-293+i*146
      poly('#515773',x,-202,x,-337,x+146,-273,x+146,-202)
      poly('#9d614b',x,-277,x,-337,x+146,-273)
      line(brass,4,x,-337,x+146,-273)
      poly('#ffd69c',x+8,-283,x+8,-323,x+89,-284)
      for(let j=1;j<=3;j++)line(blue,4,x+j*20,-279,x+j*20,-318+j*7)
      windowRow(x+7,-264,132,46,'#f4af52',6)
      rect('#3a485f',x+8,-206,132,79)
      for(let j=0;j<5;j++)rect('#222d44',x+8,-201+j*15,132,5)
      for(const u of [x,x+139]){
        rect('#121f37',u,-283,10,163)
        rect(brass,u,-223,2,93)
      }
      poly('#f8f3b92e',x+8,-216,x+138,-216,x+76,13,x-36,2)
    }
    rect('#17324d',-307,-221,615,17);rect('#9ae2d0',-306,-221,613,3)
    oval(black,0,-291,80);oval(brass,0,-291,73)
    oval(ink,0,-291,65);oval(cream,0,-291,58)
    for(let i=0;i<12;i++){
      const a=i*tau/12
      line(blue,5,46*Math.cos(a),-291+46*Math.sin(a),54*Math.cos(a),-291+54*Math.sin(a))
    }
    line(ink,6,-27,-305,0,-291,20,-330);rivet(0,-291,6)
    for(const s of [-1,1]){
      const u=s*257
      rect(black,u-9,-309,18,191);rect('#415974',u-5,-309,7,188)
      line(ink,18,u,-296,u+s*55,-327);line(hot,11,u,-296,u+s*55,-327)
      oval(black,u,-296,17);oval('#76dfbd',u,-296,10)
    }
    painted('B A Y    N I N E',0,-165,157,gold)
  }
  function ferryEnd(){
    // Passage around the lighthouse. Brass chain and four waiting-room windows.
    wash(20,-247,344,200,'#48a5c85f')
    rect(ink,-289,-229,448,108)
    poly('#317584',-302,-224,-252,-283,101,-283,158,-224)
    for(let i=0;i<12;i++)line(blue,3,-289+i*39,-224,-246+i*31,-282)
    windowRow(-270,-212,372,60,gold,8)
    for(let i=0;i<5;i++){
      const x=i*93-276
      rect(ink,x,-224,12,117)
      oval(brass,x+6,-114,11,4)
    }
    painted('C H A I N   P I E R',-86,-226,189)
    for(let i=0;i<35;i++){
      const x=i*12-286
      oval('#122239',x,-157+24*Math.abs(Math.sin(i*.276)),9,i%2?7:4,5)
      oval(brass,x,-159+24*Math.abs(Math.sin(i*.276)),8,i%2?6:3,2)
    }
    oval(ink,171,-122,122,24)
    poly(cream,93,-138,132,-343,208,-343,249,-138)
    for(let j=0;j<2;j++)poly('#bf5047',99+j*19,-172-j*96,108+j*19,-215-j*96,234-j*19,-215-j*96,242-j*19,-172-j*96)
    poly('#14253b67',167,-138,132,-342,197,-342,236,-138)
    rect(ink,147,-190,43,57);oval(ink,168,-187,21)
    rect('#aa633f',153,-188,31,50)
    oval(gold,168,-178,7)
    rect(ink,102,-348,136,13);rect(brass,102,-348,136,4)
    windowRow(126,-386,88,37,cream)
    poly(ink,106,-391,171,-419,233,-391)
    spark(170,-417,10,gold)
    wash(170,-361,96,83,'#ffd59b71')
  }
  function pipe(x,y,h,w){
    rect(ramp(x-w,0,x+w,0,'#602f41','#d98549','#ffdf92','#bd6a42','#603445'),x-w,y-h,w*2,h)
    for(const k of [h-10,28]) {
      rect('#6e3a39',x-w-4,y-k,w*2+8,9)
      rect('#ffc979',x-w-4,y-k,w*2+8,3)
    }
    oval(brass,x,y-h,w+5,w*.5+3);oval(cream,x,y-h,w,w*.5)
    oval(ink,x,y-h+1,w-5,w*.5-4)
    rect(black,x-w*.7,y-62,w*1.4,19);rect(gold,x-w*.68,y-62,w*1.35,4)
  }
  function salt(){
    for(let j=0;j<5;j++){
      const w=290-j*13
      oval('#191d38',0,-128-j*10,w,45)
      oval('#c37665',0,-135-j*10,w,41)
      oval('#534567',0,-137-j*10,w,40)
    }
    for(let j=-4;j<=4;j++) {
      const h=229-31*Math.abs(j)
      pipe(j*58,-158,h,24)
      if(!(j%2))wash(j*58,-151,42,122,'#febe6c5f')
    }
    painted('B R I N E   O R G A N',0,-124,210)
    for(const s of [-1,1]){
      fan(262*s,-180,54,0,7,brass)
      for(let j=0;j<5;j++)poly('#eed2c9',s*(216+j*14),-115,s*(246+j*14),-115,s*(225+j*14),-138-(j%2)*17)
    }
  }


  function awning(u,y,w,style){
    const span=w/10
    for(let i=0;i<10;i++){
      const x=u+span*i,col=i%2?['#a33945','#24736c','#a44d55'][style]:'#e6aa73'
      poly(col,x+12,y-48,x+span+12,y-48,x+span,y,x,y)
      poly('#edd6a14a',x+11,y-46,x+span+8,y-46,x+5,y-21)
      if(style===0)oval(col,x+span*.5,y,span*.5,13,0,0,Math.PI)
      else if(style===1)rect(col,x,y,span,11)
      else poly(col,x,y,x,y+19,x+span*.5,y+9,x+span,y+19,x+span,y)
    }
    line('#60283e80',5,u,y,u+w,y)
  }
  function cloth(){
    for(let i=0;i<3;i++){
      const x=(i-1)*190,y=i===1?-260:-214
      rect(ink,x-97,y-14,193,-130-y+20)
      windowRow(x-87,y,172,-139-y,'#e9a456',4)
      for(let j=0;j<9;j++){
        const u=x-84+j*19,h=range(29,74)
        rect(['#235f69','#514873','#be645a'][j%3],u,-126-h,19,h)
        rect('#ffdca950',u+7,-126-h,4,h)
        oval('#f3bb8d',u+9,-126-h,9,4);oval(ink,u+9,-126-h,4,2)
      }
      poly('#7f465b',x-102,y-42,x,y-118,x+108,y-42)
      line('#e49d69',4,x-103,y-42,x,y-118,x+106,y-42)
      for(let k=-2;k<=2;k++)line('#552c40',3,x+k*28,y-43,x,y-116)
      awning(x-99,y-3,196,i)
      rect(ink,x-100,-132,200,16)
      wash(x,y+42,101,162,'#eb844d53')
    }
    painted('C L O T H   H A L L',0,-184,164)
    oval(black,0,-116,63,24);rect('#63394c',-62,-144,124,27)
    oval(brass,0,-146,66,24);oval('#d15966',0,-147,60,20)
    oval('#ffb6ad',0,-147,37,10,2,.15,3.4)
  }
  function winding(){
    rect(ink,-297,-291,594,168)
    for(let j=-2;j<=2;j++){
      const x=j*116
      rect('#714046',x-55,-261,110,121)
      rect('#502a40',x-49,-215,97,84)
      windowRow(x-48,-259,96,38)
      line('#a76649',6,x-47,-209,x+49,-136)
      line('#bc7752',6,x+46,-209,x-49,-136)
    }
    poly('#3d3656',-309,-271,-227,-331,227,-331,309,-271)
    line(brass,4,-309,-271,-227,-331,227,-331,309,-271)
    for(const s of [-1,1]){
      line('#ca9157',10,s*324,-113,s*190,-306,0,-367)
      line(cream,2,s*324,-119,s*191,-310,0,-371)
      fan(s*191,-306,33,.4,7,brass)
      for(let j=0;j<7;j++){
        oval('#271b30',s*214,-122-j*6,49,15)
        oval('#e8a957',s*214,-124-j*6,47,13,4)
      }
    }
    oval(ink,0,-246,155)
    oval('#2a203b',0,-246,138)
    oval(brass,0,-246,144,144,4)
    oval('#b25840',0,-246,137,137,4)
    for(let j=0;j<20;j++){
      const a=j*tau/20
      oval(gold,145*Math.cos(a),-246+145*Math.sin(a),3)
    }
  }
  const facades={glass,rail,ferry:ferryEnd,salt,rain:cloth,rope:winding}
  function deck(id,y,s){
    c.beginPath()
    c.save();c.translate(0,y);c.scale(s,s)
    if(id==='rail')c.roundRect(-264,-138,528,278,12)
    else if(id==='ferry'){
      c.moveTo(-213,-152);c.lineTo(213,-152);c.lineTo(281,130);c.lineTo(-281,130)
    }else if(id==='rain'){
      c.moveTo(-242,-138);c.lineTo(242,-138);c.lineTo(242,55);c.lineTo(146,144)
      c.lineTo(-146,144);c.lineTo(-242,55)
    }else if(id==='salt'){
      c.moveTo(-132,-135);c.lineTo(132,-135)
      c.lineTo(288,65);c.quadraticCurveTo(0,242,-288,65)
    }else c.ellipse(0,0,264,142,0,0,tau)
    c.closePath();c.restore()
  }
  function stage(d){
    const accent=trades[d.id][2]
    seed=hash(d.x,d.y)
    lean(d.x,d.y,()=>{
      wash(0,-38,371,315,accent+'55')
      deck(d.id,40,1.14);c.fillStyle='#0b1a3177';c.fill()
      for(let j=0;j<3;j++){
        const y=22-12*j,s=1.08-j*.04
        deck(d.id,y,s);c.fillStyle=ink;c.fill()
        deck(d.id,y-10,s);c.fillStyle=trades[d.id][0];c.fill()
        c.strokeStyle=accent;c.lineWidth=2;c.stroke()
      }
      c.save();deck(d.id,-12,.982);c.clip()
      rect(roadSkin(d.id),-291,-167,582,322)
      if(d.id==='rail'||d.id==='ferry'){
        for(let j=-5;j<=5;j++)poly(accent+'24',j*69,-110,j*69+48,-110,j*69-47,127,j*69-90,127)
      }else for(let j=-6;j<=6;j++)poly(accent+'24',0,-95,j*62,143,j*62+18,143)
      wash(0,0,280,138,accent+'65')
      for(const s of [.8,.82]){
        deck(d.id,-11,s);c.strokeStyle=accent+'99';c.lineWidth=1.8;c.stroke()
      }
      c.restore()
      facades[d.id]()
      for(let j=0;j<22;j++){
        const a=(j+.5)*Math.PI/22
        if(d.id==='rope'||d.id==='glass')oval(cream,264*Math.cos(a),-9+140*Math.sin(a),3)
        else if(j>2&&j<19){
          const x=(j-10.5)*(d.id==='rain'?19:29)
          oval(cream,x,d.id==='salt'?146-x*x*.001:d.id==='ferry'?123:136,3)
        }
      }
      for(const s of [-1,1]){
        if(d.id==='glass')tree(338*s,65,1.26)
        else if(d.id==='ferry'){
          rect(ink,301*s-13,-14,26,125)
          oval(brass,301*s,-18,20,7)
          line('#e0b76c',5,301*s,0,266*s,-19,217*s,-116)
        }else lamp(332*s,82,1.26)
      }
    })
  }

  // Trade goods packed into the gaps between roads. Height is constrained by
  // the location of the adjacent walkable edge, so nothing covers a turn.
  function cargo(id,x,y,v){
    c.save();c.translate(x,y)
    const [,shade,accent,paint]=trades[id]
    if(id==='salt'){
      poly('#a992ae',-98,-148,-61,-177,97,-177,81,-35,-98,-35)
      poly('#3e3b59',-92,-144,-58,-167,89,-167,73,-44,-92,-44)
      poly('#778da0',-92,-127,-53,-159,87,-159,73,-44,-92,-44)
      for(let j=0;j<15;j++)rect('#defbfc67',range(-82,35),range(-145,-53),range(18,45),1.6)
      for(let j=0;j<4;j++){
        const u=j*41-77,h=range(26,72)
        poly('#bba7ae',u-27,-12,u,-h,u+41,-12)
        poly('#efd8d3',u-27,-12,u,-h,u+5,-16)
      }
      if(v<.27)pipe(34,-20,98,14)
    }else if(id==='ferry'){
      if(v>.48){
        c.rotate((v-.7)*2.1)
        oval('#0a132d7d',-9,-76,38,86)
        poly(black,-40,1,-46,-107,-16,-161,11,-101,7,1)
        poly(paint,-38,-14,-39,-102,-16,-150,6,-99,1,-14)
        for(let j=0;j<5;j++)rect(brass,-39,-27-16*j,44,7)
        line(cream,3,-44,-4,-46,-107,-16,-161,10,-101,7,-4)
        if(v>.67){rect(cream,-36,-94,40,49);rect('#374d5f',-30,-91,29,14);oval(brass,-15,-57,7)}
      } else {
        oval(blue,0,-50,9,8);rect(black,-4,-108,8,58);oval(hot,0,-105,12,7)
        wash(0,-105,48,39,'#f9924864')
        for(let j=0;j<5;j++)rect('#70d4c576',range(-27,1),range(-42,0),range(6,34),2)
      }
    } else if(id==='glass'&&v<.74){
      rect(blue,-88,-143,176,125)
      for(let j=0;j<3;j++){
        for(let k=-2;k<=2;k++)foliage(k*33,-97+j*41,range(.45,.9))
        rect('#0c2e39',-88,-98+41*j,176,16)
        rect('#328d83',-88,-98+41*j,176,3)
      }
      if(v<.3)tree(24,-7,1.05)
    } else {
      const span=Math.round(range(121,179)),l=-span/2,h=range(63,127)
      poly('#07162999',l,3,l+span+14,11,l+span+18,-h,l,-h)
      rect(shade,l,-h,span,h)
      rect(black,l-1,-h-8,span+2,17)
      poly(paint,l-6,-h,l+13,-h-54,l+span-14,-h-54,l+span+5,-h)
      for(let j=0;j<8;j++)line('#14203980',2,l+20*j,-h,l+13+(span-24)*j/8,-h-54)
      rect(accent,l-6,-h,span+11,2)
      if(id==='rope'&&v<.56){
        windowRow(l+7,-h+14,span-14,h*.53)
        fan(0,-49,42,v,7,brass)
      }else if(id==='rail'){
        rect('#35486b',l,-h,span,h)
        for(let j=1;j<8;j++)rect(blue,l+j*span/8,-h,5,h)
        rect(black,l,-h,span,11)
        rect(brass,l,-h,span,3)
        for(const s of [-1,1])oval(ink,s*span*.31,0,14)
        lettering('0'+Math.floor(v*10),0,-24,51,36,'#dcddae88')
      }else{
        windowRow(l+11,-h+15,span-22,h*.5,v<.3?'#629881':gold)
        rect('#1c2b41',l+7,-h*.3,span-14,7)
        if(id==='rain')awning(l-4,-h+31,span+4,Math.floor(v*3))
        if(id==='glass')foliage(-42,2,1)
      }
      if(v>.77)pots(l+6,4,.93)
    }
    c.restore()
  }


  function area(x,y){
    const d=districtAt(x,y)
    if(d.id!=='moon')return d.id
    if(y< -640 && Math.abs(x)<1400)return 'glass'
    if(y>1820 && Math.abs(x)<1400)return 'salt'
    return x<0?(y<733?'rope':'rain'):(y<733?'rail':'ferry')
  }
  const avenues=outerRoads.map(r=>{
    const [l,t,bottomX,b]=r
    const x=(l+bottomX)/2,y=(t+b)/2,w=bottomX-l,h=b-t
    const name=streets.find(s=>s.rects.includes(r))?.name||''
    return {r,x,y,w,h,name,id:area(x,y)}
  })
  function courtyard({rect:r,name,id}){
    const [l,t,u,b]=r,w=u-l,h=b-t,x=(l+u)/2,y=(t+b)/2
    const color=trades[id][2]
    rect('#0a183742',l,t,w,h)
    compass(x,y,Math.min(w,h)*.42)
    for(let j=0;j<5;j++){
      const a=l+w*j/5
      poly(color+'37',a,t,a+65,t,a+176,b,a+127,b)
    }
    if(h>w){
      for(const x of [l-6,u+6]){
        rect(ink,x-15,t,30,h)
        for(let v=t+2;v<b-30;v+=75) {
          rect('#4b5069',x-12,v,24,56)
          rect(color,x-12,v,4,56)
          if(id==='glass')foliage(x,v+55,.7)
          else pipe(x,v+59,54,12)
        }
      }
      painted(name.toUpperCase(),x,t-7,162,color)
    }else{
      rect(ink,l,t-79,w,78)
      for(let a=l;a<u-66;a+=99){
        windowRow(a+8,t-65,83,47,color)
        if(id==='rain')awning(a,t-30,99,2)
      }
      painted(name.toUpperCase(),x-(id==='rope'?197:0),t-26,157,color)
      rect(ink,l,b+6,w,25)
      rect(brass,l,b+6,w,3)
    }
    for(const px of [l,u])for(const v of [t,b]){
      rect(ink,px-10,v-66,20,68)
      rect(brass,px-6,v-66,3,68)
      oval(color,px,v-65,13,6)
    }
  }
  function blockTexture(n){
    rect('#15304a',0,0,n,n)
    for(let j=0;j<710;j++){
      const u=range(0,n),v=range(0,n),w=range(12,68)
      poly(colorOf(['#245d7366','#30758155','#1e395866','#09153288']),u,v,u+w,v-3,u+w*.8,v+3,u,v+range(2,8))
    }
  }
  function edges({r,x,y,w,h,name,id},visible){
    const across=w>h
    if(!name)return
    const d=across?w:h,k=(across?h:w)/2
    const color=trades[id][2]
    const base=across?x:y
    const n=Math.max(1,Math.floor(d/487))
    for(let j=0;j<n;j++){
      const along=base-d*.5+(j+.5)*d/n+(name==='Salt Road'&&j===0?218:0)
      for(const s of [-1,1]){
        const u=across?along:x+s*(k+21),v=across?y+s*(k+21):along
        if(!hit(visible,u,v,139,175)||outerRoads.some(other=>other!==r&&hit(other,u,v,20,21)))continue
        if(j===0&&s===-1){
          rect(ink,u-5,v-70,10,76)
          const label=name.toUpperCase()
          painted(label,u,v-60,Math.min(148,label.length*10),color)
        }else if(id==='glass'||id==='rain'&&s===1) {
          reset(hash(u,v));pots(u,v,1.15)
        }else lamp(u,v,.98)
        wash(u,v,105,86,color+'36')
      }
    }
    if(id==='rail'||name==='Rake Track'){
      for(const s of [-1,1]){
        const p=47*s
        if(across) {
          rect('#212738',r[0],y+p,w,7);rect('#79949e',r[0],y+p,w,2)
        }else{
          rect('#212738',x+p,r[1],7,h);rect('#79949e',x+p,r[1],2,h)
        }
      }
    }
  }
  function terrain(l,t,n){
    const visible=[l,t,l+n,t+n]
    rect(surface('basin',512,blockTexture),l,t,n,n)
    // Cargo is seeded by its address rather than by draw order. Even plants
    // crossing a cache boundary retain the same leaves after a return trip.
    for(let v=Math.floor((t-50)/226)*226;v<t+n+276;v+=226){
      for(let u=Math.floor((l-110)/215)*215;u<l+n+124;u+=215){
        seed=hash(u,v)
        const id=area(u,v),q=random()
        const water=(v>535&&v<815&&Math.abs(u)<4200)||id==='ferry'
        if(!water) {
          rect(trades[id][1]+'ca',u-108,v-201,216,227)
        }
        if(outerRoads.some(r=>hit(r,u,v-76,95,86)))continue
        if(districts.some(d=>d.id!=='moon'&&Math.abs(u-d.x)<421&&v-d.y<70&&v-d.y> -413))continue
        reset(hash(u,v))
        if(water)cargo('ferry',u,v,q)
        else if(q<.14)tree(u,v,1.3)
        else cargo(id,u,v,q)
      }
    }
    // The river continues uninterrupted under both workers' bridges.
    if(t<824&&t+n>520){
      rect(surface('river',512,blockTexture),l,527,n,292)
      for(const v of [524,808]){
        rect(ink,l,v,n,15);rect('#4c677d',l,v,n,6)
        rect('#9dbab8',l,v,n,1)
        for(let u=Math.floor(l/93)*93;u<l+n+16;u+=93){
          rect(black,u-4,v-18,8,21);oval(brass,u,v-18,6,3)
          line(ink,2,u,v-13,u+46,v-2,u+93,v-13)
        }
      }
    }
    const roads=avenues.filter(a=>hit(visible,a.x,a.y,a.w/2+155,a.h/2+200))
    for(const [d,col] of [[24,black],[18,'#688694'],[15,'#21344a'],[10,null]]){
      for(const {r,w,h,id} of roads)rect(col||roadSkin(id),r[0]-d,r[1]-d,w+2*d,h+2*d)
    }
    for(const a of roads)edges(a,visible)
    if(hit(visible,0,4890,80,370)){
      rect('#24445a',-65,4517,130,780)
      for(let j=0;j<17;j++){
        const y=4520+j*46
        poly('#222b43',-61,y+4,54,y,63,y+39,35,y+45,-55,y+46)
        poly('#917a83',-61,y+3,54,y,61,y+30,35,y+39,-55,y+38)
        line('#e0b299',2,-55,y+38,35,y+39,61,y+30)
      }
    }
    for(const room of interiors)if(hit(room.rect,l+n/2,t+n/2,n/2+219,n/2+170)){
      seed=hash(room.rect[0],room.rect[1]);courtyard(room)
    }
    for(const d of districts){
      if(d.id==='moon'||!hit(visible,d.x,d.y-136,490,358))continue
      reset(hash(d.x,d.y));stage(d)
    }
    rect(surface('grain',251,tooth),l,t,n,n)
  }
  function tradesAtWork(visible,t,shift){
    if(hit(visible,0,4907,112,412)){
      if(shift>0)rect('#1e769b5f',-65,4517,130,780)
      for(let j=0;j<17;j++){
        const x=Math.sin(j*54+t*1.14)*39
        oval('#82e5d57a',x,4560+j*46,19,2.5,1.5,0,Math.PI)
      }
    }
    if(hit(visible,-4380,-1114,168,110)){
      fan(-4380,-1125,85,t*.28,9,brass)
      fan(-4249,-1100,46,-t*.51,8,'#da774c')
    }
    if(hit(visible,4300,-2470,156,126)){
      const x=4300,y=-2529
      rect(ink,x-14,y,27,116)
      rect('#51788a',x-11,y,9,116)
      line(ink,17,x,y,x+80,y-26)
      line(hot,11,x,y,x+80,y-26)
      oval(blue,x,y,18);oval(brass,x,y,11)
      for(let i=0;i<4;i++){
        const a=(t*.25+i/4)%1
        c.globalAlpha=.25*(1-a)
        oval('#c2e2da',x+79+41*a,y-33-a*54,11+a*19,7+a*11)
      }
      c.globalAlpha=1
    }
    if(hit(visible,0,-3820,270,304)){
      const u=Math.sin(t*.38)*108
      for(const x of [-196,196]) {
        wash(x,-3830+u,72,158,'#8df2d451')
        line('#8decb836',4,x,-3830+u,x-65,-3740+u)
      }
    }
    if(hit(visible,3960,2100,472,90)){
      lean(3920+Math.sin(t*.21)*193,2074+Math.sin(t*1.5)*4,()=>{
        poly(ink,-126,0,121,0,84,37,-95,37)
        poly('#aa5037',-126,0,121,0,87,26,-95,26)
        rect('#61ad9e',-121,1,235,4)
        windowRow(-82,-31,161,29,gold)
        rect(ink,-54,-69,24,40);rect(brass,-54,-61,24,11)
        moon(0,15,8,cream)
        for(let j=0;j<6;j++)rect('#59b5b5aa',-85+36*j,43+5*Math.sin(t*1.2+j),36,2)
      })
    }
  }
  function drawDistricts(x,y,w,h) {
    const size=w*h>2621440?1024:512
    const left=Math.floor((x-w/2)/size),right=Math.floor((x+w/2)/size)
    const top=Math.floor((y-h/2)/size),bottom=Math.floor((y+h/2)/size)
    const ctx=c
    for(let v=top;v<=bottom;v++)for(let u=left;u<=right;u++){
      const key=size+':'+u+':'+v
      const a=u*size,b=v*size
      let img=tiles.get(key)
      if(img)tiles.delete(key)
      else{
        if(tiles.size>=26){
          const old=tiles.keys().next().value
          img=tiles.get(old);tiles.delete(old)
        }else img=sheet(514,514)
        context(img.getContext('2d',{alpha:false}))
        const s=512/size
        c.setTransform(s,0,0,s,1-a*s,1-b*s)
        terrain(a-1/s,b-1/s,size+2/s)
        context(ctx)
      }
      tiles.set(key,img)
      c.drawImage(img,0,0,514,514,a-size/512,b-size/512,size+size/256,size+size/256)
    }
  }


  function life(d,t,shift){
    lean(d.x,d.y,()=>{
      if(d.id==='rope'){
        fan(0,-246,122,t*.19,12,brass)
        fan(0,-246,67,-t*.33,9,'#9c5442')
        painted('S P I N D L E',0,-132,145)
      }else if(d.id==='ferry'){
        const beam=Math.sin(t*.74)
        poly('#fff4ac24',172,-378,172,-352,850*beam,152,720*beam-175,45)
        wash(170,-365,112,71,'#ffeab169')
      }else if(d.id==='rail'){
        c.save();c.translate(0,-291);c.rotate(t*.105)
        line(rust,2,0,8,0,-44);rivet(0,0,5);c.restore()
        for(let k=0;k<4;k++) {
          const u=(k*.25+t*.19)%1
          c.globalAlpha=.16*(1-u)
          oval('#9abfce',-158-u*99,-325-u*91,26+u*34,12+u*19)
        }
        c.globalAlpha=1
      }else if(d.id==='rain'){
        const p=Math.sin(t*1.47)
        oval('#ffb985',2,-145,24+p*8,6+p*2,2,.8,4.8)
        line(brass,6,3,-148,p*36+27,-196)
      }else if(d.id==='salt'){
        for(let i=-4;i<=4;i+=2){
          const v=(t*.31+i*.14+1)%1
          c.globalAlpha=.42*(1-v)
          oval('#ffecc1',i*58+v*16,-389+31*Math.abs(i)-69*v,16+v*14,7+14*v)
        }
        c.globalAlpha=1
      }else if(d.id==='glass'){
        for(let i=0;i<3;i++){
          const u=(t*.11+.33*i)%1
          wash(-95+u*226,-248-24*i,82,38,'#b5fff12b')
        }
      }
      const accent=trades[d.id][2]
      for(const s of [-1,1]) {
        const u=(Math.sin(t*.75)+s)*46
        poly(accent+'17',s*260,-122,s*260+10,-122,u+64,26,u-54,26)
        oval(accent+'19',u,26,57,21)
      }
    })
  }
  function weather(x,y,w,h,t,shift){
    if(shift===1){
      rect('#323a7624',x-w/2,y-h/2,w,h)
      c.beginPath()
      for(let i=0;i<136;i++){
        const u=x-w/2+(i*47.976*w+t*78)%w
        const v=y-h/2+(i*39.134*h+t*429)%h
        c.moveTo(u,v);c.lineTo(u+4,v+18)
      }
      c.strokeStyle='#97d7f05c';c.lineWidth=1.3;c.stroke()
    }else if(shift===2){
      rect(ramp(x-w/2,0,x+w/2,0,'#a4bcdd1a','#ffbf772e'),x-w/2,y-h/2,w,h)
    }
  }
  return function outer(ctx,{x,y,w,h,t=0,shift=0,reduced=false},center){
    context(ctx)
    const visible=[x-w/2,y-h/2,x+w/2,y+h/2]
    drawDistricts(x,y,w,h)
    if(hit(visible,65,853,680,1175)){
      c.save()
      // Keep the old banks. Cut only the ends of the three north/south
      // streets and the two side blocks where new routes touch Low Moon.
      c.beginPath()
      c.moveTo(-556,47);c.lineTo(-353,47);c.lineTo(-353,-291);c.lineTo(694,-291)
      c.lineTo(694,1587);c.lineTo(710,1587);c.lineTo(710,1916)
      c.lineTo(410,1916);c.lineTo(410,1948);c.lineTo(164,1948);c.lineTo(164,1823)
      c.lineTo(-164,1823);c.lineTo(-164,1995);c.lineTo(-379,1995);c.lineTo(-379,1906)
      c.lineTo(-594,1906);c.lineTo(-594,1587);c.lineTo(-556,1587);c.closePath()
      c.clip();center();c.restore()
      for(const u of [-555,693]){
        for(const [a,b] of [[45,235],[465,520],[822,869],[1100,1585]]){
          rect(black,u-6,a,12,b-a);rect('#839699',u-3,a,4,b-a)
          oval(brass,u,b,9,4);oval(brass,u,a,9,4)
        }
      }
      for(const u of [-550,-359]){
        rect('#13253d',u-6,-291,13,343);rect('#719594',u,-291,2,343)
        oval(brass,u,55,10,4)
      }
      for(const x of [-156,156]){
        rect(ink,x-8,1821,16,128);rect('#719594',x,1821,2,128)
      }
      for(const [x,y,angle] of [[-455,48,0],[0,1824,0],[-556,350,1.57],[-556,985,1.57],[694,350,1.57],[694,985,1.57]]){
        lean(x,y,()=>{
          c.rotate(angle)
          if(y>1800)c.scale(1.43,1)
          rect('#20374c',-98,-6,196,13);rect('#bf9366',-98,-5,196,2)
          for(let u=-90;u<=90;u+=20)rect('#d4a560',u,0,8,4)
        })
      }
    }
    for(const d of districts){
      if(d.id!=='moon'&&hit(visible,d.x,d.y-164,890,386))life(d,reduced?0:t,shift)
    }
    tradesAtWork(visible,reduced?0:t,shift)
    weather(x,y,w,h,reduced?0:t,shift)
  }
}
