// Bellwater • fixed scenery inked once, animated details printed on top.
import {makeOuterArt} from './outerArt.mjs'
const ink='#101629', tar='#0b1327', blue='#182542', indigo='#304068',
  gold='#ffb43f', butter='#ffe9b1', mint='#72e0c0', teal='#16777b',
  rust='#a34432', hot='#fa8151', tau=2*Math.PI
const X=-1600, Y=-800, W=3300, H=3400
let plate, c, openBanks=false
let seed=0
function rand() {seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
function pick(a){return a[Math.floor(rand()*a.length)]}
function sheet(w,h) {
  const a=document.createElement('canvas');a.width=w;a.height=h;return a
}
function rect(color,x,y,w,h) {
  c.fillStyle=color;c.fillRect(x,y,w,h)
}
function shape(fill,stroke,width,p) {
  c.beginPath();c.moveTo(p[0],p[1])
  for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1])
  if(fill){c.closePath();c.fillStyle=fill;c.fill()}
  if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
}
function poly(color,...p){shape(color,null,0,p)}
function line(color,width,...p){shape(null,color,width,p)}
function oval(color,x,y,rx,ry=rx,weight=0,a=0,b=tau){
  c.beginPath(); c.ellipse(x,y,rx,ry,0,a,b)
  if(weight){c.strokeStyle=color;c.lineWidth=weight;c.stroke()}
  else{c.fillStyle=color;c.fill()}
}
function wash(x,y,rx,ry,color) {
  c.save();c.translate(x,y);c.scale(rx,ry)
  const g=c.createRadialGradient(0,0,0,0,0,1)
  g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00')
  rect(g,-1,-1,2,2);c.restore()
}
function lettering(str,x,y,fits,h,color,face='Arial'){
  c.save()
  c.textAlign='center';c.font='900 '+h+'px '+face;c.fillStyle=color
  c.translate(x,y);c.scale(fits/c.measureText(str).width,1)
  c.fillText(str,0,0);c.restore()
}
function spark(x,y,b,color=butter){
  poly(color,x,y-b,x+b*.13,y-b*.13,x+b*.62,y,x+b*.13,y+b*.13,x,y+b,x-b*.13,y+b*.13,x-b*.62,y,x-b*.13,y-b*.13)
}
function moon(x,y,r,color){
  c.beginPath();c.arc(x,y,r,-1.18,1.18,true)
  c.bezierCurveTo(x-r*.65,y+r*.66,x-r*.65,y-r*.7,x+r*.38,y-r*.924)
  c.fillStyle=color;c.fill()
}
function pattern(w,h,paint){
  const ctx=c,a=sheet(w,h)
  c=a.getContext('2d');paint();c=ctx
  return c.createPattern(a,'repeat')
}
function grain(){
  const dust=pattern(263,263,()=>{
    const d=c.createImageData(263,263)
    for(let i=0;i<d.data.length;i+=4){
      const tone=rand()<.48?250:0
      d.data[i]=d.data[i+1]=d.data[i+2]=tone;d.data[i+3]=rand()**2*23
    }
    c.putImageData(d,0,0)
  })
  rect(dust,X,Y,W,H)
}
function compass(x,y,r) {
  c.save();c.translate(x,y);c.scale(r,r*.63)
  for(let i=0;i<16;i++){
    const len=i%4?i%2?.56:.75:1
    poly('#b4d5d02a',0,0,-.056,-.14,0,-len)
    poly('#071a3147',0,0,.056,-.14,0,-len)
    c.rotate(tau/16)
  }
  for(const n of [.24,.8,.84])oval('#adc6cb35',0,0,n,n,.014)
  oval('#18354c',0,0,.21)
  moon(0,0,.134,'#aebebe78')
  c.restore()
}
function paving() {
  rect('#19273f',X,Y,W,H)
  // Slates are offset on every course. Broken edges catch the window light.
  for(let y=40;y<1900;y+=21){
    for(let x=-850+rand()*40;x<860;x+=49){
      const tilt=rand()*1.2
      poly(pick(['#2c4562','#2d4963','#344c68','#304963','#354e6a','#304960']),
        x+2,y+1,x+49,y+tilt,x+49,y+20,x,y+21,x,y+4)
      if(rand()<.54)rect('#afded824',x+1,y+1,rand()*44,1)
      if(rand()<.26)rect('#12243e4a',x+8,y+7,rand()*23,1+rand())
    }
  }
  rect('#33587881',-820,40,1640,1870)
  wash(-65,1550,395,600,'#75d9d744')
  wash(100,912,550,238,'#78c6dd3f')
  wash(0,217,600,400,'#679ed466')
  compass(0,1492,126);compass(0,975,164)
  compass(535,1300,136);compass(-433,1260,105)
  // Painted pinstripe wrapping each block, leaves cross-streets open.
  for (const [x,w] of [[-321,151],[170,201]]) {
    for(let s=0;s<2;s++) {
      const d=6+5*s
      line('#a5ced066',s?1:2,x-d,1153,x-d,1394,x+w+d,1394,x+w+d,1153,x-d,1153)
    }
  }
  for (const s of [-1,1]){
    for(const a of [138,144]){
      line('#aac6c766',a===144?3:1,s*660,1564+a-138,s*a,1564+a-138,s*a,1825)
    }
    line('#accdd737',2,s*103,1366,s*103,1168)
    for (const y of [1180,1200,1334,1355]) spark(s*103,y,7,'#ccd9be80')
  }
  for(let i=0;i<610;i++) {
    const x=rand()*1250-540,y=rand()*1640+150
    for(let j=0;j<3;j++)rect(j===0?'#142c424a':'#94dcd226',x+rand()*19,y+rand()*9,rand()*24,1+rand()*2)
    if(rand()<.22)poly(pick(['#d49b47aa','#f07d5999','#86b1a4aa']),x,y,x+2,y-5,x+7,y-5,x+6,y-2)
  }
}
function chevrons(x,y,ang,color){
  c.save();c.translate(x,y);c.rotate(ang)
  for(const off of [0,13])poly(color,-20,off+5,0,off-6,20,off+5,0,off)
  c.restore()
}
function lamp(x,y,s=1){
  c.save();c.translate(x,y);c.scale(s,s)
  wash(0,4,91,58,'#ffab4561');oval('#10152999',2,2,18,6)
  rect(tar,-6,-17,12,17);rect(tar,-3,-74,6,60)
  rect('#bc784b',-3,-66,1.6,48)
  for (const h of [-69,-18,-11])rect('#c67947',-6,h,12,1.7)
  poly(tar,-8,-68,-14,-98,14,-98,8,-68)
  poly(gold,-6,-71,-10,-95,10,-95,6,-71)
  poly(butter,-6,-74,-8,-93,2,-93,2,-74)
  line(rust,2,3,-94,3,-70)
  poly(tar,-17,-97,0,-110,16,-97);oval(gold,0,-111,2)
  wash(0,-84,56,56,'#ff973e64')
  c.restore()
}
function pots(x,y,s=1) {
  c.save();c.translate(x,y);c.scale(s,s)
  oval('#080e2377',0,0,25,6)
  poly('#743745',-10,0,-16,-25,16,-25,11,0)
  poly('#c46346',-10,0,-14,-25,-2,-25,-5,0)
  rect('#f8955a',-17,-26,34,4)
  for(let i=0;i<21;i++){
    const u=rand()*68-34,v=-33-rand()*29+Math.abs(u)*.27
    poly(pick([teal,'#114459','#126263','#349b85']),-2,-24,u*.5-5,v+4,u,v,u*.7+5,v+7,3,-23)
    if(i%4===0)oval(pick([hot,gold]),u,v,3)
  }
  c.restore()
}
function tree(x,y,s=1) {
  c.save();c.translate(x,y);c.scale(s,s)
  oval('#08152a7a',16,-3,68,21)
  poly(tar,-8,0,-4,-54,-30,-86,0,-60,6,-130,10,-61,34,-91,7,-42,7,0)
  line('#86564c',3,-3,-1,-1,-57,-19,-79)
  for(let k=0;k<3;k++){
    const ox=[0,-22,24][k],oy=[-119,-92,-91][k]
    for(let j=0;j<38;j++){
      const a=rand()*tau,r=Math.sqrt(rand())*32
      const u=ox+Math.cos(a)*r,v=oy+Math.sin(a)*r
      const tone=pick(v<oy-13?['#18606c','#197679','#227477']:['#0d2a3b','#0a3747','#114253'])
      poly(tone,u-15,v,u-8,v-14,u+10,v-16,u+17,v-4,u+8,v+10,u-8,v+9)
      if(rand()<.42)poly(pick(['#459d86','#579485','#2a8685']),u-7,v+4,u-3,v-2,u+4,v-5,u,v+2)
    }
  }
  c.restore()
}


