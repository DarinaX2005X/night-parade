// Street scenery in projected world units. Buildings sit wholly outside the
// foot surfaces. Draw the exposed walls of each house from its true corners.
import {roads} from './map.mjs'
import {streets,districtAt,districts} from './districts.mjs'

const ink='#0e152c', tar='#101a31', cream='#ffecbf', brass='#ffba58', mint='#8ce2c7'
// Lettering, masonry, canvas, stripe, cornice, shop display.
const paint={
  cafe:['COFFEE','#347e89','#e85034','#ffb650','#813a3f','cup'],
  flora:['FLORA','#a55070','#18a591','#bdffcb','#354662','leaf'],
  disc:['45 RPM','#685595','#ca4765','#ffce72','#324368','disc'],
  pier:['PIER 6','#247797','#208b97','#abe6c5','#254659','fish'],
  club:['CLUB 9','#763e52','#b3363f','#ffb35a','#27395c','disc'],
  hill:['CUT GLASS','#267978','#268783','#abe9d2','#337590','glass'],
  seed:['NURSERY','#375365','#267a6f','#f2cf86','#127578','leaf'],
  rail:['NIGHT MAIL','#8d4a46','#713940','#eea054','#443649','shed'],
  iron:['BRASS WORKS','#5a404d','#8a4044','#e28455','#383758','shed'],
  ferry:['TICKETS','#345571','#2b798b','#ffdc92','#345478','fish'],
  net:['NETS','#247279','#1e5b72','#a3e0cf','#223f57','fish'],
  salt:['SALT WORKS','#6a7894','#6677a3','#a5e9d4','#465485','pipe'],
  brine:['THE RAKE','#315c74','#1d787e','#f3ac64','#336582','pipe'],
  rain:['SILKS','#aa5348','#b24645','#ffd694','#934044','cloth'],
  dye:['DYE SHOP','#774265','#794763','#f3a263','#662e49','cloth'],
  rope:['CORDAGE','#874e48','#97483a','#dfa458','#553448','spool'],
  mill:['THE WINDER','#5b3c4b','#68404d','#f7a153','#363c64','spool']
}
const trades={
  moon:['cafe','disc','club','pier','flora'],
  glass:['hill','seed'],rail:['rail','iron'],ferry:['ferry','net'],
  rain:['rain','dye'],salt:['salt','brine'],rope:['rope','mill']
}
const houses=[], lights=[], planters=[]
function build(l,t,r,b,h,key,front,special=false){
  const seed=Math.abs((l*79+t*131+r*13+b*29)|0)
  houses.push({id:houses.length,l,t,r,b,h,shop:paint[key],front,special,seed,
    x:(l+r)/2,y:(t+b)/2,extent:Math.hypot(r-l,b-t)/2})
}
function lamp(x,y) { lights.push({x,y}) }

// The front pair face each other across Wick Lane. The smaller stretch
// north of the cross street frames a clear view into the market.
build(-411,1608,-193,1900,295,'cafe','e',true)
build(193,1610,409,1898,238,'flora','w',true)
build(-307,1152,-191,1387,242,'disc','e',true)
build(193,1151,352,1389,305,'pier','w',true)
build(-639,1613,-420,1856,353,'club','n')
build(425,1619,670,1856,286,'net','n')
build(-433,1911,-198,2161,358,'disc','e')
build(196,1914,377,2140,321,'cafe','w')
build(-430,2174,-224,2388,229,'club','e')
build(201,2158,440,2460,343,'pier','w')
build(-806,1120,-583,1360,302,'rain','e',true)
build(-806,1366,-586,1605,222,'flora','e')
build(725,1118,915,1462,287,'club','w',true)
build(733,1476,924,1713,180,'dye','w')
build(-813,391,-579,507,298,'ferry','e')
build(716,391,986,505,241,'pier','w')
build(-812,-100,-580,209,280,'net','e')
build(740,-82,980,217,294,'cafe','w')
for(const [x,y] of [[-161,1530],[165,1400],[-160,1165],[163,1754],[-164,1760],
    [-559,1185],[700,1450],[-548,481],[690,479],[690,844],[-555,844]]) lamp(x,y)
for(const [x,y,size] of [[164,1586,1.3],[165,1647,.72],[166,1697,1.1],
    [-172,1617,.94],[-170,1643,.78],[168,1373,.96],[-164,1375,1.14]])
  planters.push({x,y,size})

