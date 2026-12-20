// Copper Bridge. Geometry shares the harbor's projected foot coordinates.
// The two stone abutments stay fixed. Four coupled timber bays can let go.
const X=-235, NORTH=548, BAY=63, SOUTH=NORTH+BAY*4
const INK='#0b162e', COPPER='#ba633e', SUN='#ffb64d', MILK='#ffeab8'
const SURF='#84efda', DEEP='#103954', HOT='#fc513a'
const clamp=x=>Math.min(1,Math.max(0,x))
const ease=x=>{const k=clamp(x);return k*k*(3-2*k)}
const mid=i=>NORTH+(i+.5)*BAY
const bay=y=>Math.min(3,Math.max(0,Math.floor((y-NORTH)/BAY)))
const deck=a=>Math.abs(a.x-X)<=33 && a.y>520 && a.y<830
const weight={fan:1,drum:1.25,bass:1.45,brass:1.2,keys:1.35}
const capacity=6.3
const duration=3.2

export function createBridge() {
  let state='safe', load=0, age=0, damage=0, root=0, side=1, riders=[]
  const rings=new Map()
  let reduced=false, seconds=0
  const bays=Array.from({length:4},(_,i)=>({
    i,force:0,bend:0,velocity:0,twist:0,impact:0,sign:1
  }))

  function fracture(people) {
    state='breaking'
    riders=people.filter(a=>a.joined&&deck(a)&&a.y>=NORTH&&a.y<SOUTH)
    // Float away from the nearest edge into separate rings, keeping the
    // musicians clear of the listeners spilling out of the southern queue.
    for(const a of riders) {
      const sign=a.x<X?-1:1
      const y=Math.min(758,a.y+(a.kind==='fan'?13:-24))
      let best=Infinity, landing
      for(let j=0;j<4;j++) for(let k=-2;k<=2;k++) {
        const p={x:X+k*56+(j%2?6:-4)+Math.cos(j+2*k)*6,y:594+j*52+Math.sin(2*k+j)*12}
        let cost=(p.x-a.x-sign*27)**2+2*(p.y-y)**2
        for(const r of rings.values()){
          // An upstream cork ring also covers the surface below it. Keep
          // the next listener's head clear of that wake, even when bobbing.
          const gap=Math.max(Math.abs(p.x-r.x),Math.abs(p.y-r.y)*.72)
          cost+=350*Math.max(0,54-gap)**2
        }
        if(cost<best){best=cost;landing=p}
      }
      rings.set(a.id,landing)
    }
    // The first loose shoe is the one carrying the greatest local moment.
    root=bays.reduce((a,b)=>b.bend>a.bend?b:a).i
    side=bays[root].twist<0?-1:1
    for(const b of bays) {
      b.sign=(Math.abs(root-b.i)%2?-1:1)*side
      b.impact=.95+Math.abs(root-b.i)*.16
    }
  }

  function integrate(dt,people) {
    seconds+=dt
    if(state==='breaking'||state==='lost') {
      age=Math.min(duration,age+dt)
      if(age>=duration-1e-8) state='lost'
      return
    }
    let total=0
    for(const b of bays) {
      b.force=0
      b.twist=0
    }
    for(const a of people) {
      if(!a.joined || !deck(a)) continue
      const s=(a.y-520)/310
      // A foot near the stonework transfers less bending moment to the span.
      const w=weight[a.kind]*(.41+.59*Math.sin(s*Math.PI))
      total+=w
      const u=(a.y-NORTH)/BAY-.5
      const f=clamp(u-Math.floor(u))
      for(let j=0;j<2;j++) {
        const b=bays[Math.min(3,Math.max(0,Math.floor(u)+j))]
        const contribution=w*(j?f:1-f)
        b.force+=contribution
        b.twist+=contribution*(a.x-X)/33
      }
    }
    // Each spring feels both neighbors. Update velocities from the old
    // shape before integrating any position. Unloaded boards rebound.
    for(const b of bays) {
      const left=bays[b.i-1]?.bend||0, right=bays[b.i+1]?.bend||0
      const k=180*b.bend+145*(2*b.bend-left-right)
      b.velocity+=(Math.min(7,b.force)*850-k-31*b.velocity)*dt
    }
    for(const b of bays) b.bend+=b.velocity*dt
    const ratio=total/capacity
    load=clamp(load+(ratio-load)*(1-Math.exp(-dt*16)))
    state=total>0||load>.005?'strain':'safe'
    if(state==='safe') load=0
    // Brief impacts dissipate. Backing the band out before the timber
    // gives way actually relieves the bridge, even at full parade size.
    damage=clamp(damage+dt*(ratio>=1?1/.29:-6))
    if(damage>=1) fracture(people)
  }

  function step(dt,lead,actors) {
    const people=[lead,...actors]
    for(let left=dt;left>1e-8;left-=1/60) integrate(Math.min(left,1/60),people)
  }

  // All surface art, rail ends, footsteps and water impacts use the same
  // rigid transforms. Before rupture neighboring board ends share a height.
  function frame(b) {
    const i=b.i, k=b.sign
    const before=i?(b.bend+bays[i-1].bend)*.5:0
    const after=i<3?(b.bend+bays[i+1].bend)*.5:0
    const drop=b.impact?clamp(1+(age-b.impact)/.56):0
    const pull=ease(age/.41)
    const loose=drop*drop
    const drift=k*(9*drop+27*loose)
    const sag=(before+after)*.5
    const hinge=(after-before)/BAY
    // Vertical acceleration toward the water and a shorter apparent
    // surface as the deck pitches away from the camera.
    const tilt=Math.min(.8,Math.abs(hinge)+loose*.87)
    return {
      x:X+drift,y:mid(i)+sag+pull*5+loose*(i===3?17:48),
      turn:k*(pull*.045+loose*(.29+.055*i)),
      scale:(1+hinge)*(1-tilt*loose*.63),
      alpha:b.impact?1-ease((age-b.impact+.05)/.25):1,
      drop,loose
    }
  }

  function pose(a) {
    let {x,y}=a
    if(state==='safe'||!a.joined) return {x,y,angle:0,alpha:1}
    const sign=(a.id%2?1:-1)
    if(!deck(a)||y<NORTH||y>=SOUTH) {
      // Those with a foot on the bank recoil from the broken edge.
      const near=clamp(1-Math.hypot(x-X,y-(y>670?SOUTH:NORTH))/130)
      const jump=near*ease((age-.09)/.38)
      return {x:x+sign*7*jump,y:y+(y>670?1:-1)*jump*25,angle:sign*jump*.09,alpha:1}
    }
    const b=bays[bay(y)], f=frame(b)
    const u=x-X, v=(y-mid(b.i))*f.scale
    const brace=ease(age/.25)
    const shift=(u<0?-1:1)
    const stretch=age-b.impact
    const surface=b.impact?ease(stretch/.54):0
    const bob=reduced?0:Math.sin(4.5*age+a.id)*2
    const landing=rings.get(a.id)||a
    const ax=f.x+Math.cos(f.turn)*u-Math.sin(f.turn)*v+shift*brace*5
    const ay=f.y+Math.sin(f.turn)*u+Math.cos(f.turn)*v
    const lurch=shift*(.13*brace+.44*f.loose)
    const immersion=b.impact?ease((stretch+.04)/.15)*(1-ease((stretch-.26)/.27)):0
    return {
      x:ax+(landing.x-ax)*surface,
      y:ay+(landing.y+(a.kind==='fan'?18:29)+bob-ay)*surface,
      angle:(f.turn+lurch)*(1-surface)+sign*.1*surface,alpha:1-immersion
    }
  }

  function paint(c,{reduced:quiet=false}={}) {
    reduced=quiet
    if(state==='safe') return
    c.save()
    const broken=state==='breaking'||state==='lost'
    // Fade into the jointed reproduction only while the old deck is still
    // continuous. A full opaque water mask replaces its entire footprint.
    c.globalAlpha*=broken?1:ease(load/.18)
    river(c,reduced?0:seconds)
    for(const b of bays) {
      const f=frame(b)
      if(f.alpha<=0) continue
      c.save()
      c.globalAlpha*=f.alpha
      c.translate(f.x,f.y)
      c.rotate(f.turn)
      c.scale(1,f.scale)
      timber(c,b,load,age,root)
      c.restore()
    }
    if(broken) {
      for(const b of bays) splinters(c,b,age,reduced)
      ledge(c,NORTH,1)
      ledge(c,SOUTH,-1)
    }
    c.restore()
  }

  function front(c) {
    if(state==='safe') return
    c.save()
    // Gate lamps graduate from amber to vermilion. The pulse is a steady
    // color in reduced motion and the stress marks still grow with load.
    const pulse=reduced?1:.7+.3*Math.cos(seconds*9)
    for(const s of [-1,1]) {
      for(const b of bays) rail(c,b,frame(b),s,load,age,root,pulse)
      support(c,s,age,load,side)
    }
    if(age>0) {
      for(const a of riders) {
        const b=bays[bay(a.y)]
        const up=ease((age-b.impact-.25)/.29)
        if(!up) continue
        const p=pose(a)
        c.save()
        c.globalAlpha*=up
        lifeRing(c,p.x,p.y,a.kind==='fan')
        c.restore()
      }
      for(const b of bays) splash(c,b,age,reduced)
    }
    c.restore()
  }

  return {step,paint,front,pose,get state(){return state},get load(){return load},get age(){return age}}
}