// Backlit shop interiors. Counters hold crockery, cut flowers or record sleeves.
function shopPane(x,y,w,h,kind){
  c.save();c.translate(x,y)
  rect(tar,-5,-6,w+10,h+11)
  rect('#d57349',0,0,w,h)
  poly('#ffc45f',0,0,w,0,w,h*.51,0,h*.85)
  poly(butter,0,0,w*.39,0,w*.05,h,0,h)
  line(rust,1.5,w*.41,0,w*.41,h*.24)
  oval(butter,w*.41,h*.26,6)
  poly(rust,w*.41-11,h*.25,w*.41-4,h*.17,w*.41+4,h*.17,w*.41+11,h*.25)
  for(let i=0;i<w-4;i+=9){
    const yy=h-12-rand()*13
    if(kind===0){
      rect('#713443',i,yy,7,h-yy)
      rect('#713443',i+2,yy-7,3,7)
      rect(gold,i,yy+3,6,4)
    } else if(kind===1) {
      line('#693749',2,i,h,i+4,yy)
      oval('#994842',i+4,yy,5)
    } else {
      poly(pick(['#763643','#173146','#964842']),i,h,i+2,yy,i+9,yy+3,i+9,h)
    }
  }
  if(kind===0 || kind===2){
    const u=w*.69,v=h*.49
    oval('#452c42',u,v,6.5,8)
    oval('#452c42',u-5,v-7,4.5)
    poly('#452c42',u-3,v,u+3,v+2,u+4,v+8,u+11,v+12,u+15,h,u-14,h,u-11,v+11,u-4,v+7)
    poly('#452c42',u+2,v-4,u+9,v+1,u+4,v+2)
  }
  rect(ink,0,h-7,w,8)
  rect(ink,w*.32,0,3,h)
  rect(ink,0,h*.32,w,3)
  rect('#8c4e3d',-6,h,w+12,5)
  rect('#ef9a56',-6,h,w+11,1)
  c.restore()
}
const works=[
  ['C O F F E E','#24556a','#a04441','#f69957','#8a4340'],
  ['F L O R A','#673e55','#187174','#76c7a8','#37526e'],
  ['4 5   R P M','#3c4163','#6a384a','#e8966e','#334065'],
  ['P I E R   6','#255169','#126876','#ace6c9','#184456'],
  ['C L U B   9','#6b3e4d','#913e3e','#f4a35c','#243557']
]
function tenement(x,y,w,h,kind){
  const [name,wall,cloth,accent,roof]=works[kind]
  c.save();c.translate(x,y)
  poly('#09152b80',-13,14,-19,-h+37,w,-h+43,w+45,32,28,25)
  rect(tar,-6,-h,w+12,h+4)
  rect(wall,0,100-h,w,h-100)
  poly('#0a183159',0,100-h,w,103-h,w,-70,0,0)
  for(let j=0;j<80;j++)rect(pick(['#071a282f','#ffb59721']),rand()*(w-18),110-h+rand()*(h-124),16,3)
  const top=104-h,rows=Math.floor((-top-108)/49),count=Math.floor(w/42)
  for(let j=0;j<rows;j++){
    const vy=top+j*49
    for(let i=0;i<count;i++){
      const u=(i+.5)*w/count
      rect(ink,u-14,vy+3,28,37)
      if(rand()<.67) {
        rect(pick([hot,gold,'#ed9153']),u-11,vy+6,22,31)
        poly(butter,u-11,vy+6,u+8,vy+6,u-11,vy+28)
        poly('#8a3240',u+11,vy+6,u+2,vy+6,u+9,vy+23,u+1,vy+37,u+11,vy+37)
        rect(ink,u-1,vy+6,2,31)
        rect(ink,u-11,vy+17,22,2)
      }else rect('#30495e',u-11,vy+6,22,4)
      rect(ink,u-16,vy+39,32,4)
      rect(accent,u-16,vy+39,32,1)
    }
  }
  rect(tar,-7,-109,w+14,31)
  line(accent,1,-4,-107,w+4,-107,w+4,-81,-4,-81,-4,-107)
  lettering(name,w/2,-88,w*.78,18,kind%2?mint:butter,kind===1?'Georgia':'Arial')
  for(const s of [0,w])rect(accent,s-1,-103,2,18)
  // Display, recessed door and awning.
  shopPane(11,-68,w*.55,51,kind)
  rect(tar,w*.55+20,-70,w*.45-30,70)
  rect('#964a41',w*.55+24,-65,w*.45-38,58)
  rect(gold,w*.55+27,-61,w*.45-44,29)
  rect(tar,w*.78+1,-65,3,61)
  oval(butter,w*.55+28,-24,2)
  rect('#505372',w*.55+13,-6,w*.45-16,9)
  rect('#99736d',w*.55+13,-6,w*.45-16,1.4)
  const n=kind===1?7:11
  for(let i=0;i<n;i++) {
    const a=w*i/n,b=w*(i+1)/n,s=(w+16)/n,u=s*i-8
    poly(i%2?accent:cloth,a,-79,b+.4,-79,u+s+.5,-59,u,-59)
    poly(i%2?accent:cloth,u,-59,u+s+.4,-59,u+s,-53,u+s*.5,-49,u,-53)
  }
  rect('#17153355',-8,-59,w+16,7)
  // Folded roofs, seams, chimney and a tiny wireless aerial.
  rect(ink,-10,-h,w+20,101)
  poly(roof,-6,-h+92,14,-h+2,w-16,-h+2,w+6,-h+92)
  poly('#0b193a66',-6,-h+92,14,-h+2,w*.6,-h+2,w*.35,-h+92)
  for(let j=6;j<91;j+=9) {
    const a=14-j*.22
    rect('#0913294d',a,-h+j,w-2*a,2)
    rect('#d1d3c222',a,-h+j,w-2*a,.8)
  }
  for(let j=0;j<5;j++){
    line(blue,3,14+(w-29)*j/4,-h+2,-6+(w+12)*j/4,-h+92)
  }
  rect('#597081',-9,-h+94,w+18,2)
  const q=kind%2?w-47:32
  poly('#09143580',q,-h+43,q+21,-h+32,q+60,-h+55,q+26,-h+57)
  rect('#553848',q,-h-14,22,57)
  rect('#8b4a4a',q,-h-14,8,57)
  rect(ink,q-3,-h-18,28,8)
  rect('#af6b58',q-3,-h-18,28,2)
  line(ink,2,w-q,-h+29,w-q,-h-29)
  for(let j=0;j<3;j++)rect(ink,w-q-15,-h-22+j*7,30,2)
  poly('#ffc15b21',13,-17,w*.55+11,-17,w*.8,43,-32,71)
  wash(w*.35,-38,w*.61,90,'#ff8e3154')
  wash(w*.35,18,w*.67,59,'#ffad3d46')
  for(let i=0;i<24;i++)rect('#ffbe784a',rand()*w*.64,5+rand()*51,rand()*20+4,1.5)
  c.restore()
}