// In the outer city, fit trades to their actual wharf, ramp or factory
// street. Leave the wings and back of every venue to the landmark painter.
const overlaps=([l,t,r,b],a,c,u,v)=>r>a && l<u && b>c && t<v
const occupied=houses.map(({l,t,r,b})=>[l,t,r,b])
for(const d of districts) occupied.push([d.x-446,d.y-490,d.x+446,d.y+110])
occupied.push([-1050,490,1050,862])
for(const {points,width} of streets) {
  for(let i=1;i<points.length;i++){
    const [a,b]=points[i-1], [c,d]=points[i]
    const vertical=a===c, start=vertical?Math.min(b,d):Math.min(a,c)
    const end=vertical?Math.max(b,d):Math.max(a,c)
    for(const side of [-1,1]) {
      let cursor=start+22, j=0
      while(cursor<end-90) {
        const n=Math.abs((a*31+b*17+side*43+j++*113)|0)
        const length=174+n%88, depth=125+n%70, rise=165+n%140
        const edge=(vertical?a:b)+side*(width/2+43+n%18)
        const outside=edge+side*depth
        const l=vertical?Math.min(edge,outside):cursor
        const t=vertical?cursor:Math.min(edge,outside)
        const r=vertical?Math.max(edge,outside):cursor+length
        const bottom=vertical?cursor+length:Math.max(edge,outside)
        cursor+=length+10+n%26
        if(roads.some(rect=>overlaps(rect,l-23,t-23,r+23,bottom+23)) ||
          occupied.some(rect=>overlaps(rect,l-7,t-7,r+7,bottom+7)))continue
        const id=districtAt((l+r)/2,(t+bottom)/2).id
        const options=trades[id]
        const key=options[(n+j*2)%options.length]
        const h=id==='salt'?Math.floor(rise*.77):rise
        build(l,t,r,bottom,h,key,vertical?(side===1?'w':'e'):(side===1?'n':'s'))
        occupied.push([l,t,r,bottom])
        if(j%2===0)lamp(vertical?edge-side*24:l+28,vertical?t+28:edge-side*24)
        if(id==='glass'||id==='rain'||n%5===1)
          planters.push({x:vertical?edge-side*22:r-26,y:vertical?bottom-26:edge-side*22,size:.8+n%10*.06})
      }
    }
  }
}

// Close the skyline behind the outer stages with a second quay. Gaps
// between sheds are intentional, giving each hall a separate silhouette.
for(const {x,y,id} of districts.slice(1))for(const side of [-1,1]){
  for(let i=0;i<3;i++){
    const l=x+side*(390+i*223)-101, t=y-698-i*66
    if(roads.some(rect=>overlaps(rect,l-30,t-30,l+239,t+198)) ||
       occupied.some(rect=>overlaps(rect,l,t,l+209,t+170)))continue
    build(l,t,l+209,t+170,191+i*39,trades[id][i%2],'n')
  }
}

// Letterpress originals at a stable optical size. The moving camera never
// has to rasterise a typeface again just because a sign changed scale.
const letteringPlates=new Map()
function label(word,color) {
  if(typeof OffscreenCanvas==='undefined' && typeof document==='undefined')return null
  if(!letteringPlates.has(word)) {
    const plate=typeof OffscreenCanvas==='undefined'?document.createElement('canvas'):new OffscreenCanvas(60*word.length,60)
    if(plate.height!==60){plate.width=60*word.length;plate.height=60}
    const ctx=plate.getContext('2d')
    ctx.fillStyle=color;ctx.textAlign='center';ctx.textBaseline='middle'
    ctx.font='bold 64px "Arial Narrow",sans-serif'
    for(let i=0;i<word.length;i++)ctx.fillText(word[i],60*i+30,30,54)
    letteringPlates.set(word,plate)
  }
  return letteringPlates.get(word)
}

// Face-local coordinates. u runs from left to right, z from the ground
// up and v out toward the viewer. Every ledge, shop rail and fabric fold
// is projected on its own plane, preserving parallax on turns.
function plane(c,lens,x,y,ux,uy,w) {
  const dx=x-lens.x,dy=y-lens.y
  const H=lens.horizon,F=lens.focal,M=lens.w/2,Z=lens.height
  const sx=dx*lens.right.x+dy*lens.right.y
  const sd=dx*lens.forward.x+dy*lens.forward.y
  const rx=ux*lens.right.x+uy*lens.right.y
  const rd=ux*lens.forward.x+uy*lens.forward.y
  const side=rx*sd-rd*sx
  const near=lens.near
  function scale(u,v=0){return F/Math.max(near,sd+rd*u-rx*v)}
  function X(u,v=0){return M+(sx+rx*u+rd*v)*scale(u,v)}
  function Y(u,z,v=0){return H+(Z-z)*scale(u,v)}
  function strip(fill,l,r,low,high,v=0) {
    const a=scale(l,v),b=scale(r,v)
    const x1=M+(sx+rx*l+rd*v)*a,x2=M+(sx+rx*r+rd*v)*b
    if(x2<0 || x1>lens.w || x2-x1<.3) return
    c.fillStyle=fill
    c.beginPath()
    c.moveTo(x1,H+(Z-high)*a); c.lineTo(x2,H+(Z-high)*b)
    c.lineTo(x2,H+(Z-low)*b); c.lineTo(x1,H+(Z-low)*a)
    c.closePath(); c.fill()
  }
  function facet(fill,...path) {
    c.beginPath()
    for(let i=0;i<path.length;i+=3) {
      const u=path[i],z=path[i+1],v=path[i+2],k=scale(u,v)
      c.lineTo(M+(sx+rx*u+rd*v)*k,H+(Z-z)*k)
    }
    c.closePath();c.fillStyle=fill;c.fill()
  }
  function lettering(word,l,r,z,h,color,v=0) {
    const pitch=(r-l)/word.length,mid=(l+r)/2
    if((X(r,v)-X(l,v))/word.length<2.5 || scale(mid,v)*h<6) return
    const plate=label(word,color)
    if(!plate)return
    if(Math.abs(scale(l,v)-scale(r,v))*h<1.25){
      c.save()
      c.translate(X(l,v),Y(l,z,v))
      c.transform((X(r,v)-X(l,v))/plate.width,(Y(r,z,v)-Y(l,z,v))/plate.width,0,scale(mid,v)*h/46,0,0)
      c.drawImage(plate,0,-30)
      c.restore()
      return
    }
    for(let j=0;j<word.length;j++){
      if(word[j]===' ')continue
      const u=l+(j+.5)*pitch, k=scale(u,v)
      const left=u-pitch*.5,right=u+pitch*.5
      if(X(right,v)<0 || X(left,v)>lens.w)continue
      c.save()
      c.translate(X(u,v),Y(u,z,v))
      c.transform((X(right,v)-X(left,v))/60,(Y(right,z,v)-Y(left,z,v))/60,0,k*h/46,0,0)
      c.drawImage(plate,j*60,0,60,60,-30,-30,60,60)
      c.restore()
    }
  }
  return {strip,facet,lettering,X,Y,scale,side,w,c,lens}
}