function path(c,...coords) {
  c.beginPath()
  c.moveTo(coords[0],coords[1])
  for(let i=2;i<coords.length;i+=2)c.lineTo(coords[i],coords[i+1])
}
function fill(c,color,...p) {
  path(c,...p)
  c.closePath()
  c.fillStyle=color
  c.fill()
}
function line(c,color,width,...p) {
  path(c,...p)
  c.lineWidth=width
  c.strokeStyle=color
  c.stroke()
}
function oval(c,color,x,y,w,h=w,width=0,start=0,end=2*Math.PI) {
  c.beginPath()
  c.ellipse(x,y,w,h,0,start,end)
  if(width){c.strokeStyle=color;c.lineWidth=width;c.stroke()}
  else {c.fillStyle=color;c.fill()}
}
function beam(c,color,x,y,w,h) {
  c.fillStyle=color
  c.fillRect(x,y,w,h)
}
function glow(c,color,x,y,r) {
  const light=c.createRadialGradient(x,y,0,x,y,r)
  light.addColorStop(0,color+'92')
  light.addColorStop(1,color+'00')
  beam(c,light,x-r,y-r,2*r,2*r)
}
function stripe(c,x,y,u,v,colors) {
  const g=c.createLinearGradient(x,y,u,v)
  colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color))
  return g
}