// The copper ribs double as queue rails. The quay gets two strings of lamps.
function sea(){
  const water=pattern(709,301,()=>{
    rect('#103954',0,0,709,301)
    for(let j=0;j<1450;j++){
      const x=rand()*709,y=rand()*301,b=rand()*57
      poly(pick(['#268d9133','#2998a34d','#0d28415c','#0a234556']),x,y,x+b,y-3*rand(),x+b*.82,y+3,x+4,y+2+rand()*5)
    }
  })
  rect(water,X,541,W,272)
  rect('#06143285',X,539,W,44)
  for(const [u,color] of [[-562,hot],[-334,gold],[-173,butter],[36,'#75cdc7'],[295,mint],[458,hot],[590,gold],[755,mint]]){
    wash(u,562,84,228,color+'56')
    for(let k=0;k<75;k++){
      const d=rand()*203,x=u+(rand()-.5)*(d*.31+27)
      rect(color+(d>90?'33':'78'),x,558+d,rand()*32,rand()*3)
    }
  }
  for(const y of [534,807]){
    rect(ink,X,y-6,W,20)
    rect('#577283',X,y-4,W,8)
    rect('#a0c3b5',X,y-5,W,2)
    for(let x=-891;x<956;x+=46)rect(blue,x,y-4,1.5,8)
    let last
    for(let x=-895;x<948;x+=65){
      if((x>-300&&x<-170)||(x>277&&x<593)) {last=0;continue}
      if(last)line(tar,3,last,y-21,x-39,y-11,x-24,y-11,x,y-21)
      oval(tar,x,y-1,11,5);rect(tar,x-6,y-27,12,26)
      rect('#6c4c48',x-5,y-24,3,20)
      oval('#c38757',x,y-27,8,3)
      last=x
    }
  }
  // Bridge planks are slightly bowed. Forged arches cross in front of them.
  rect('#081b389e',-296,540,151,261)
  rect(tar,-285,513,100,315)
  for(let j=0;j<22;j++){
    const y=515+j*14
    rect(pick(['#814646','#864444','#854b46']),-276,y,82,13)
    rect('#c98558',-276,y,82,1.5)
    rect('#be765a',-264+rand()*40,y+4,16,1)
    for(const x of [-267,-204])oval(tar,x,y+4,1.5)
  }
  for(const s of [-1,1]){
    const x=-235+43*s
    rect('#b65b40',x-5,507,10,322)
    rect('#ffb264',x-3,507,2,322)
    for(let i=0;i<2;i++){
      let prev=0
      for(let j=0;j<=8;j++){
        const y=511+i*154+j*19.25
        const v=x+s*(8+17*Math.sin(j*Math.PI/8))
        line(ink,7,x,y,v,y-30)
        line('#9e4f3e',4,x,y,v,y-30)
        if(j){
          line(tar,12,prev,y-49.25,v,y-30)
          line('#c66f47',7,prev,y-49.25,v,y-30)
          line('#f7ac68',2,prev,y-49.25,v,y-30)
        }
        prev=v
      }
      lamp(x+s*6,511+i*154,.79)
    }
    lamp(x+s*6,822,.91)
    rect('#633a3a',x-10,775,20,5)
    rect(gold,x-10,775,20,1)
  }
  for(const x of [-260,-246,-232,-218])rect('#ffe78090',x,775,8,3)
  wash(-235,840,112,120,'#ff984a54')
  chevrons(-235,859,0,'#ffcf7abb')
  chevrons(-235,608,0,'#ffcf7a99')
  rect('#061632a6',290,540,329,272)
  rect(blue,305,514,270,310)
  for(let y=513;y<820;y+=16){
    rect(pick(['#22636d','#206573','#20616c']),306,y,269,15)
    rect('#489387',306,y,269,1)
    rect('#153f57',rand()*170+347,y,1,16)
    rect('#114658',329+rand()*174,y+4,51,1)
    rect('#40868c',329+rand()*174,y+11,51,1)
  }
  for(const x of [312,568]){
    rect(teal,x-6,510,12,314)
    rect(mint,x-4,510,3,314)
    rect('#64b1ad',x+(x>440?-26:23),514,2,303)
    for(let j=0;j<5;j++) {
      const y=518+j*75,u=x+(x>440?10:-10)
      rect(tar,u-5,y-80,10,81)
      rect('#48646b',u-3,y-78,2,78)
      if(j){
        line(ink,3,u,y-145,x,y-113,u,y-70)
        for(let k=0;k<3;k++){
          const v=y-130+k*26,light=k===1?hot:butter
          wash(x,v,49,56,(k===1?gold:mint)+'80')
          oval(light,x,v,8,10)
          rect('#bb6348',x-4,v-12,8,3)
          rect('#bb6348',x-4,v+9,8,2)
          rect('#ffce77',x-8,v,16,1)
        }
      }
      oval(gold,u,y-80,4)
    }
  }
  wash(440,817,201,150,'#27e8b347')
  chevrons(440,859,0,'#96e7cfbd')
  chevrons(440,597,0,'#96e7cf88')
  compass(440,692,77)
  // An idle passenger launch is anchored in the middle reach.
  wash(65,686,156,49,'#0a172dc7')
  for(let i=0;i<72;i++) {
    const j=i%4,d=rand()
    const x=11+j*27+(rand()-.5)*(d*36+24)
    rect(d<.6?'#ffb15b5e':'#f5985a38',x,693+79*d,6+18*rand(),rand()*3)
  }
}
function ferry(x,y){
  c.save();c.translate(x,y)
  poly(tar,-105,-13,-54,-35,82,-32,109,-17,78,6,-58,12)
  poly('#943e37',-105,-13,-57,-3,60,-6,109,-17,80,1,-53,8)
  line('#db9960',3,-107,-15,-58,-6,60,-9,110,-19)
  poly('#435569',-78,-19,-51,-35,74,-36,95,-22,58,-15,-47,-13)
  rect('#192540',-55,-55,115,36)
  for(let i=0;i<4;i++){
    const u=-45+i*26
    rect(gold,u,-48,19,21)
    poly(butter,u,-48,u+15,-48,u+6,-27,u,-27)
    rect('#7e4143',u,-41,19,2)
  }
  rect('#dfa359',-66,-60,136,6)
  poly('#287b7f',-66,-60,-39,-77,53,-75,70,-60)
  rect(tar,-32,-97,22,31);rect(hot,-32,-87,22,9)
  rect(ink,-35,-99,28,5)
  line(ink,3,26,-69,26,-112)
  poly(hot,26,-109,54,-104,26,-98)
  for(const u of [75,-73]){
    oval(ink,u,-16,11)
    oval('#dd9b60',u,-16,8,8,3)
  }
  wash(0,-36,104,68,'#ffa73946')
  c.restore()
}