// Dimmer upper floors recede into the skyline. Tie the repeat of four
// panes to the ferry windows, with cut curtains and uneven light.
function upper(p,house,detail,front){
  const {strip,facet,w}=p
  const {h,shop,seed}=house
  const [,wall,,stripe,trim,kind]=shop
  strip(front?wall:'#2b354e',0,w,-2,h)
  if(!detail) {
    strip('#111d35',0,w,h-10,h+4)
    const cols=Math.max(2,Math.floor(w/58))
    for(let i=0;i<cols;i++){
      const u=w*(i+.5)/cols
      strip(ink,u-16,u+16,28,h-24)
      strip((i+seed)%3?'#ef9f5d':'#2d4762',u-12,u+12,42,79)
      if(h>185)strip((i+seed)%2?'#324167':'#f9c778',u-12,u+12,117,151)
    }
    if(front)strip(shop[2],0,w,70,84)
    return
  }
  strip('#0d16294f',0,w,h-20,h)
  strip('#151c3891',0,7,0,h)
  strip('#ffe7cc2e',w-4,w,7,h)
  if(detail>1){
    facet('#10193240',0,h-10,0,w*.66,h-10,0,w*.18,0,0,0,0,0)
    for(let j=0;j<23;j++){
      const a=(seed+53*j)%(w-18),b=106+(seed+73*j)%(h-124)
      strip(j%2?'#f2bf9124':'#141a373e',a,a+8+(j%4)*3,b,b+1.5)
    }
  }
  const start=front?129:26
  const floors=Math.max(0,Math.floor((h-start-9)/59))
  const cols=Math.max(2,Math.floor(w/53)), step=(w-16)/cols
  for(let row=0;row<floors;row++){
    const z=start+row*59
    const lit=(seed+row*7)%5
    for(let i=0;i<cols;i++){
      const u=8+step*(i+.5),a=u-15,b=u+15
      const on=(i*3+lit)%5>=(front?1:3)
      strip(ink,a-3,b+3,z-4,z+43)
      if(on){
        const warm=(i+row+seed)%3
        strip(warm?'#ffb260':'#ee8760',a,b,z,z+38)
        if(detail){
          facet(warm?'#ffe4a2':'#ffb160',a,z+38,0,b,z+38,0,a,z+8,0)
          facet('#9c3b42',b-8,z+38,0,b,z+38,0,b,z,0,b-9,z,0,b-3,z+11,0)
          strip(tar,u-1,u+1,z,z+38)
          strip(tar,a,b,z+21,z+23)
        }
      }else if(detail){
        strip('#324669',a,b,z+27,z+38)
        strip('#4d617c',a,b,z+36,z+38)
      }
      if(detail){
        strip(ink,a-6,b+6,z-6,z-2,2)
        strip(on?stripe:'#5e6880',a-6,b+6,z-2,z,2)
      }
    }
    if(detail && front && (kind==='leaf'||kind==='disc'||kind==='cup') && row===0){
      strip(ink,11,w-11,z-9,z-4,10)
      strip(stripe,11,w-11,z-5,z-4,10)
      strip(ink,12,w-12,z+12,z+15,10)
      for(let u=16;u<w-12;u+=14)strip(tar,u,u+2,z-5,z+13,10)
    }
  }
  if(front && (kind==='pipe'||kind==='shed')){
    for(let i=0;i<3;i++){
      const a=w-12-i*11, peak=h+30+i*27
      strip(ink,a-1,a+9,115,peak)
      strip(trim,a,a+6,115,peak)
      strip(stripe,a+1,a+3,121,peak-1)
      strip(ink,a-2,a+10,peak-6,peak-2)
    }
  }else if(front && kind==='glass'){
    for(let i=0;i<3;i++){
      const a=i*w/3,b=a+w/3
      facet(ink,a,h,0,(a+b)/2,h+34,0,b,h,0)
      facet('#53c8b5',a+6,h,0,(a+b)/2,h+26,0,b-8,h,0)
      facet('#186376',a+6,h,0,(a+b)/2,h+26,0,(a+b)/2,h,0)
    }
  }else if(front && (kind==='cloth'||kind==='fish')){
    strip(ink,18,21,h,h+47)
    facet(stripe,21,h+45,0,51,h+35,0,43,h+32,0,54,h+24,0,21,h+28,0)
  }else if(front){
    strip(tar,w*.65,w*.65+20,h,h+28)
    strip(trim,w*.65+3,w*.65+14,h,h+27)
    strip(ink,w*.65-2,w*.65+22,h+22,h+29)
  }
  strip(ink,-2,w+2,h-10,h+4)
  strip(trim,-3,w+3,h-4,h+1)
  if(front)strip(stripe,-2,w+2,h,h+1.4)
  if(!front){
    strip('#10193066',0,w,0,h)
    strip('#0d1326',0,w,0,11)
  }
}