let reflection
function river(c,t) {
  if(!reflection){
    reflection=document.createElement('canvas')
    reflection.width=480
    reflection.height=508
    const texture=reflection.getContext('2d',{willReadFrequently:true})
    texture.scale(2,2)
    texture.translate(120-X,1-NORTH)
    paintWater(texture,0)
  }
  c.drawImage(reflection,X-120,NORTH-1,240,254)
  for(let i=0;i<32;i++){
    const u=X-77+(i*37%147)+3*Math.sin(i+t*2.4)
    beam(c,i%3?'#7de8d23b':'#ffa95644',u,NORTH+(i*53%250),8+i%17,1.4)
  }
}
function paintWater(c,t) {
  c.save()
  c.translate(X,NORTH)
  c.beginPath();c.rect(-120,-1,240,4*BAY+2);c.clip()
  // Extend the reflection bands into the adjacent harbor, breaking the
  // edge of the plate with horizontal ripples in the same grain.
  beam(c,stripe(c,0,0,0,252,['#0a233d',DEEP,'#123851','#16394d','#0b2944']),-80,-1,160,254)
  for(const s of [-1,1]){
    beam(c,stripe(c,80*s,0,115*s,0,['#103954','#10395400']),s>0?80:-115,0,35,252)
  }
  for(let i=0;i<203;i++) {
    const x=i*173.7%201-118
    const y=i*29.04%254
    const u=x+3*Math.sin(t*1.6+i*.17)
    const w=7+i*13%31
    fill(c,['#127c844f','#24586880','#061b3959','#187b835f'][i%4],u,y,u+w,y-2,u+w*.8,y+1,u+3,y+3)
  }
  for(const s of [-1,1]){
    for(let i=0;i<48;i++){
      const y=(i*79%246)
      const x=s*(73+Math.sin(t*2.7+i*12.7)*12)+i%23-14
      beam(c,i%3?'#ffbd6e39':'#57bfb958',x,y,6+(i*7)%25,1.6)
    }
    c.save()
    c.scale(s,1)
    beam(c,'#091529',46,-1,35,26)
    beam(c,stripe(c,0,0,0,23,['#35425e','#10172e','#092338']),47,-1,33,22)
    beam(c,'#657287',48,0,34,1)
    beam(c,'#0c233b',41,22,42,2)
    c.restore()
  }
  c.restore()
}