function skyline(){
  rect('#101832',X,Y,W,842)
  wash(0,65,1200,540,'#66639a9c')
  for(let i=0;i<280;i++) {
    const x=X+rand()*W,y=-520*rand()
    if(i%19)spark(x,y,1+rand()*2,'#fce0aaac')
    else spark(x,y,7,hot)
  }
  for(let j=0;j<3;j++){
    for(let x=X;x<X+W;){
      const w=46+rand()*68,t=-193+j*69-rand()*113
      const color=['#253256','#1b2845','#101933'][j]
      rect(color,x,t,w,41-t)
      rect(color,x+14,t-15,w-29,15)
      rect(color,x+18,t-38,4,24)
      if(rand()<.36) {
        rect(color,x+w*.52,t-61,4,50)
        oval('#f9926c',x+w*.52+2,t-61,2.4)
      }
      for(let u=x+8;u<x+w-10;u+=11)for(let v=t+10;v<40;v+=19){
        if(rand()<.31)rect(pick(['#e6ae6966','#92d9c478','#5a7e9488']),u,v,5,10)
      }
      x+=w-2
    }
  }
  rect('#18263c',X,40,W,15)
  rect('#487486',X,51,W,2)
}
function shell() {
  for (let i=0;i<17;i++) {
    const a=(i+1)*Math.PI/18,u=Math.cos(a),v=Math.sin(a)
    const end=i%2?364:415
    poly('#ffd08f18',0,112,u*end-v*7,112+v*end*.77,u*end+v*7,112+v*end*.77)
    spark(u*end,112+v*end*.77,i%2?6:13,'#ffe1ac80')
  }
  for(const r of [321,327])oval('#ffdea663',0,174,r,r*.52,1.4,0,Math.PI)
  wash(0,67,510,283,'#69dccc49')
  // The corona uses eleven individually fluted shell panels.
  c.save();c.translate(0,84);c.scale(1,.694)
  for(let i=-5;i<=5;i++){
    c.save();c.rotate(i*tau/22)
    const d=276-1.35*i*i
    for(let j=0;j<2;j++) {
      const m=d-j*12,color=j?pick(['#176679','#2b7084','#245673']):'#e89455'
      poly(color,0,0,-m*.146,-m*.914,-m*.109,-m*.965,-m*.041,-m,m*.041,-m,
        m*.109,-m*.965,m*.146,-m*.914)
    }
    poly('#0b2d4f',0,0,-d*.133,-d*.876,-d*.083,-d*.927,-6,0-d*.949)
    poly('#38928e',0,0,8,-d*.944,d*.07,-d*.919)
    line('#88d3b5',2.7,0,0,-d*.136,-d*.914)
    line('#ffce72',3,0,0,0,4-d)
    for (let j=0;j<4;j++)oval(butter,-d*.082+j*d*.055,13-d+Math.abs(j-1.5)*4,2.8,4.4)
    c.restore()
  }
  c.restore()
  // Concentric proscenium, hanging copper moon and midnight backdrop.
  for(const [r,color] of [[211,ink],[202,'#dd734a'],[196,gold],[192,ink],[180,'#32547b'],[167,'#16243e']]){
    oval(color,0,69,r,r*.62,0,Math.PI,tau)
  }
  for(let i=0;i<40;i++){
    const a=(i+.5)*Math.PI/40
    oval(butter,186*Math.cos(a),69-115*Math.sin(a),2.6)
  }
  for(let i=0;i<58;i++){
    const x=rand()*290-145,y=rand()*79-28
    if(y>-28+x*x*.0027)spark(x,y,rand()*5+1,'#ffe9b19b')
  }
  line('#f3b657',2,0,-35,0,-22)
  oval(gold,0,10,34,34,1.6)
  moon(-1,10,29,gold);spark(13,6,14);spark(4,23,6)
  wash(0,6,89,78,'#ffaf3f56')
  for (const s of [-1,1]){
    c.save();c.scale(s,1)
    poly('#832f44',142,8,157,-6,202,29,237,87,146,87,165,48)
    poly('#bb4a42',139,7,159,-7,190,55,195,88,173,88,176,52)
    poly('#592943',169,10,193,39,224,82,201,82)
    line(gold,3,143,2,168,48,147,81)
    line(gold,6,164,46,204,52)
    c.restore()
  }
  // Each lip of the stage is visible below the dancers.
  c.save()
  c.beginPath();c.rect(-340,61,680,260);c.clip()
  oval('#14223f',0,176,311,137)
  for(let j=0;j<4;j++){
    const k=3-j,r=245+16*k
    oval('#172138',0,145+k*14,r,113)
    oval(j===3?'#824a4b':'#465278',0,135+k*14,r,113)
    oval(j===3?gold:'#c39d78',0,135+k*14,r,113,2,0,Math.PI)
  }
  c.save();c.beginPath();c.ellipse(0,135,245,113,0,0,tau);c.clip()
  for(let j=0;j<15;j++){
    const y=61+j*13
    rect(pick(['#925452','#945450','#894c4c']),-248,y,496,12)
    rect('#c8865a',-248,y,496,1)
    for(let u=-254+rand()*95;u<240;u+=110)rect('#613f47',u,y,1.6,13)
  }
  wash(0,90,264,185,'#ffb65189')
  oval('#ffd28499',0,155,212,79,2)
  oval('#ffd28499',0,155,207,74,1)
  c.restore()
  c.restore()
  for (const x of [-231,231]){
    rect(tar,x-21,36,42,78)
    rect('#354768',x-18,39,36,72)
    for(const y of [58,90]){oval(ink,x,y,16);oval('#6e6b71',x,y,11,11,2);oval(blue,x,y,7)}
    rect(gold,x-18,39,36,2)
  }
  for (let j=0;j<21;j++){
    const a=(j+.5)*Math.PI/21
    oval(gold,245*Math.cos(a),141+113*Math.sin(a),3.4)
  }
  for(const x of [-358,358,-516,554]) {
    lamp(x,Math.abs(x)>400?340:199,1.29)
    if(!openBanks||x===358)tree(x+Math.sign(x)*45,Math.abs(x)>400?298:126,1.18)
  }
}