function display(p,house,detail) {
  const {strip,facet,lettering,w,X,Y,c}=p
  const [name,,cloth,stripe,,kind]=house.shop
  const door=w*.66, shopEnd=door-7
  strip(ink,1,w-1,0,116)
  strip('#351e32',7,w-7,8,85)
  strip('#ed814d',11,shopEnd,16,80)
  strip('#ffb351',13,shopEnd-3,22,68)
  strip('#ffda89',14,shopEnd-4,40,67)
  strip('#824249',door,w-9,0,80)
  strip('#ffd77b',door+5,w-14,26,78)
  strip(tar,(door+w-9)/2-2,(door+w-9)/2+2,0,80)
  strip(ink,door+2,w-10,21,26)
  if(detail){
    strip('#4f2735',door+3,w-11,3,18)
    strip(cream,door+9,door+12,20,29)
    strip('#ffc481',10,shopEnd,13,17)
    strip('#944046',12,shopEnd,28,31)
    strip('#382737',11,shopEnd,19,28)
    facet('#fff2be66',14,65,0,shopEnd*.48,65,0,26,30,0,14,30,0)
    for(let i=0;i<3;i++){
      const u=25+(shopEnd-36)*i/3
      if(kind==='cup'){
        strip('#7e3741',u,u+21,32,34)
        strip(cream,u+2,u+16,34,42)
        strip(ink,u+1,u+17,41,43)
        strip('#fff4c5',u+15,u+20,36,41)
        strip(cloth,u+5,u+7,34,42)
      }else if(kind==='leaf'||kind==='glass'){
        facet('#975245',u,42,0,u+14,42,0,u+11,31,0,u+2,31,0)
        facet('#12686b',u+7,39,0,u-5,53,0,u+6,50,0,u+12,60,0,u+12,51,0,u+23,55,0)
        strip(i===2?cream:'#ef5942',u+5,u+12,49,55)
      }else if(kind==='disc'||kind==='cloth'){
        strip(i%2?'#b34236':'#166d73',u,u+20,31,50)
        facet('#ffd087',u+7,33,0,u+3,43,0,u+12,48,0,u+17,38,0)
      }else{
        strip('#62313d',u,u+10,31,43+i*4)
        strip('#eef0bf',u+1,u+9,35,40)
        strip(ink,u+2,u+8,43+i*4,47+i*4)
      }
    }
    for(let i=1;i<4;i++) {
      const u=11+i*(shopEnd-11)/4
      strip(ink,u-1.5,u+1.5,14,78)
    }
    strip('#ffeabb55',door+6,door+12,27,68)
    strip('#535771',door-3,w-6,0,4,6)
    strip('#c88f6d',door-3,w-6,4,5,6)
    // A pendant and its pool of light hang inside the shop.
    if(detail===2) {
      const u=door*.46
      strip(tar,u-1,u+1,59,79)
      facet(cloth,u-6,61,0,u+6,61,0,u+11,55,0,u-11,55,0)
      strip(cream,u-7,u+7,53,55)
      const x=X(u),y=Y(u,52),r=Math.abs(X(u+37)-X(u))
      if(r>8){
        const glow=c.createRadialGradient(x,y,0,x,y,r)
        glow.addColorStop(0,'#ffefb878');glow.addColorStop(1,'#ffad3100')
        c.fillStyle=glow;c.fillRect(x-r,y-r,r*2,r*2)
      }
    }
  }
  strip('#15152aab',6,w-6,71,90)
  strip('#0d1c32',0,w,89,116,2)
  strip(stripe,3,w-3,113,115,2)
  strip(stripe,3,w-3,89,91,2)
  if(detail)lettering(name,w*.11,w*.89,102,16,cream,2)
  // Cantilevered canvas. Separate sloping runs, scallops and gable.
  const n=Math.max(5,Math.floor(w/19)|1), reach=28
  facet('#48263e',1,89,0,1,76,reach,1,68,reach,1,70,0)
  facet('#48263e',w-1,89,0,w-1,76,reach,w-1,68,reach,w-1,70,0)
  if(detail) {
    for(let j=0;j<n;j++){
      const a=j*w/n,b=(j+1)*w/n+.32
      facet(j%2?stripe:cloth,a,89,0,b,89,0,b,76,reach,a,76,reach)
      facet(j%2?stripe:cloth,a,76,reach,b,76,reach,b,69,reach,(a+b)*.5,66,reach,a,69,reach)
    }
    strip('#16102853',0,w,69,76,reach)
    strip('#ffe6ac55',0,w,76,77,reach)
  }else strip(cloth,0,w,68,84)
}