function timber(c,b,load,age,root) {
  const h=BAY/2, i=b.i
  beam(c,INK,-50,-h-1,100,BAY+3)
  beam(c,'#482439',-47,h,94,9)
  beam(c,'#b86338',-45,h,90,2)
  for(let j=0;j<4;j++) {
    const y=-h+j*BAY/4
    const wood=stripe(c,-41,y,41,y,['#512738',j%2?'#9f5540':'#975144','#c57a46','#8f4939','#502438'])
    beam(c,wood,-41,y,82,BAY/4-1)
    beam(c,'#efa562',-41,y,82,1.5)
    const u=-26+((i*17+j*29)%34)
    line(c,'#54213792',1.2,u,y+5,u+15,y+4,u+32,y+6)
    beam(c,'#f3b95d91',u-4,y+8,20,1)
    for(const x of [-34,34]){
      oval(c,INK,x,y+6,2)
      oval(c,'#faa969',x+.5,y+5.5,1.2)
    }
  }
  for(const s of [-1,1]){
    beam(c,'#a44b38',s*44-5,-h,10,BAY+1)
    beam(c,'#ffb162',s*44-2,-h,2,BAY+1)
    fill(c,'#2a193964',s*41,-h,s*10,-5,s*23,0,s*41,-15)
    fill(c,'#22152b70',s*41,0,s*18,h,s*29,h,s*41,19)
  }
  if(i===0) {
    for(const y of [13,23])line(c,'#ffde82a8',4,-15,y,0,y-7,15,y)
  } else if(i===3) {
    for(let x=-25;x<=25;x+=15)beam(c,MILK,x,6,8,2.7)
  }
  // Splits open first in the stressed fibers and then race to the seams.
  const crack=clamp((b.bend-2)/11+load*.27+Math.max(0,age-Math.abs(root-i)*.075)*3.7)
  if(crack>.07) {
    c.save()
    c.scale(b.twist<0?-1:1,i%2?-1:1)
    c.beginPath();c.rect(-42,-34,84*crack,68);c.clip()
    const jag=[-43,11,-29,7,-13,10,-19,2,-4,-3,4,-13,17,-7,26,-14,42,-11]
    line(c,'#ffcc6e',5.1,...jag)
    c.translate(0,1.5)
    line(c,'#100f20',3+crack,...jag)
    line(c,'#100f20',2.1,-4,-3,6,2,13,13,25,19,23,33)
    line(c,'#280e1c',1.8,-29,7,-22,-8,-26,-15,-17,-24)
    c.restore()
  }
}