function glasshouse(x,y){
  c.save();c.translate(x,y)
  poly(ink,-48,2,-48,-34,-16,-71,48,-71,48,2)
  poly('#196571',-42,-34,-14,-67,44,-67,15,-34)
  poly('#64b1a0',-42,-34,-14,-67,4,-67,-24,-34)
  poly('#296078',22,-34,44,-60,44,-36)
  rect('#ad593e',-44,-30,88,27)
  rect('#fdc86b',-44,-30,88,18)
  for(let j=0;j<4;j++) {
    const u=-33+j*22,v=-6-(j%3)*6
    poly('#244249',u,0,u-9,v-4,u-1,v+1,u,v-8,u+3,v+1,u+11,v-3,u+5,0)
    rect(ink,u+8,-30,3,28)
    if(j<3)line(ink,3,u+5,-33,u+34,-67)
  }
  line('#88d3b5',1.5,-45,-34,-14,-69,42,-69)
  rect(ink,-48,-4,92,6)
  wash(0,-18,85,49,'#ffbc5059');c.restore()
}
function roofCat(x,y) {
  c.save();c.translate(x,y)
  oval('#0b1429ac',4,1,26,5)
  oval(tar,-5,-6,14,8)
  oval(tar,3,-12,9,11)
  oval(tar,7,-21,9,7)
  poly(tar,-1,-22,-1,-32,6,-26,13,-31,16,-20)
  oval(gold,5,-21,1.2);oval(gold,12,-21,1.2)
  c.beginPath();c.moveTo(-12,-6);c.bezierCurveTo(-32,-5,-20,19,-33,18)
  c.lineCap='round';c.lineWidth=4;c.strokeStyle=tar;c.stroke()
  c.restore()
}

function shopSign(x,y,flip) {
  c.save();c.translate(x,y);c.scale(flip?1:-1,1)
  line(ink,6,-55,-55,0,-55,0,-20)
  line(ink,4,-44,-29,-20,-54)
  oval(ink,0,0,31)
  oval(flip?gold:mint,0,0,27,27,2)
  if(flip) {
    moon(-1,0,19,gold);spark(9,-1,10)
  } else {
    oval(mint,0,0,19,19,1)
    oval(mint,0,0,14,14,1)
    oval(hot,0,0,8);oval(ink,0,0,2)
    line(butter,3,14,-18,15,4,10,11)
  }
  wash(0,0,78,78,(flip?gold:mint)+'42')
  c.restore()
}
function streets(){
  // Rear tenements lose their window light beyond the playable blocks.
  for (const x of [-1045,-800,932,1178])for(const y of [327,571,1120,1399,1641,1980]){
    tenement(x,y,222,272,pick([2,3,4]))
  }
  for(const x of [-902,895])rect('#0b16349e',x<0?X:x,0,x<0?810:850,522)
  for(const x of [-900,916])rect('#0b16349e',x<0?X:x,805,x<0?822:798,1486)
  for (const [u,k] of [[-781,4],[701,3]]){
    tenement(u,255,205,263,k)
    tenement(u,511,205,253,2)
    tenement(u,1103,208,266,3)
    tenement(u,1363,206,258,k)
    tenement(u,1645,210,272,1)
  }
  c.save()
  if(openBanks){c.beginPath();c.rect(0,0,1,1);c.clip()}
  for(const [x,y,s] of [[-559,491,1.1],[684,485,1.2],[-562,1040,1],[700,1120,1.25],[-559,1468,1.3],[703,1528,1.25]])tree(x,y,s)
  c.restore()
  for(const [x,y] of [[-492,519],[94,518],[644,522],[-527,1188],[663,1250],[-538,1547],[657,1566]])lamp(x,y)
  tenement(-315,1381,141,227,0)
  tenement(174,1382,192,229,1)
  glasshouse(258,1237)
  roofCat(-243,1245)
  pots(-176,1393,.97);pots(185,1398,1.1);pots(216,1400,.7);pots(362,1394)
  lamp(-319,1398);lamp(364,1400)
  shopSign(-152,1270,true)
  // Foreground homes frame the drummer at the southern end of Wick Lane.
  for(const [x,w,k,h] of [[-807,200,2,310],[-583,191,3,290],[-369,193,4,379],[176,216,2,334],[418,281,0,306],[723,188,3,309]]){
    tenement(x,h+1608,w,h,k)
    if(k===0||k===3)tree(x+52,1604,1.12)
  }
  glasshouse(-292,1696)
  if(!openBanks){
    for(let i=0;i<6;i++)tenement(-680+i*254,2231,236,325,(i+1)%5)
    rect('#0a17303f',-1000,1958,2100,350)
  }
  for(let i=0;i<4;i++) {
    for(let j=0;j<3;j++) {
      const y=1640+9*j+i*51
      rect(ink,155,y,12,3)
      rect('#db834d',162,y,6,2)
    }
  }
  // Brass entry rails, footlights, a large hanging record.
  for(const x of [-163,163]){
    rect('#13253d',x-4,1599,8,225)
    rect('#6993a1',x,1601,1,225)
    lamp(x,1616,1.14)
    lamp(x,1827,1.1)
  }
  shopSign(141,1731,false)
  pots(-159,1774,1.3)
  line('#374965',14,-172,1835,172,1835)
  for(let x=-140;x<144;x+=40)rect(ink,x,1825,4,17)
  rect('#172940',-162,1846,325,59)
  rect('#456376',-161,1841,324,3)
  lettering('W I C K    L A N E',0,1885,220,27,'#8db6ba')
  for(const x of [-131,131])spark(x,1876,15,gold)
  chevrons(0,1548,0,'#ffdf93ae')
  chevrons(0,1230,0,'#ffdf93ae')
  chevrons(-136,991,-Math.PI/2,'#ffce72a6')
  chevrons(126,991,Math.PI/2,'#83e3cda6')
}