// A street also needs workshops, wash houses and store rooms. Wooden reel
// doors, cold frames and painted rolling shutters recur within each trade.
function workshop(p,b,detail) {
  const {strip,facet,w,c,X,Y,scale}=p
  const [,,cloth,stripe,trim,kind]=b.shop
  strip(ink,3,w-3,0,112)
  strip(trim,1,w-1,102,108)
  strip(stripe,4,w-4,104,106)
  const greenhouse=kind==='glass'||kind==='leaf'
  const mill=kind==='spool'||kind==='shed'||kind==='pipe'
  const count=greenhouse?6:mill?2:4
  const step=(w-16)/count
  for(let j=0;j<count;j++) {
    const l=11+j*step,r=l+step-6,lit=(j+b.seed)%3!==1
    strip(lit?cloth:'#2b405b',l,r,4,96)
    if(greenhouse) {
      strip(lit?'#ffcd84':'#63898e',l+2,r-2,21,94)
      facet('#fff4c286',l+2,94,0,r-2,94,0,l+2,46,0)
      facet('#20535c',l+2,20,0,l+2,44,0,l+12,37,0,r-5,58,0,r-9,36,0,r-1,47,0,r-1,20,0)
      strip(tar,l,r,64,67)
    }else if(mill) {
      strip('#11173188',l,r,4,64)
      for(let z=7;z<65;z+=9)strip(tar,l,r,z,z+2)
      strip(tar,l,r,65,94)
      for(let k=0;k<4;k++) {
        const u=l+k*(r-l)/4
        strip(lit?brass:'#364b6c',u+2,u+(r-l)/4-2,69,89)
      }
      if(detail===2 && j===0 && kind==='spool'){
        const u=(l+r)*.5
        c.save()
        c.translate(X(u),Y(u,34))
        c.scale((X(r)-X(l))/52,scale(u))
        for(const radius of [22,17,12]) {
          c.beginPath();c.arc(0,0,radius,0,Math.PI*2)
          c.strokeStyle=stripe;c.lineWidth=3;c.stroke()
        }
        c.restore()
      }
    }else{
      strip(lit?'#f4a858':tar,l+2,r-2,6,88)
      strip(trim,l+2,r-2,6,28)
      strip(ink,l,r,62,66)
      strip('#11182a82',l,r,73,88)
      if(detail===2) {
        facet(j%2?stripe:cloth,l,102,0,r,102,0,r,86,20,l,86,20)
        strip(j%2?stripe:cloth,l,r,77,86,20)
      }
    }
  }
}

// A signboard projects across the pavement, perpendicular to its shop.
// Both sides read in the direction of travel.
function blade(c,lens,x,y,dir,shop,beat) {
  const front=lens.y>y, w=72
  const a=dir>0?x:x-w
  const p=plane(c,lens,front?a:a+w,y,front?1:-1,0,w)
  if(p.side<26 || p.X(w)-p.X(0)<14)return
  const {strip,facet,lettering,X,Y}=p
  const [name,,cloth,stripe,,kind]=shop
  const stem=front===(dir>0)?0:w
  strip(ink,-2,w+2,159,162)
  strip(brass,0,w,161,162)
  facet(ink,stem,134,0,stem+(stem?-24:24),159,0,stem+(stem?-19:19),159,0,stem,141,0)
  for(const u of [10,w-12])strip(ink,u,u+2,145,160)
  strip(ink,0,w,96,151)
  strip(stripe,3,w-3,99,148)
  strip(cloth,5,w-5,101,146)
  strip('#12152c99',5,w-5,101,117)
  lettering(name,7,w-7,109,10,cream)
  c.save()
  c.translate(X(36),Y(36,132))
  c.transform((X(51)-X(21))/30,(Y(51,132)-Y(21,132))/30,0,p.scale(36),0,0)
  const circle=(color,u,v,r)=>{
    c.fillStyle=color;c.beginPath();c.arc(u,v,r,0,Math.PI*2);c.fill()
  }
  if(kind==='cup'){
    circle(cream,10,0,5)
    circle(cloth,10,0,3)
    c.fillStyle=cream
    c.beginPath();c.moveTo(-10,-4);c.lineTo(9,-4);c.lineTo(7,4)
    c.quadraticCurveTo(0,11,-8,4);c.closePath();c.fill()
    c.fillRect(-13,8,25,1.5)
    c.strokeStyle=cream;c.lineWidth=1.4
    for(let i=-1;i<=1;i++){
      c.beginPath();c.moveTo(i*5,-6)
      c.bezierCurveTo(i*5-2,-9,i*5+3,-9,i*5,-12);c.stroke()
    }
  }else if(kind==='leaf'){
    for(let i=0;i<6;i++){
      circle(cream,7*Math.cos(i*1.047),7*Math.sin(i*1.047),4.5)
    }
    circle(brass,0,0,5)
  }else if(kind==='disc'){
    circle(tar,0,0,12);circle('#496481',0,0,10)
    circle(ink,0,0,8);circle(brass,0,0,5);circle(tar,0,0,1.5)
  }else{
    circle(brass,0,0,12);circle(cloth,4,-3,10)
  }
  c.restore()
  for(let i=0;i<4;i++) {
    const u=14+i*14
    strip(i===Math.floor(beat)%4?cream:brass,u,u+4,96,99)
  }
}