// Narrow cold shadows beside warm raised seams preserve the harbor's
// copper silhouette while the separate bows rotate with their own bays.
function rail(c,b,f,s,load,age,root,pulse) {
  if(!f.alpha) return
  const strain=ease((load-.16)/.81)
  const buckle=ease((age-.11-Math.abs(b.i-root)*.04)/.44)
  const h=BAY/2
  c.save()
  c.globalAlpha*=f.alpha
  c.translate(f.x,f.y)
  c.rotate(f.turn)
  c.scale(s,f.scale)
  c.translate(44,0)
  c.rotate(-buckle*.36*(b.i%2?1:-1))
  const bend=y=>8+22*Math.abs(Math.sin(Math.PI*(y+mid(b.i)-480)/154))+buckle*10
  for(const y of [-h+5,-h+25,-h+45]){
    line(c,INK,6,0,y+11,bend(y-5),y-5)
    line(c,COPPER,3,0,y+11,bend(y-5),y-5)
  }
  c.translate(0,-.5)
  const curve=[]
  for(let j=0;j<=8;j++) {
    const y=-h+j*BAY/8
    curve.push(bend(y),y)
  }
  c.lineJoin='round'
  line(c,INK,12,...curve)
  line(c,'#9d4435',8,...curve)
  line(c,'#f99951',4,...curve)
  line(c,'#ffe99a',1.5,...curve)
  for(const y of [-h+14,h-10]){
    const x=bend(y)
    oval(c,INK,x,y,5,6)
    oval(c,'#df7741',x,y-.5,4,5)
    oval(c,MILK,x-1,y-1.5,2.1)
    if(strain>.05) {
      c.save()
      c.globalAlpha*=strain*pulse
      glow(c,'#ff3216',x,y,23)
      oval(c,HOT,x,y,5.1)
      oval(c,MILK,x,y,2.5)
      c.restore()
    }
  }
  if(age>0 && b.i===root) {
    const y=-h+12
    line(c,INK,4,bend(y)-6,y,bend(y)+1,y+6,bend(y)+7,y-3)
  }
  c.restore()
}

function support(c,s,age,load,side) {
  const first=s===side
  const t=age-(first ? .31 : .43)
  const fall=clamp(t/.64)
  const lever=fall*fall
  c.save()
  c.globalAlpha*=1-ease((t-.53)/.21)
  c.translate(X+s*(52+lever*28),665+load*8+lever*60)
  c.rotate(s*(lever*1.6+load*.04))
  beam(c,INK,-10,-43,20,58)
  beam(c,stripe(c,-8,0,8,0,['#6a2c38','#f5ad59','#953d2e','#3c1b2c']),-8,-44,16,55)
  for(const y of [0,-36]) {
    oval(c,INK,0,y,13,6)
    oval(c,'#ea8d48',0,y-2,12,5)
    oval(c,'#723031',0,y-2,7,3)
  }
  line(c,INK,4,0,-39,0,-61)
  glow(c,load>.7?'#fa421a':'#ffae3e',0,-64,42)
  fill(c,INK,-10,-76,0,-84,10,-76,6,-53,-6,-53)
  fill(c,load>.67?HOT:SUN,-7,-74,7,-74,4,-56,-4,-56)
  beam(c,MILK,-2,-73,4,15)
  if(load>.6||age>0)line(c,INK,3,-8,-17,0,-12,-2,-10,8,-6)
  c.restore()
}

// Sharp broken grain marks the two permanent lips of the now impassable gap.
function ledge(c,y,s) {
  c.save();c.translate(X,y);c.scale(1,s)
  beam(c,INK,-50,-2,100,8)
  fill(c,'#331c32',-41,2,40,0,43,11,28,8,31,16,-2,9,-8,12,-6,24,-17,14,-31,17,-40,10)
  fill(c,'#b67544',-41,1,40,1,43,7,25,5,29,12,2,5,-14,9,-10,17,-25,9,-38,9)
  line(c,'#733635',2,-41,4,-7,6,2,3,23,6)
  for(const d of [-1,1]){
    beam(c,INK,d*44-5,-3,10,17)
    beam(c,COPPER,d*44-3,-3,5,14)
    oval(c,MILK,d*44,5,1.8)
  }
  beam(c,'#f5b66b',-49,-1,98,1.4)
  c.restore()
}