function inkPlate(){
  seed=1081
  const a=plate||sheet(W,H)
  c=a.getContext('2d',{alpha:false})
  c.setTransform(1,0,0,1,-X,-Y)
  paving();skyline();streets();sea()
  for(const x of [-492,-112,208,664])lamp(x,822)
  shell();grain()
  return a
}
function activity(x,y,w,h,t,beat,reduced,depth){
  const top=y-h*.5,bottom=y+h*.5,pulse=reduced ? .3 : Math.pow(1-beat%1,2)
  if(top<1150&&bottom>1030){
    for(let j=0;j<6;j++) {
      const p=(j/6+t*.34)%1
      c.globalAlpha=.24*(1-p)
      oval('#d3d5cd',-272-37*p+Math.sin(j+t)*3,1131-p*77,4+11*p,6+9*p)
    }
    c.globalAlpha=1
  }
  if(depth && bottom>370 && top<1160) {
    relief(x,y,w,h,t,reduced)
  } else if(bottom>500&&top<820) {
    for(let i=0;i<360;i++){
      const u=(i*179.23)%1900-920+Math.sin(t+i)*9
      const v=554+(i*97.378)%236+Math.sin(t*2+i)*1.6
      if(u<x-w*.5-30||u>x+w*.5 || (u>-330&&u<-153) || (u>265&&u<605)) continue
      const length=10+Math.sin(i*31+t*2)*10
      rect(i%7?'#7eead941':'#ffca736c',u,v,length,1.6)
    }
    const u=59+Math.sin(t*.45)*5,v=685+Math.sin(t*1.73)*2
    ferry(u,v)
    for(let i=0;i<5;i++) {
      const k=(t*.38+i*.2)%1
      c.globalAlpha=.17*(1-k)
      oval('#98cfc9',u-21-k*73,v-108-k*48,6+k*17,6+k*10)
    }
    c.globalAlpha=1
  }
  if(top<258){
    for(const s of [-1,1]){
      const u=s*208,v=s*(41+Math.sin(beat*Math.PI/8)*38)
      poly('#ffe6a716',u-6,20,u+6,20,v+62,164,v-62,164)
      oval('#ffca7216',v,164,62,23)
      wash(u,20,64,64,'#ffdc7364')
    }
    c.globalAlpha=pulse*.61
    wash(0,2,159,102,'#ffe9b16e')
    c.globalAlpha=1
  }
}
const drawOuter=makeOuterArt({
  use:ctx=>{c=ctx},reset:n=>{seed=n},
  rect,poly,line,oval,spark,wash,ramp,lettering,lamp,moon,tree,pots,sheet,compass
})
export function drawHarbor(ctx,opts) {
  const {x,y,w,h,t=0,beat=0,reduced=false,depth=false,tour=false}=opts
  ctx.save()
  function center(){
    if(!plate || openBanks!==tour){
      openBanks=tour
      plate=inkPlate()
    }
    c=ctx
    const l=Math.max(X,Math.floor(x-w/2)-1),r=Math.min(X+W,Math.ceil(x+w/2)+1)
    const u=Math.max(Y,Math.floor(y-h/2)-1),b=Math.min(Y+H,Math.ceil(y+h/2)+1)
    if(l>=r||u>=b)return
    c.drawImage(plate,l-X,u-Y,r-l,b-u,l,u,r-l,b-u)
    activity(x,y,w,h,reduced?0:t,reduced?0:beat,reduced,depth)
  }
  if(tour)drawOuter(ctx,opts,center)
  else center()
  ctx.restore();c=null
}