function decorate(p,b,detail,main){
  upper(p,b,detail,main)
  if(main && detail) {
    if(b.special || b.seed%3===0)display(p,b,detail)
    else workshop(p,b,detail)
  }
}

// Small cache for distant faces. Draw each painting in perspective once,
// retaining its two end scales. Re-use while the roof stays within two CSS
// pixels of the current projection. Closer shops always project their
// individual windows, canopy folds and signs directly.
const paintings=new Map()
function wallImage(p,b,key,main,detail,x,y,ux,uy) {
  const {w,c,scale,X,lens}=p
  const l=X(0),r=X(w),width=r-l
  const a=scale(0),z=scale(w),k=(a+z)/2,peak=Math.max(a,z)
  if(typeof OffscreenCanvas==='undefined' || width<3 || peak>1.4 ||
      (peak>.72 && Math.abs(z-a)>.12) || width>345)return false
  const id=b.id+' '+key+' '+detail
  let plate=paintings.get(id)
  const horizontal=plate && width/plate.width
  const vertical=plate && k/plate.k
  if(plate && horizontal>.73 && horizontal<1.33 && vertical>.74 && vertical<1.3 &&
      Math.abs(a-plate.a*vertical)*b.h<2.3 && Math.abs(lens.height-plate.height)*k<2.5) {
    c.drawImage(plate.canvas,0,0,plate.dw,plate.dh,l-plate.pad*horizontal,lens.horizon-plate.top*vertical,
       plate.dw/plate.res*horizontal,plate.dh/plate.res*vertical)
    return true
  }
  const pad=main?Math.ceil(46*peak):3
  const top=Math.ceil((b.h+90-lens.height)*peak)
  const res=detail?1.45:1.1
  const dw=Math.ceil((width+2*pad)*res), dh=Math.ceil((top+lens.height*peak+4)*res)
  const canvas=plate && dw<=plate.canvas.width && dh<=plate.canvas.height ? plate.canvas :
    new OffscreenCanvas(Math.ceil(dw/32)*32,Math.ceil(dh/32)*32)
  const ctx=canvas.getContext('2d')
  if(plate && canvas===plate.canvas){
    ctx.resetTransform()
    ctx.clearRect(0,0,canvas.width,canvas.height)
  }
  ctx.setTransform(res,0,0,res,(pad-l)*res,(top-lens.horizon)*res)
  decorate(plane(ctx,lens,x,y,ux,uy,w),b,detail,main)
  if(paintings.size>=92 && !plate)paintings.delete(paintings.keys().next().value)
  paintings.set(id,{canvas,pad,top,width,k,a,height:lens.height,res,dw,dh})
  c.drawImage(canvas,0,0,dw,dh,l-pad,lens.horizon-top,dw/res,dh/res)
  return true
}

function paintHouse(c,lens,b,k){
  const {l,t,r,b:bottom,front}=b
  const face=(key,x,y,ux,uy,w)=>{
    const p=plane(c,lens,x,y,ux,uy,w)
    const width=p.X(w)-p.X(0)
    if(p.side<2 || width<1 || p.X(w)<-40 || p.X(0)>lens.w+40)return
    const main=front===key
    const detail=width>74 && k>.52?2:width>44 && k>.4?1:0
    if(!wallImage(p,b,key,main,detail,x,y,ux,uy))decorate(p,b,detail,main)
  }
  if(lens.y<t)face('n',r,t,-1,0,r-l)
  else if(lens.y>bottom)face('s',l,bottom,1,0,r-l)
  if(lens.x<l)face('w',l,t,0,1,bottom-t)
  else if(lens.x>r)face('e',r,bottom,0,-1,bottom-t)
}