function splinters(c,b,age,reduced) {
  const elapsed=age-b.impact+.64
  if(elapsed<0) return
  for(let j=0;j<(reduced?2:9);j++) {
    const k=j+b.i*9
    const u=elapsed-.018*j
    if(u<0) continue
    const s=k%2?1:-1
    const impact=.51+.021*(k%6)
    const flight=Math.min(u,impact)
    const drift=u-flight
    const x=X+s*(22+(k*41)%19+flight*(45+k*19%58)+drift*7)
    const y=mid(b.i)-22+flight*(-97-(k*13)%56+301*flight)+(reduced?0:2*Math.sin(u*4+k))
    c.save()
    c.translate(x,y)
    c.rotate(k*1.79+flight*s*5)
    c.scale(1,1-ease(drift/.25)*.53)
    if(drift>0)c.globalAlpha*=.7
    const w=4+(k*59)%13
    fill(c,INK,-w,-3,w,-3,w-4,4,-w,3)
    fill(c,'#bf663d',-w,-3,w,-3,w-7,2,-w,1)
    beam(c,'#ffbb69',-w,-3,w*1.7,1)
    c.restore()
  }
}

function splash(c,b,age,reduced) {
  const v=age-b.impact
  if(v<0 || v>2.2) return
  c.save()
  const y=Math.min(778,mid(b.i)+36)
  c.translate(X+16*b.sign,y)
  c.save()
  c.scale(1,.33)
  for(let i=0;i<3;i++) {
    const u=v-.21*i
    if(u<=0)continue
    const r=21+90*Math.sqrt(u)
    c.globalAlpha=.89*(1-ease(u/1.85))
    oval(c,i===0?SURF:'#b9fdde',0,0,r+12,r,2.8,0,4.3)
    oval(c,'#56c5c4',0,0,r+20,r+8,4,3.8,6.12)
  }
  c.restore()
  const height=Math.max(0,1-Math.abs(1-2*Math.sqrt(clamp(v/.68))))
  if(height>0) {
    c.save()
    c.scale(1,height*(reduced ? .5 : 1))
    c.globalAlpha=1-ease((v-.32)/.42)
    for(const side of [-1,1]) {
      c.save();c.scale(side,1)
      const stretch=b.sign*side*8
      for(const [color,m] of [['#1c889c',1],['#65d7c3',.84],['#e1ffe5',.49]]){
        c.save()
        c.scale(1,m)
        c.beginPath()
        c.moveTo(-12,8)
        c.quadraticCurveTo(-14,-45,8,-68)
        c.bezierCurveTo(2,-22,27,-33,27,-66)
        c.bezierCurveTo(28,-90,58,-97-stretch,57,-77)
        c.bezierCurveTo(31,-79,59,-46,36,-22)
        c.bezierCurveTo(63,-30,63,-66,93,-45)
        c.bezierCurveTo(64,-44,85,9,24,10)
        c.fillStyle=color
        c.fill()
        c.restore()
      }
      oval(c,MILK,57,-80,5,6)
      oval(c,MILK,66,-24,7,5)
      c.restore()
    }
    c.restore()
  }
  if(!reduced && v<.91) {
    for(let k=0;k<27;k++) {
      const u=v-k%5*.023
      if(u<0)continue
      const vx=61+((31*k)%144)
      const vy=192+((157*k)%199)
      const x=(k%2?1:-1)*u*vx, y=u*(460*u-vy)
      if(y>8)continue
      oval(c,[SURF,'#e0ffdd','#3eb3cb'][k%3],x,y,1.5+k%4,3+k%6)
    }
  }
  c.restore()
}

function lifeRing(c,x,y,fan) {
  c.save()
  c.translate(x,y-(fan?16:27))
  const z=fan ? .76 : 1
  c.scale(z,z)
  // Cover the submerged lower half with a wake. Red-and-ivory cork
  // rings leave the player's hat and instrument clear of the waterline.
  oval(c,'#154560',0,16,26,18)
  oval(c,DEEP,0,26,24,10)
  oval(c,'#48a89d',0,7,32,8,3,.1,Math.PI-.1)
  oval(c,'#b6ebca',0,14,30,6,2,.6,2.6)
  beam(c,'#22828a',-18,24,27,1.5)
  beam(c,'#269199',4,30,17,1.5)
  oval(c,INK,0,0,24,9,12,-.42,Math.PI+.42)
  oval(c,HOT,0,-1,24,9,8,-.42,Math.PI+.42)
  for(const a of [.4,1.4,2.4])oval(c,MILK,0,-1,24,9,8,a,a+.39)
  c.restore()
}