// The comparison uses one shared ground plate. The thin relief layer contains
// waterline masonry, cross-light and the cast shadows of the projecting rails.
let dock, boatSkin
function ramp(x,y,u,v,...colors){
  const g=c.createLinearGradient(x,y,u,v)
  colors.forEach((col,j)=>g.addColorStop(j/(colors.length-1),col))
  return g
}
function layer(width,height,ox,oy,scale,draw){
  const ctx=c,a=sheet(width*scale,height*scale)
  c=a.getContext('2d')
  c.scale(scale,scale);c.translate(-ox,-oy)
  draw()
  c=ctx
  return a
}
function jetties(){
  seed=614
  for(const [a,b] of [[-792,-299],[-158,286],[610,872]]){
    // A cut-stone quay wall set down into the river.
    rect(ramp(0,543,0,626,'#050e20df','#06173668','#132e4600'),a,543,b-a,83)
    rect(ramp(0,546,0,573,'#384461','#10172e','#092338'),a,546,b-a,27)
    rect('#577989',a,546,b-a,2)
    for(let i=a+9;i<b-44;i+=46) {
      rect('#091627',i,548,3,24)
      rect('#51728488',i+3,548,2,22)
      rect('#143052',i+4,550,39,3)
      if(rand()<.37) rect('#508a8a77',i+15,571,29,2)
    }
    for(let i=a+30;i<b-15;i+=125) {
      poly('#09112599',i-10,552,i+16,549,i+44,584,i-8,583)
      rect(ramp(i-8,0,i+9,0,'#406479','#1d394f','#081729'),i-8,545,17,37)
      rect('#58888e',i-8,546,14,2)
      rect('#366263',i-8,570,16,3)
      oval('#356673',i,583,17,2)
      oval('#101d38',i,581,13,2)
    }
    rect(ramp(0,747,0,803,'#06193000','#08193468','#09132ed6'),a,747,b-a,55)
  }
  for(const [x,d,color] of [[-235,43,gold],[440,130,mint]]) {
    const l=x-d,r=x+d
    c.save()
    c.beginPath();c.rect(l+4,516,r-l-8,305);c.clip()
    rect(ramp(l,0,r,0,'#14213d85','#1c2c3e00','#15223e89'),l,516,r-l,305)
    for(const s of [-1,1]){
      const edge=x+s*d
      for(let j=0;j<4;j++) {
        const y=525+75*j
        poly('#0b1f3f59',edge,y,edge-s*d*.45,y+28,edge-s*d*.43,y+41,edge,y+18)
        wash(edge-11*s,y+12,d*.87,54,color+'44')
      }
      for(let j=0;j<36;j++){
        const y=520+rand()*290,k=rand()**2
        const u=edge-s*(4+k*d*.44)
        rect(color+'44',u,y,rand()*d*.24*-s,1.6+rand()*2.4)
      }
    }
    for(const base of [517,666,815]){
      const y=base+8
      for(const u of [l,r]){
        poly('#0718346a',u-6,y,u+7,y,u+47,y+59,u+41,y+62)
        oval('#09142880',u,y,14,6)
        wash(u,y+5,92,78,color+'32')
      }
    }
    // Diagonal pools break at the seams between the deck boards.
    c.beginPath();c.rect(l+6,518,2*d-12,300);c.clip()
    for(const y of [435,589,742]){
      c.save();c.translate(l,y);c.transform(1,.64,0,1,0,0)
      rect(ramp(0,0,0,83,'#ffd87600',x<0?'#ffb74944':'#84f7d93a','#daf2cb00'),0,0,d*2,84)
      c.restore()
    }
    c.restore()
  }
  for (const [x,y,color] of [[-284,820,gold],[-186,820,gold],[-112,822,gold],[208,822,gold],[307,817,mint],[572,817,mint]]) {
    wash(x+6,y+45,68,111,color+'43')
    for(let j=0;j<39;j++){
      const k=rand(),u=x+(rand()-.5)*(k*68+19)
      rect(color+(k>.5?'28':'43'),u,y+6+k*89,7+rand()*17,1.1+rand()*2.7)
    }
    poly(ramp(0,y,0,y+92,'#09162e69','#09162e00'),x-6,y,x+5,y,x+32,y+86,x+23,y+92)
  }
  // Warm and cool spill on the two sides of the painted compass.
  wash(-233,967,231,175,'#ff9f322b');wash(445,1001,245,171,'#58f0d029')
  wash(65,744,216,101,'#07173390')
}
function relief(x,y,w,h,t,reduced) {
  if(!dock)dock=layer(1664,800,-792,370,1,jetties)
  c.drawImage(dock,-792,370)
  if(y+h/2<487 || y-h/2>830)return
  launch(x,y,t,reduced)
}
export function drawFront(ctx,{x,y,w,h,t=0,reduced=false,depth=false,replaceCopper=false}){
  if(!depth||y+h/2<370||y-h/2>840)return
  c=ctx;c.save()
  ironwork(x,y,w,h,reduced?0:t,reduced,replaceCopper)
  c.restore();c=null
}

function cabin() {
  // Sheer line, lapstrakes and a brass rubbing strip.
  c.beginPath();c.moveTo(-113,-20)
  c.bezierCurveTo(-72,-55,76,-44,117,-28)
  c.quadraticCurveTo(107,-4,82,8)
  c.bezierCurveTo(52,15,-54,18,-71,12)
  c.quadraticCurveTo(-101,1,-113,-20)
  c.fillStyle=ramp(0,-34,0,14,'#42627a','#1d3850','#15213e','#040e23')
  c.fill()
  c.beginPath();c.moveTo(-110,-14)
  c.bezierCurveTo(-66,0,81,-6,115,-24)
  c.quadraticCurveTo(109,-8,84,2)
  c.bezierCurveTo(71,9,-52,15,-74,7)
  c.closePath()
  c.fillStyle=ramp(-98,0,106,-28,'#632d38','#c25d41','#a94330','#67303b','#261e36');c.fill()
  c.beginPath();c.moveTo(-112,-16);c.bezierCurveTo(-66,-1,81,-6,116,-26)
  c.lineWidth=4;c.strokeStyle=ramp(-89,0,80,0,'#b55e3f',butter,'#d48543',gold,'#a76b45');c.stroke()
  for(let i=0;i<12;i++)oval('#f1a571',-62+12*i,1-.033*i*i,1.3)
  for(const x of [-96,78,98])line('#c28f62',2,x,-17,x,-35)
  line('#ffcc85',2,68,-30,98,-35,106,-37)
  line('#a6795d',2,-96,-35,-54,-34)
  // A second plane of side glass and eaves.
  poly('#131f35',-58,-63,56,-63,75,-77,75,-37,56,-22,-58,-19)
  poly('#2e4b5a',57,-60,74,-75,74,-37,57,-24)
  poly('#c87642',61,-57,71,-66,71,-43,61,-36)
  poly('#febb64',62,-52,70,-58,70,-48)
  rect(ramp(0,-62,0,-20,'#0f1c30',indigo,'#2b4353'),-57,-61,114,40)
  for(let i=0;i<4;i++){
    const u=-49+i*26
    rect('#0d1c31',u-2,-57,23,31)
    rect(ramp(0,-54,0,-27,'#f2a849','#fff0b5','#eda757'),u,-55,19,26)
    poly('#fff0b8',u,-54,u+14,-54,u,-34)
    if(i===0||i===2){
      oval('#73403f',u+10,-40,4)
      oval('#73403f',u+9,-32,7,5)
    }
    rect('#8a563a',u,-48,19,2)
    rect('#eb9352',u-2,-28,23,1.7)
  }
  poly('#134056',-68,-66,-46,-84,72,-84,83,-78,60,-62,-66,-60)
  poly(ramp(0,-84,0,-64,'#25787d','#4f9b92'),-67,-66,-46,-83,78,-83,58,-66)
  for(let i=0;i<5;i++)line('#82be9e',1.8,-54+i*23,-66,-35+i*23,-82)
  line('#e6a448',4,-68,-64,59,-64,83,-80)
  line(butter,1,-67,-65,57,-65)
  rect(ramp(-34,0,-9,0,'#102338','#493342','#0a1629'),-34,-106,25,33)
  rect(ramp(-34,0,-9,0,'#92333b','#ec7950','#8b3431'),-34,-97,25,10)
  oval(tar,-21,-106,15,5);oval('#714442',-21,-106,12,3)
  line('#101529',3,33,-74,33,-120)
  oval(gold,33,-121,2)
  for(const u of [75,-73]){
    const v=u<0?-11:-19
    oval('#0a172b',u,v+2,12,13)
    oval('#d67a48',u,v,8.6,9,4.5)
    oval('#ffdd96',u,v,8.6,9,4.5,3.34,4.65)
    oval('#ffdd96',u,v,8.6,9,4.5,-.11,.68)
  }
  moon(-8,1,6,butter)
  wash(0,-41,98,63,'#f59c4c49')
}
function offset(u,size){return Math.tanh(u/404)*size}
function launch(x,y,t,reduced) {
  for(let i=0;i<101;i++){
    const u=(i*177.24)%1490-710+.85*Math.sin(t+i)
    const v=589+(i*97.378)%195+Math.sin(t*1.15+i)*2
    if((u>-348&&u<-152)||(u>252&&u<608)) continue
    oval(i%5?'#7eead93b':'#ffca7355',u,v,11+Math.sin(i*31+t*1.47)*6,1.3)
  }
  if(!boatSkin)boatSkin=layer(260,168,-130,-133,2,cabin)
  const u=59+Math.sin(t*.43)*7+(reduced?0:offset(x-59,23))
  const v=685+Math.sin(t*1.32)*2.3+(reduced?0:offset(y-685,14))
  c.save();c.translate(u,v)
  oval('#08172a6b',11,5,116,20);oval('#09192a92',7,7,96,11)
  for(let j=0;j<17;j++) {
    const k=j/17
    const sx=8*Math.sin(t*1.2+j*1.6)
    c.globalAlpha=.53*(1-k)
    c.drawImage(boatSkin,0,286-14*j,520,12,-130+sx,13+j*4.2,260,4)
  }
  c.globalAlpha=1
  oval('#70c4b869',0,2,119,17,2,.42,2.55)
  c.rotate(.013*Math.sin(1.32*t-.8))
  c.drawImage(boatSkin,-130,-133,260,168)
  const tip=3.6*Math.sin(2*t)
  c.beginPath();c.moveTo(34,-117)
  c.bezierCurveTo(45,-123+tip,51,-108-tip,67,-115+tip)
  c.lineTo(62,-107+tip);c.lineTo(68,-102+tip)
  c.bezierCurveTo(51,-95-tip,45,-112+tip,34,-104)
  c.fillStyle=hot;c.fill()
  for(let i=0;i<5;i++){
    const q=(i*.2+.26*t)%1
    c.globalAlpha=.19*(1-q)
    oval('#9fc3c7',-21-q*61,-112-q*41,6+17*q,6+9*q)
  }
  c.restore()
}