// A four-frame lamp atlas and a handful of hand-painted planters. Only
// the anchors and scales move. Avoid a gradient and dozens of tiny paths
// on every post, every frame. Sprites use logical units around their feet.
const props=new Map()
function prop(c,key,x,y,k,w,h,draw) {
  if(typeof OffscreenCanvas==='undefined')return false
  let canvas=props.get(key)
  if(!canvas) {
    canvas=new OffscreenCanvas(w*3,h*3)
    const ctx=canvas.getContext('2d')
    ctx.setTransform(3,0,0,3,w*1.5,h*3-9)
    draw(ctx)
    props.set(key,canvas)
  }
  c.drawImage(canvas,x-w*k*.5,y-(h-3)*k,w*k,h*k)
  return true
}
function planter(c,p,size,bake=false){
  if(!bake && prop(c,size,p.x,p.y,p.k*size,58,75,
      ctx=>planter(ctx,{x:0,y:0,k:1/size},size,true)))return
  c.save();c.translate(p.x,p.y);c.scale(size*p.k,size*p.k)
  const green=size<.87, wide=size>1.2
  c.fillStyle='#080f2388';c.beginPath();c.ellipse(0,-1,16,3,0,0,Math.PI*2);c.fill()
  c.fillStyle=green?'#276273':wide?'#854346':'#a54241'
  c.beginPath();c.moveTo(-8,0);c.lineTo(-12,-20);c.lineTo(12,-20);c.lineTo(8,0);c.fill()
  c.fillStyle=green?'#5eb19c':'#e9884d';c.fillRect(-13,-20,26,5)
  c.fillStyle=green?'#123754':'#592635';c.fillRect(-7,-15,4,14)
  for(let i=-2;i<=2;i++){
    const x=i*(wide?8:10),z=(green?-60:-51)+Math.abs(i)*(green?12:9)+Math.sin(size*32+i*2)*6
    c.beginPath();c.moveTo(0,-18)
    c.quadraticCurveTo(x-12,z*.93,x,z)
    c.quadraticCurveTo(x+7,z*.79,0,-18)
    c.fillStyle=i%2?'#134451':'#198380';c.fill()
    c.beginPath();c.moveTo(x,z);c.lineTo(x+5,z+9);c.lineTo(0,-18)
    c.fillStyle=i%2?'#23796f':'#4cb58f';c.fill()
  }
  for(let i=0;!green && i<5;i++){
    c.beginPath();c.arc(6*i-12,-26-((i*7+size*13)%11),wide?3.1:3.8,0,Math.PI*2)
    c.fillStyle=wide?(i%2?'#ffcc7e':'#f68c72'):(i%2?'#fa5f46':'#ffbb52');c.fill()
  }
  c.restore()
}

function fixture(c,scale,x,y,beat,bake=false){
  const pane=Math.floor(beat)%4
  if(!bake && prop(c,'lamp'+pane,x,y,scale,82,164,
      ctx=>fixture(ctx,1,0,0,pane,true)))return
  c.save();c.translate(x,y);c.scale(scale,scale)
  c.fillStyle=ink
  c.fillRect(-6,-6,12,7);c.fillRect(-4,-25,8,21);c.fillRect(-2.3,-107,4.6,85)
  c.fillRect(-6,-26,12,4);c.fillRect(-7,-107,14,6)
  c.fillStyle='#835246';c.fillRect(-1.5,-101,1.2,95)
  c.fillStyle=brass;c.fillRect(-5,-26,10,1.6);c.fillRect(-6,-105,12,1.5)
  const halo=c.createRadialGradient(0,-118,1,0,-118,39)
  halo.addColorStop(0,'#ffcf7fba');halo.addColorStop(.5,'#ffab472d');halo.addColorStop(1,'#ff913200')
  c.fillStyle=halo;c.fillRect(-40,-158,80,80)
  c.fillStyle=ink
  c.beginPath();c.moveTo(-8,-106);c.lineTo(-13,-132);c.lineTo(0,-140)
  c.lineTo(13,-132);c.lineTo(8,-106);c.closePath();c.fill()
  c.fillRect(-2,-144,4,7)
  c.fillStyle='#e68749';c.fillRect(-12,-132,24,2)
  for(let j=0;j<4;j++){
    const a=j*5-10
    c.fillStyle=j===Math.floor(beat)%4?cream:brass
    c.beginPath();c.moveTo(a,-129);c.lineTo(a+4.5,-129)
    c.lineTo((a+4.5)*.6,-109);c.lineTo(a*.6,-109);c.fill()
  }
  c.restore()
}

// A nearer opaque facade hides both the road behind it and other
// low rooflines. Conservative horizontal spans avoid issuing their paint.
let paintedX,paintedY,paintedYaw
export const wickHouses=houses.slice(0,4)
const painted=[]
function visibleBuildings(candidates,lens,add,beat,geometry){
  const {w,horizon,height,focal}=lens
  painted.length=0
  paintedX=lens.x;paintedY=lens.y;paintedYaw=lens.yaw
  const cover=[]
  candidates.sort((a,b)=>a.depth-b.depth)
  function hidden(left,right,top,near) {
    for(const block of cover) {
      if(block.far<near && block.top<=top && block.left<=left && block.right>=right)return true
    }
    return false
  }
  for(const {b,depth,offset} of candidates) {
    const dx=(b.r-b.l)/2,dy=(b.b-b.t)/2
    let left=Infinity,right=-Infinity,near=Infinity,far=0
    for(let i=0;i<4;i++){
      const sx=i%2?dx:-dx,sy=i<2?dy:-dy
      const d=depth+sx*lens.forward.x+sy*lens.forward.y
      const u=w/2+(offset+sx*lens.right.x+sy*lens.right.y)*focal/Math.max(lens.near,d)
      left=Math.min(u,left);right=Math.max(u,right)
      near=Math.min(near,d);far=Math.max(far,d)
    }
    const k=focal/Math.max(lens.near,depth)
    const outset=b.special?72:28
    if(right+outset*k<0 || left-outset*k>w)continue
    const top=horizon+(height-b.h-86)*focal/Math.max(near,lens.near)
    if(near>lens.near && hidden(left,right,top,near))continue
    if(near>lens.near && b.h>height && right>left+5) {
      cover.push({left,right,far,top:horizon+(height-b.h)*focal/far})
    }
    painted.push(b)
    if(geometry?.shops&&b.id<4){geometry.houses.push(b);continue}
    add(depth,c=>paintHouse(c,lens,b,k))
    if(b.special && k>.35) {
      const right=b.front==='w'
      const x=right?b.l:b.r, y=b.t+(b.b-b.t)*.22
      const signDepth=lens.project(x+(right?-36:36),y).d
      if(signDepth>lens.near && ((right && lens.x<b.l)||(!right && lens.x>b.r)))
        add(Math.min(depth-1,signDepth-35),c=>blade(c,lens,x,y,right?-1:1,b.shop,beat))
    }
  }
  return hidden
}

// The same solid wall should cover an actor whether the scenery is
// painted in depth order or read from a stationary camera plate.
export function obscured(lens,actor){
  const {x,y}=lens
  const dx=actor.x-x,dy=actor.y-y
  if(dx*dx+dy*dy<120*120)return false
  const current=paintedX===x && paintedY===y && paintedYaw===lens.yaw
  const ix=dx?1/dx:0,iy=dy?1/dy:0
  const l=Math.min(x,actor.x),r=Math.max(x,actor.x)
  const t=Math.min(y,actor.y),b=Math.max(y,actor.y)
  for(const house of current?painted:houses){
    if(r<=house.l || l>=house.r || b<=house.t || t>=house.b)continue
    if(x>=house.l && x<=house.r && y>=house.t && y<=house.b)continue
    const a=(house.l-x)*ix,u=(house.r-x)*ix
    const j=(house.t-y)*iy,v=(house.b-y)*iy
    const enter=Math.max(0,dx?Math.min(a,u):0,dy?Math.min(j,v):0)
    const exit=Math.min(1,dx?Math.max(a,u):1,dy?Math.max(j,v):1)
    if(enter<exit && lens.height+(78-lens.height)*exit<=house.h)return true
  }
  return false
}

export function blocks(lens,env,add){
  const {x,y,w,h,forward,right,near,far,focal}=lens
  const half=w*.5/focal
  const beat=env.reduced?0:env.beat||0
  const head=(env.lead.x-x)*forward.x+(env.lead.y-y)*forward.y
  const candidates=[]
  for(const b of houses) {
    const dx=b.x-x,dy=b.y-y
    const depth=dx*forward.x+dy*forward.y
    const offset=dx*right.x+dy*right.y
    if(depth<near-b.extent || depth>far || Math.abs(offset)>half*(depth+b.extent)+b.extent+70)continue
    // If the camera swings through a wall, open that wall like a theatre
    // flat. Never put the foreground of a house over the player's body.
    if(depth<head+b.extent && Math.abs(offset)<b.extent+45) {
      let occluded=false
      for(let d=0;d<head;d+=20){
        const u=x+d*forward.x, v=y+d*forward.y
        if(u>b.l-27 && u<b.r+27 && v>b.t-27 && v<b.b+27) {occluded=true;break}
      }
      if(occluded)continue
    }
    candidates.push({b,depth,offset})
  }
  const hidden=visibleBuildings(candidates,lens,add,beat,env.geometry)
  for(const plant of planters){
    const p=lens.project(plant.x,plant.y)
    if(p.d<head*.58 || p.d>1020 || p.x < -30*p.k || p.x>w+30*p.k ||
       hidden(p.x-20*p.k,p.x+20*p.k,p.y-70*p.k,p.d))continue
    const onAxis=Math.abs(p.x-w/2)<44*p.k
    if(onAxis && p.d<head)continue
    if(env.geometry){env.geometry.planters.push(plant);continue}
    add(onAxis?p.d:p.d-85,c=>planter(c,p,plant.size))
  }
  for(const {x,y} of lights) {
    const p=lens.project(x,y)
    if(p.d<Math.max(near,head*.48)||p.d>far*.85||p.x< -30*p.k||p.x>w+30*p.k)continue
    if(p.d<head && Math.abs(p.x-w/2)<44*p.k)continue
    if(hidden(p.x-p.k*10,p.x+p.k*10,p.y-p.k*148,p.d))continue
    // Wall decorations project toward the street. A post on the curb
    // sits in front of that wall even at the rear of its footprint.
    if(env.geometry){env.geometry.lights.push({x,y});continue}
    add(p.d-75,c=>fixture(c,p.k,p.x,p.y,beat))
  }
}