function ironwork(x,y,w,h,t,reduced,replaceCopper) {
  const near=(u,d)=>!reduced?offset(u,d):0
  const advance=near(670-y,8)
  if(!replaceCopper && x-w/2 < -121 && x+w/2 > -360) {
    const lean=near(-235-x,9)
    for(const s of [-1,1]){
      const u=-235+s*43
      for (let i=0;i<2;i++){
        const v=480+i*154
        // The tangent of the outer arch changes with the viewer. Keep the
        // masonry end bearings fixed and lift the span toward the camera.
        const a=u+s*8,b=u+s*40+lean
        for(let j=0;j<3;j++){
          c.beginPath();c.moveTo(a+s*j,v)
          c.bezierCurveTo(b+s*j,v+47+advance,b+s*j,v+107+advance,a+s*j,v+154)
          c.strokeStyle=j===0?ink:j===2?'#ffe293':
            ramp(0,v,0,v+154,'#ae4f30','#ee9253','#bb5a32','#773039','#d88757')
          c.lineWidth=[12,9,2][j];c.stroke()
        }
        for(const k of [.23,.52,.76]){
          const u1=a+(b-a)*3*k*(1-k),v1=v+k*154+advance*3*k*(1-k)
          oval('#672e34',u1,v1,5.3,6)
          oval('#e38f54',u1,v1-1,4.3,4.8)
          oval('#ffe9b1',u1-1,v1-2,1.9)
        }
      }
      for(const v of [511,665,819]){
        const u1=u+s*9
        rect(ramp(u1-9,0,u1+9,0,'#873b36','#ea9f59','#a34534','#42203b'),u1-9,v-35,18,39)
        rect('#18223a',u1-11,v-12,22,15)
        rect('#ce6a3f',u1-11,v-12,22,4)
        oval('#672b33',u1,v-34,12,5.5);oval('#f6af66',u1,v-37,12,4.7)
        oval('#9c4735',u1,v-36,6,2.8)
        rect('#301933',u1-3,v-49,6,14)
      }
    }
  }
  if(x+w/2>234&&x-w/2<655){
    // Float the bright edge just above the dark side of the quay.
    const lean=near(440-x,6)
    for(const s of [-1,1]){
      const edge=440+s*143
      c.save();c.translate(edge,0);c.scale(s,1)
      for(let i=0;i<4;i++){
        const v=520+i*75
        const u=lean*s+3
        line('#14223a',8,5,v+36,u+4,v+9,5,v-41)
        line('#428878',4,5,v+36,u+5,v+9,5,v-41)
        line('#99d7b9',1.4,6,v+36,u+6,v+9,6,v-41)
        line('#0d1a2c',5,u,v-54,5,v-42)
        oval('#c88a57',u,v-54,6,3)
        oval(butter,u,v-55,4,1.8)
      }
      for(let j=0;j<5;j++){
        const v=518+j*75
        rect('#101b32',-3,v-42,16,47)
        rect(teal,-1,v-39,6,37)
        rect('#be7b46',-3,v-37,16,5)
        oval('#e4a965',5,v-43,10,4)
        oval('#56353c',5,v-42,6,2)
        line('#64beac',1.5,0,v-30,0,v)
      }
      c.restore()
    }
  }
  // A festoon of four milk-glass deck lights on the south bank. Keep its
  // entire arc above the tallest hat even on the near side of the quay.
  if(x+w/2< -162||x-w/2>248||y+h/2<639)return
  const z=near(45-x,17),rise=near(808-y,8)
  const a=-112+z,b=208+z
  for(const u of [-112,208]){
    const side=u<0?-1:1
    line(ink,6,u,714,u+19*side+z,693+rise,u+z,693+rise)
    line('#b78c54',2,u,714,u+20*side+z,693+rise,u+z,693+rise)
    oval(gold,u+z,693+rise,4)
  }
  c.beginPath();c.moveTo(a,693+rise);c.quadraticCurveTo((a+b)/2,741+rise,b,693+rise)
  c.lineWidth=3;c.strokeStyle=ink;c.stroke()
  for(const k of [.15,.38,.62,.85]){
    const u=a+(b-a)*k,v=693+rise+96*k*(1-k)
    c.save();c.translate(u,v);c.rotate(.075*Math.sin(1.2*t+4*k))
    line(ink,2.5,0,0,0,8)
    oval('#ffae42',0,13,7,9);oval(butter,-1,12,4,6)
    poly(blue,-10,10,-5,5,5,5,10,10)
    rect('#be8246',-10,9,20,2)
    wash(0,14,39,36,'#ffac4268')
    c.restore()
  }
}
