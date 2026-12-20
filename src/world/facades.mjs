// Houses. Each is modelled in its own frame: x along the facade, y up, z out
// towards the street, with the wall at z = 0. All measures are Mara's: she is
// 78 tall, a storey is 104.
import {FX,arc,crescent,shade,mix} from './forge.mjs'
import {PANE,ALWAYS} from './surfaces.mjs'
import {districts as keys,people} from './palette.mjs'
import {random} from './layout.mjs'

const pi=Math.PI
const pick=(r,a)=>a[Math.floor(r()*a.length)]

// Two leaves hinged at the sides of an opening, closed over it while asleep.
export function shutters(f,x,y,z,w,h,c,state,phase) {
  for(const s of [-1,1]) {
    const hx=x+s*(w/2+1), p=f.world(hx,0,z+3), lw=w/2
    f.act(state,s<0?FX.shutterL:FX.shutterR,phase,p[0],p[2])
    const cx=hx-s*lw/2
    f.ink(c,.5).box(cx,y,z+4.4,lw-.8,h,2.8,1)
    f.fine().ink(shade(c,.62),.3)
    for(let i=0;i<5;i++) f.box(cx,y+6+i*(h-12)/5,z+6,lw-7,(h-12)/5-3.2,1.6,.6)
    f.fine(false)
  }
  f.still()
}

// Someone roused from bed, elbows on the sill.
export function sleeper(f,x,y,z,angle,state,phase,r) {
  f.act(state,FX.sleeper,phase,f.world(0,y,0)[1],angle)
  const skin=pick(r,people.skin), top=pick(r,people.pyjama), cap=pick(r,people.cloth)
  f.ink(top,.2).lathe(x,y-6,z,[[0,0],[12,2],[13,12],[8,22],[4,25],[4,25],[0,25]],9)
  f.ink(skin,.35).ball(x,y+29,z+1,8.6,10,1.08)
  if(r()<.55) { // night cap with its tail over one shoulder
    f.ink(cap,.25).lathe(x,y+32,z,[[9.4,0],[9.2,4],[5.5,12],[0,17]],10)
    f.ball(x+6,y+43,z,3.1,6)
  } else f.ink(pick(r,people.hair),.5).ball(x,y+33,z-2,9.3,9,.95)
  f.ink(top,.2).rod([[x-11,y+14,z],[x-13,y+6,z+9],[x-4,y+4,z+13]],3.4,6).rod([[x+11,y+14,z],[x+13,y+6,z+9],[x+4,y+4,z+13]],3.4,6)
  f.ink('#1b1430',.6).ball(x-3,y+30,z+9,1.1,5).ball(x+3,y+30,z+9,1.1,5)
  f.still()
}

export function windowUnit(f,p,x,y,w,h,o) {
  const {state,phase,seed,trim,shutter,hood,kind=PANE.room,z=0,box=false,cloth}=o
  p.add(f,x,y,z+.7,w,h,{state,seed,kind,phase})
  f.ink(trim,.45)
  if(kind===PANE.arch) {
    const a=arc(0,0,w/2+4,0,pi,9).map(([u,v])=>[x+u,y+h-w/2+v]), b=arc(0,0,w/2,pi,0,9).map(([u,v])=>[x+u,y+h-w/2+v])
    for(let i=0;i<9;i++) f.slab([a[i],a[i+1],b[8-i],b[9-i]].reverse(),z,5,false,false)
    f.box(x-w/2-2,y,z+2,4,h-w/2,6,1).box(x+w/2+2,y,z+2,4,h-w/2,6,1)
  } else {
    f.box(x-w/2-2,y-1,z+2,4.4,h+2,6,1).box(x+w/2+2,y-1,z+2,4.4,h+2,6,1).box(x,y+h-1,z+2,w+8,5,6.6,1)
    if(hood===1) f.box(x,y+h+4,z+4,w+16,4.5,12,1.4)
    if(hood===2) f.slab([[x-w/2-9,y+h+4],[x+w/2+9,y+h+4],[x,y+h+17]],z,8)
  }
  f.fine().ink(trim,.45).box(x,y,z+1.6,2.4,h,2.6,.6).box(x,y+h*.56,z+1.6,w,2.4,2.6,.6).fine(false)
  f.ink(shade(trim,.86),.4).box(x,y-6,z+5,w+14,5.5,12,1.5)
  if(shutter) shutters(f,x,y+1,z+1.5,w+1,h-1,shutter,state,phase)
  if(box) {
    f.ink('#7b4a34',.3).box(x,y-4,z+14,w+2,9,9,1.5)
    for(let i=0;i<4;i++) {
      f.act(0,FX.leaf,(seed*7+i*.23)%1).fine(i%2===1)
      f.weight=.35
      f.ink(i%2?'#2f8f62':'#4fae6a',.25).leaves(x-w/2+6+i*(w-12)/3,y+6,z+14,6.2,random(seed*9999+i),['#2f8f62','#4fae6a','#1f6f5c'],11,.9)
      f.ink(cloth,.3).ball(x-w/2+8+i*(w-12)/3,y+13,z+17,3,5)
      f.still()
    }
    f.fine(false)
  }
}

// A striped awning with a scalloped edge. It is folded up while asleep.
export function awning(f,x,y,z,w,out,a,b,state,phase) {
  const n=Math.max(4,Math.round(w/17)), s=w/n, drop=out*.48
  for(let i=0;i<n;i++) {
    const u=x-w/2+s*i, top=f.world(0,y,0)[1]
    f.act(state,FX.unfurl,phase,top,0)
    f.ink(i%2?b:a,.35)
    const bow=[[z,y],[z+out*.45,y-drop*.22],[z+out*.82,y-drop*.62],[z+out,y-drop]]
    for(let k=0;k<3;k++) {
      const [z0,y0]=bow[k],[z1,y1]=bow[k+1], l=Math.hypot(z1-z0,y1-y0), ny=(z1-z0)/l, nz=(y0-y1)/l
      f.quadI(f.v(u,y0,z0,0,ny,nz),f.v(u,y1,z1,0,ny,nz),f.v(u+s,y1,z1,0,ny,nz),f.v(u+s,y0,z0,0,ny,nz))
      f.c=shade(i%2?b:a,.45)
      f.quadI(f.v(u+s,y0-1,z0,0,-ny,-nz),f.v(u+s,y1-1,z1,0,-ny,-nz),f.v(u,y1-1,z1,0,-ny,-nz),f.v(u,y0-1,z0,0,-ny,-nz))
      f.ink(i%2?b:a,.35)
    }
    f.weight=.5
    const lip=arc(u+s/2,y-drop-6,s/2,pi,2*pi,5,6)
    f.slab([[u,y-drop],...lip,[u+s,y-drop]],z+out-1,1.4)
    f.weight=0
  }
  f.still()
}

function hangingSign(f,x,y,c,trim,shape,state,angle) {
  f.ink('#20284c',.6).rod([[x,y+10,0],[x,y+10,30]],1.5,5).fine().rod([[x,y-2,0],[x,y+9,20]],1,4).fine(false)
  f.act(state,FX.sign,(x*.13+y*.07+100)%1,f.world(0,y+10,0)[1],angle+pi/2)
  f.save().move(x,y,20).turn(pi/2)
  f.ink(c,.6)
  const t=2.6
  if(shape===0) { f.slab(arc(0,-6,12,0,2*pi,18).slice(0,-1),-t/2,t,true); f.ink(trim,.7,.5).slab(crescent(0,-6,8.5,4,-3.4,7,12),t/2,1.2) }
  else if(shape===1) { f.slab([[-13,-18],[13,-18],[13,4],[0,9],[-13,4]],-t/2,t); f.ink(trim,.7,.5).slab(arc(0,-7,6,0,2*pi,10).slice(0,-1),t/2,1.4,true) }
  else if(shape===2) { f.slab([[-15,-6],[-6,-14],[8,-12],[16,-17],[14,-6],[16,4],[8,0],[-6,3]],-t/2,t); f.ink(trim,.7,.4).ball(-7,-4,t/2+1,1.8,6) }
  else { f.slab([[-5,-20],[5,-20],[12,-8],[5,6],[-5,6],[-12,-8]],-t/2,t); f.ink(trim,.7,.5).box(0,-12,t/2,3,12,1.6,.5).box(0,-8,t/2,10,3,1.6,.5) }
  f.back().still()
}

export function lantern(f,x,y,z,s,state,c='#ffc25e',phase=0) {
  f.ink('#1d2448',.6).box(x,y+13*s,z,11*s,3*s,11*s,1).lathe(x,y+15*s,z,[[6*s,0],[2*s,5*s],[0,6*s]],6).box(x,y-1,z,8*s,2*s,8*s,.6)
  f.act(state,FX.lamp,phase).ink(c,.4,3.2).box(x,y+1*s,z,8*s,12*s,8*s,1.4)
  f.still()
}

function door(f,p,x,w,h,c,trim,state,seed,o={}) {
  f.ink(shade(trim,.9),.4).box(x-w/2-4,0,2,7,h+6,9,1.6).box(x+w/2+4,0,2,7,h+6,9,1.6)
  if(o.arch) f.slab([...arc(x,h,w/2+8,0,pi,10),...arc(x,h,w/2,pi,0,10)],-1,8)
  else f.box(x,h+4,3,w+18,8,13,1.6)
  f.ink(c,.6).box(x,3,1.5,w,h-2,5,1)
  f.fine().ink(shade(c,.7),.5).box(x-w*.23,10,4.4,w*.34,h*.34,1.4,.6).box(x+w*.23,10,4.4,w*.34,h*.34,1.4,.6).fine(false)
  p.add(f,x,h*.55,4.4,w*.62,h*.34,{state,seed,kind:PANE.room,phase:.05})
  f.ink('#ffc25e',.9).ball(x+w*.36,h*.45,5.5,2,6)
  f.ink('#8d86ad',.3).box(x,0,9,w+20,3.4,16,1).box(x,0,5,w+12,6.6,10,1)
}

// Roof furniture.
function chimney(f,x,y,z,h,c) {
  f.ink(c,.25).box(x,y,z,16,h,14,1.4).ink(shade(c,1.25),.3).box(x,y+h-4,z,20,5,18,1.2)
  f.ink('#c46a48',.3).post(x-4,y+h,z,3,8,6,2.4).post(x+4,y+h,z,3,6,6,2.4)
}
function dormer(f,p,x,y,z,c,roof,trim,state,seed) {
  f.ink(c,.3).box(x,y,z-12,34,32,30,1.4)
  f.ink(roof,.35).save().move(x,y+31,z-12).turn(pi/2).roof(0,0,0,30,34,17,'gable',4).back()
  f.save().move(0,0,z+3)
  windowUnit(f,p,x,y+7,20,20,{state,phase:.7,seed,trim})
  f.back()
}
// A solid in the facade's plane carried back over the whole depth.
function crown(f,points,z,d,c,trim) {
  f.ink(c,.3).slab(points,z-d,d)
  f.ink(trim,.45)
  const n=points.length
  for(let i=1;i<n-1;i++) {
    const a=points[i],b=points[i+1]??points[0]
    if(i===n-1) continue
    f.rod([[a[0],a[1],z],[b[0],b[1],z]],2.6,5)
  }
}

export function house(f,p,h) {
  const key=keys[h.district], r=random(h.seed^0x77), state=h.id, d=h.d, w=h.w
  const wall=key.walls[h.seed%key.walls.length], trim=pick(r,key.trim), roofC=pick(r,key.roof)
  const shutterC=key.shutter[(h.seed>>4)%key.shutter.length], lowC=r()<.5?shade(wall,.55):mix(shade(wall,.5),key.roof[0],.55)
  const st=Math.max(1,h.storeys), S=104, body=st*S+8
  const trade=h.kind==='shop'||h.kind==='cafe'||h.kind==='dyer', yard=h.kind==='works'||h.kind==='shed'||h.kind==='boathouse'||h.kind==='loft'
  f.save().move(h.x,0,h.y).turn(h.side)
  // masses: a plinth, a darker ground floor and upper floors that lean out
  const jut=d>90&&h.kind!=='glasshouse'?5:0
  f.ink(shade(lowC,.7),.25).box(0,0,-d/2+2,w+3,12,d+5,2)
  f.ink(lowC,.3).box(0,4,-d/2-.5,w-3,S-2,d-1,2)
  if(h.kind==='glasshouse') { glasshouse(f,p,h,key,trim,r); f.back(); return }
  if(st>1) f.ink(wall,.32).box(0,S-2,-d/2+jut/2,w,body-S+2,d+jut,3)
  const F=jut
  // corner piers catch the light and keep neighbours apart
  f.ink(shade(wall,1.22),.35)
  if(st>1) f.box(-w/2+5,S+3,F+1,9,body-S-8,6,1.8).box(w/2-5,S+3,F+1,9,body-S-8,6,1.8)
  f.ink(trim,.42).box(0,S-5,F+1,w+5,9,12,2)
  for(let i=2;i<st;i++) f.fine().ink(shade(trim,.85),.4).box(0,i*S-1,F,w+1,4,6,1.2).fine(false)
  // ground floor
  const angle=h.side
  if(trade) {
    const dw=Math.min(40,w*.26), right=r()<.5?1:-1, dx=right*(w/2-dw/2-13), sx=-right*(dw/2+7), sw=w-dw-46
    door(f,p,dx,dw,78,shutterC,trim,state,r())
    p.add(f,sx,20,2.4,sw,58,{state,seed:r(),kind:PANE.shop,phase:.02})
    f.ink(shutterC,.5).box(sx,4,1,sw+8,15,7,1.6).box(sx-sw/2-4,16,2,7,66,8,1.4).box(sx+sw/2+4,16,2,7,66,8,1.4)
    f.ink(trim,.4).box(sx,18,4,sw+12,4,12,1)
    f.fine(); for(let i=1;i<3;i++) f.ink(trim,.4).box(sx-sw/2+i*sw/3,21,2.6,2.6,57,3,.7); f.fine(false)
    f.ink(shade(shutterC,.7),.4).box(0,84,4,w-16,22,8,2)
    p.add(f,0,86.5,8.4,w-26,17,{state,kind:PANE.sign,arg:['moon','glass','rail','ferry','salt','rain','rope'].indexOf(h.district)*9+h.id%9,phase:.15})
    awning(f,sx,83,7,sw+14,34,pick(r,key.cloth),key.cloth[1],state,.1)
    hangingSign(f,right*(w/2-8),128,pick(r,key.cloth),'#ffd58a',Math.floor(r()*4),state,angle)
    if(h.kind==='cafe') for(const t of [-1,1]) {
      const x=sx+t*sw*.28
      f.ink('#e9e2d6',.5).lathe(x,22,24,[[0,0],[10,0],[10.5,1.6],[10,2.6],[0,2.6]],10).ink('#232a50',.5).post(x,0,24,1.4,22,5)
      f.ink(key.accent,.4).lathe(x+13,0,21,[[5,0],[2,9],[5,16],[5,18],[0,18]],7)
    }
  } else if(yard) {
    const gw=Math.min(w*.52,104), gx=(r()-.5)*(w-gw-40)
    f.ink('#141a3a',.3).box(gx,2,0,gw,86,3,1)
    const c=pick(r,key.shutter)
    for(const s of [-1,1]) { // big doors stand ajar once the street is up
      const hx=gx+s*gw/2, q=f.world(hx,0,3); f.act(state,s<0?FX.shutterL:FX.shutterR,.25,q[0],q[2])
      f.ink(c,.45).box(hx-s*gw/4,4,4,gw/2-1.5,82,4,1.4)
      f.ink(trim,.4).box(hx-s*gw/4,14,6.4,gw/2-8,5,2,.8).box(hx-s*gw/4,62,6.4,gw/2-8,5,2,.8)
      f.fine().save().move(hx-s*gw/4,38,6.6).roll(s*.72).box(0,-24,0,5,48,1.6,.6).back().fine(false)
      f.still()
    }
    p.add(f,gx,4,1.8,gw-4,82,{state,seed:r(),kind:PANE.shop,phase:.2})
    f.ink(trim,.42).box(gx,88,3,gw+16,8,12,2)
    p.add(f,gx,98.5,F+7.4,Math.min(gw+30,w-30),15,{state,kind:PANE.sign,arg:['moon','glass','rail','ferry','salt','rain','rope'].indexOf(h.district)*9+h.id%9,phase:.15})
    f.ink(shade(wall,.6),.4).box(gx,97,F+3,Math.min(gw+36,w-24),18,7,2)
    const ox=gx>0?-w/2+26:w/2-26
    if(w>170) windowUnit(f,p,ox,36,28,36,{state,phase:.3,seed:r(),trim,hood:1})
  } else {
    const dx=(r()<.5?-1:1)*w*.2*(w>130?1:0), dw=38
    door(f,p,dx,dw,80,shutterC,trim,state,r(),{arch:r()<.5})
    lantern(f,dx+dw/2+14,66,8,.72,state,key.lamp,.05)
    const q=-Math.sign(dx||1)
    if(w>120) { const x=q*w*.23; windowUnit(f,p,x,34,Math.min(44,w*.24),42,{state,phase:.2,seed:r(),trim,shutter:shutterC,hood:1,box:r()<.6,cloth:pick(r,key.cloth)}) }
    else if(w>90) finds(f,p,q>0?dx+30:-w/2+8,q>0?w/2-8:dx-30,state,r,key)
    const o0=dx-q*(dw/2+28),o1=-q*(w/2-8); if(Math.abs(o1-o0)>34&&w>130) finds(f,p,Math.min(o0,o1),Math.max(o0,o1),state,r,key)
  }
  // upper floors
  const bays=Math.max(1,Math.round(w/(r()<.5?74:62))), bw=(w-14)/bays, ww=Math.min(37,bw*.45), arched=r()<.28, hood=r()<.5?1:2
  const leaves=bw>ww*2+2&&r()<.86
  for(let s=1;s<st;s++) {
    const balcony=r()<.34&&bays>1?Math.floor(r()*bays):-1
    for(let b=0;b<bays;b++) {
      const x=-w/2+7+bw*(b+.5), y=s*S+22, hh=s===st-1&&st>2?50:60, on=balcony===b
      windowUnit(f,p,x,on?y-12:y,ww,on?hh+12:hh,{state,phase:Math.min(.95,.18+s*.16+r()*.3),seed:r(),trim,z:F,hood:arched?0:hood,kind:arched?PANE.arch:PANE.room,
        shutter:leaves&&!on?shutterC:null,box:!on&&r()<.28,cloth:pick(r,key.cloth)})
      if(on) {
        const bwid=Math.min(bw-4,ww+26)
        f.ink(shade(trim,.8),.4).box(x,y-22,F+11,bwid,6,24,1.6)
        f.ink('#232a50',.6).rod([[x-bwid/2+2,y+4,F+1],[x-bwid/2+2,y+4,F+21],[x+bwid/2-2,y+4,F+21],[x+bwid/2-2,y+4,F+1]],1.7,5)
        f.fine(); for(let i=0;i<=7;i++) f.rod([[x-bwid/2+2+i*(bwid-4)/7,y-17,F+21],[x-bwid/2+2+i*(bwid-4)/7,y+4,F+21]],.9,4); f.fine(false)
      }
      if(r()<.30) sleeper(f,x+(r()-.5)*4,(on?y-12:y)+3,F+(on?8:0),h.side,state,Math.min(.95,.4+r()*.5),r)
    }
    // the sides are seen at every corner and gap
    if(d>80) for(const q of [-1,1]) {
      f.save().move(q*w/2,0,-d*.5).turn(q*pi/2)
      windowUnit(f,p,d>130?-d*.2:0,s*S+26,28,46,{state,phase:.5+r()*.4,seed:r(),trim,hood:1})
      if(d>130) windowUnit(f,p,d*.2,s*S+26,28,46,{state,phase:.5+r()*.4,seed:r(),trim,hood:1})
      f.back()
    }
  }
  // at street level the side walls carry most of the finds
  if(d>70) for(const q of [-1,1]) { f.save().move(q*(w/2-1.4),0,-d/2).turn(q*pi/2); finds(f,p,-d/2+8,d/2-8,state,r,key); f.back() }
  // a flag or a banner that drops when the street wakes
  if(r()<.4&&st>1) {
    const x=(r()<.5?-1:1)*(w/2-7), y=body-22, c=pick(r,key.cloth)
    f.ink('#232a50',.5).rod([[x,y,F],[x,y+5,F+34]],1.6,5)
    f.act(state,FX.unfurl,.5,f.world(0,y,0)[1],0)
    f.save().move(x,y-74,F+18).turn(pi/2)
    f.ink(c,.25)
    const N=6; for(let i=0;i<N;i++) { const a=74-74*i/N,b=74-74*(i+1)/N,k=i/N,l=(i+1)/N, notch=i===N-1?10:0
      for(const [z,s] of [[.6,1],[-.6,-1]]) { const q=[f.v(-12,a,z,0,0,s,k),f.v(-12,b,z,0,0,s,l),f.v(0,b+notch,z,0,0,s,l),f.v(0,a,z,0,0,s,k),f.v(12,b,z,0,0,s,l),f.v(12,a,z,0,0,s,k)]
        if(s>0) f.quadI(q[0],q[1],q[2],q[3]).quadI(q[3],q[2],q[4],q[5]); else f.quadI(q[3],q[2],q[1],q[0]).quadI(q[5],q[4],q[2],q[3]) } }
    f.ink('#ffe9b1',.4).slab(arc(0,44,6.5,0,2*pi,12).slice(0,-1),.8,1.2,true)
    f.back().still()
  }
  // cornice and roof
  const top=body
  f.ink(trim,.42).box(0,top-6,F/2-d/2+2,w+10,9,d+F+12,2.4)
  f.fine(); for(let i=0;i<Math.floor(w/15);i++) f.box(-w/2+9+i*15,top-13,F+3,6,8,7,1.2); f.fine(false)
  roofs(f,p,h,{top:top+3,w,d:d+F,z:F/2-d/2,F,r,wall,trim,roofC,key,state})
  f.back()
}

// What people leave on a wall: bills, pipes, ivy, a ladder, a cat flap. Each
// stretch gets its own few, so there is always something to notice.
function finds(f,p,x0,x1,state,r,key,night=true) {
  const w=x1-x0, n=Math.max(1,Math.round(w/64)), list=['bills','pipe','ivy','bills','meter','flap','ladder','arrow','bills','broom','vent']
  let last=''
  for(let i=0;i<n;i++) {
    const x=x0+(i+.5)*w/n+(r()-.5)*10; let k; do k=list[Math.floor(r()*list.length)]; while(k===last); last=k
    if(k==='bills') { const m=1+Math.floor(r()*3); for(let j=0;j<m;j++) { f.save().move(x+(j-(m-1)/2)*23,42+r()*9,.9+j*.15).roll((r()-.5)*.11); p.add(f,0,0,0,20,39,{state,seed:r(),kind:PANE.bill,arg:Math.floor(r()*16)}); f.back() } }
    if(k==='pipe') { f.ink('#3a4478',.6).rod([[x,0,5],[x,97,5]],2.8,7).rod([[x,62,5],[x+16,56,5],[x+16,0,5]],2,6); for(const y of [14,50,88]) f.box(x,y,3,9,3.4,8,1) }
    if(k==='ivy') { f.weight=.3; let X=x,Y=0; const c=['#1f6f5c','#2f8f62','#4fae6a','#8a3a4a']; for(let j=0;j<9;j++) { f.act(0,FX.leaf,r()).ink(c[0],.3).leaves(X,Y+8,3,8.5+r()*5,r,[c[j%3],c[(j+1)%4]],10,1.1); Y+=10+r()*7; X+=(r()-.5)*19 } f.still() }
    if(k==='meter') { f.ink(pick(r,key.shutter),.5).box(x,36,4,19,26,8,1.6).ink('#ffe9b1',.6).lathe(x,0,0,[[0,0]],3); f.save().move(x,53,8).tilt(pi/2).lathe(0,0,0,[[6,0],[6,1.4],[6,1.4],[0,1.4]],12).back(); f.ink('#3a4478',.5).rod([[x-5,36,4],[x-5,0,4]],1.6,5).rod([[x+5,62,4],[x+5,98,4]],1.6,5) }
    if(k==='flap') { // a small door with someone in it
      f.ink('#ffe9b1',.4).slab([[x-11,2],[x+11,2],...arc(x,17,11,0,pi,10)],0,2.4).ink('#1b1430',.2).slab([[x-8,3],[x+8,3],...arc(x,16,8,0,pi,10)],2.4,.4)
      f.act(0,FX.lamp).still(); f.ink('#e89a4a',.3).ball(x,11,4,5.4,10).slab([[x-5,14],[x-1,15],[x-4,20]],3,2).slab([[x+1,15],[x+5,14],[x+4,20]],3,2).act(ALWAYS,FX.lamp).ink('#d8ffb0',.3,1.6).ball(x-2,12,9,1.1,6).ball(x+2,12,9,1.1,6).still() }
    if(k==='ladder') { f.ink('#b98050',.3); f.save().move(x,0,3).tilt(.16).rod([[-8,0,14],[-8,94,14]],1.6,5).rod([[8,0,14],[8,94,14]],1.6,5); for(let y=10;y<92;y+=13) f.rod([[-8,y,14],[8,y,14]],1.2,4); f.back(); f.ink(key.accent,.5).lathe(x+18,0,12,[[6,0],[8,13],[6.6,13],[0,11]],10) }
    if(k==='arrow') { const s=r()<.5?-1:1; f.ink(key.roof[0],.5).slab((s>0?[[x-20,58],[x+12,58],[x+24,68],[x+12,78],[x-20,78]]:[[x-12,58],[x+20,58],[x+20,78],[x-12,78],[x-24,68]]),1,3).ink(key.lamp,.6).slab(crescent(x-s*4,68,7,x-s*4+3.6,70,5.8,10),4,1.2) }
    if(k==='broom') { f.ink('#b98050',.3).rod([[x,12,11],[x+7,88,3]],1.6,5).ink('#e8cf9a',.15).lathe(x-1,0,12,[[8,0],[6,10],[2.4,15],[0,15]],9).ink(key.walls[1],.5).lathe(x+20,0,11,[[8,0],[10.5,17],[9,17],[0,14]],11).rod(arc(x+20,17,10,0,pi,8).map(q=>[q[0],q[1],11]),.8,4) }
    if(k==='vent') { f.ink('#2a3560',.5).box(x,66,2,26,16,5,1.4); f.fine().ink('#141a3a',.3); for(let j=0;j<4;j++) f.box(x,68.5+j*3.4,5,21,1.5,1,.3); f.fine(false) }
  }
  f.still()
}

function roofs(f,p,h,o) {
  const {top,w,d,z,F,r,wall,trim,roofC,key,state}=o, k=r()
  const styles={moon:['mansard','step','bell','turret','gable','mansard'],glass:['gable','dome','hip','bell','hip'],rail:['saw','flat','saw','mansard','gable'],
    ferry:['step','gable','hip','bell','step'],salt:['dome','flat','hip','dome'],rain:['tiers','tiers','turret','bell','gable'],rope:['gable','hip','hoist','gable','hoist']}[h.district]
  const style=d<80?'parapet':styles[Math.floor(k*styles.length)]
  if(style==='mansard'||style==='turret') {
    const a=w/2-1,c=d/2-1,rh=54,i=16
    const L=[[-a,0,c],[a,0,c],[a,0,-c],[-a,0,-c]],M=[[-a+i,rh,c-i],[a-i,rh,c-i],[a-i,rh,-c+i],[-a+i,rh,-c+i]]
    for(let j=0;j<4;j++) { const n=(j+1)%4; f.flat(...[L[j],L[n],M[n],M[j]].map(v=>[v[0],v[1]+top,v[2]+z])) }
    f.ink(shade(roofC,1.3),.4).box(0,top+rh-1,z,w-i*2+4,6,d-i*2+4,2)
    const n=w>170?2:1
    if(style==='mansard') for(let j=0;j<n;j++) dormer(f,p,n>1?(j-.5)*w*.44:0,top+5,z+c-2,wall,shade(roofC,.8),trim,state,r())
    if(style==='turret') {
      const s=r()<.5?-1:1,x=s*(w/2-26),y=top-40
      f.ink(wall,.35).lathe(x,y,z+c-12,[[22,0],[26,14],[26,14],[26,76],[26,76]],10).ink(trim,.45).lathe(x,y+74,z+c-12,[[26,0],[31,3],[31,8],[26,10]],10)
      f.ink(key.roof[1],.6).lathe(x,y+82,z+c-12,[[29,0],[25,14],[14,34],[4,58],[0,74]],10)
      f.ink('#ffc25e',.9).ball(x,y+158,z+c-12,4.5,8)
      f.save().move(x,0,z+c-12)
      for(const t of [-.8,0,.8]) { f.save().turn(t).move(0,0,26); windowUnit(f,p,0,y+24,13,36,{state,phase:.8,seed:r(),trim}); f.back() }
      f.back()
    }
    chimney(f,-w*.3,top+30,z-d*.22,58,shade(wall,.7))
  } else if(style==='step'||style==='bell') {
    const a=w/2, gh=Math.min(96,w*.5)
    const pts=style==='step'
      ?[[-a,0],[a,0],[a,gh*.26],[a*.72,gh*.26],[a*.72,gh*.52],[a*.46,gh*.52],[a*.46,gh*.78],[a*.2,gh*.78],[a*.2,gh],[-a*.2,gh],[-a*.2,gh*.78],[-a*.46,gh*.78],[-a*.46,gh*.52],[-a*.72,gh*.52],[-a*.72,gh*.26],[-a,gh*.26]]
      :[[-a,0],[a,0],[a,gh*.2],...arc(a,gh*.62,a*.46,-pi/2,-pi,6,gh*.42).slice(1),...arc(0,gh*.62,a*.54,0,pi,12,gh*.44).slice(1,-1),...arc(-a,gh*.62,a*.46,0,-pi/2,6,gh*.42),[-a,gh*.2]]
    crown(f,pts.map(([x,y])=>[x,y+top]),F,9,wall,trim)
    f.ink(roofC,.35).save().move(0,top,z-4).turn(pi/2).roof(0,0,0,d-6,w-12,gh*.8,'gable',2).back()
    f.save().move(0,0,F); windowUnit(f,p,0,top+gh*.22,26,gh*.42,{state,phase:.8,seed:r(),trim,kind:PANE.arch}); f.back()
    f.ink(trim,.5).ball(0,top+gh+8,F-4,6,8)
    chimney(f,w*.3,top+18,z-d*.2,64,shade(wall,.7))
  } else if(style==='gable'||style==='hip'||style==='hoist') {
    const turned=style==='hoist'||r()<.4, rh=Math.min(78,(turned?w:d)*.46)
    f.save().move(0,top,z); if(turned) f.turn(pi/2)
    f.ink(roofC,.4).roof(0,0,0,turned?d:w,turned?w:d,rh,style==='hip'?'hip':'gable',8); f.back()
    if(style==='hoist') {
      f.ink('#6b3d3f',.35).box(0,top+rh*.62,F+22,8,8,52,1.5).rod([[0,top+rh*.62,F+42],[0,top-40,F+42]],1.2,5)
      f.act(state,FX.sign,.3,f.world(0,top+rh*.6,0)[1],h.side).ink(pick(r,key.cloth),.35).box(0,top-62,F+42,24,22,24,2).still()
      f.save().move(0,0,F); windowUnit(f,p,0,top+4,28,rh*.48,{state,phase:.75,seed:r(),trim}); f.back()
    } else if(!turned&&w>110) for(const s of w>170?[-1,1]:[0]) dormer(f,p,s*w*.24,top+3,z+d/2-12,wall,shade(roofC,.8),trim,state,r())
    else { f.save().move(0,0,F); windowUnit(f,p,0,top+5,24,rh*.42,{state,phase:.75,seed:r(),trim}); f.back() }
    chimney(f,w*.28,top+10,z-d*.1,rh+34,shade(wall,.7))
  } else if(style==='dome') {
    const R=Math.min(w,d)*.42
    f.ink(shade(wall,1.1),.35).post(0,top,z,R+3,20,14).ink(trim,.45).lathe(0,top+18,z,[[R+3,0],[R+8,3],[R+8,7],[R,9]],16)
    f.ink(pick(r,key.roof),.75).lathe(0,top+25,z,[[R,0],[R*1.04,R*.28],[R*.86,R*.66],[R*.46,R*.96],[R*.1,R*1.12],[0,R*1.14]],16)
    f.ink('#ffc25e',.9).post(0,top+23+R*1.12,z,2,20,6).ball(0,top+48+R*1.12,z,5,8)
    f.save().move(0,0,z); for(const t of [-.6,.6,0]) { f.save().turn(t).move(0,0,R+3); p.add(f,0,top+4,.8,12,12,{state,seed:r(),kind:PANE.rose,phase:.8}); f.back() } f.back()
  } else if(style==='saw') {
    const n=Math.max(2,Math.round(w/70)), s=w/n
    for(let i=0;i<n;i++) {
      const x=-w/2+s*i
      f.ink(roofC,.35).slab([[x,top],[x+s,top],[x+s,top+8],[x+6,top+52],[x,top+52]],z-d/2,d)
      f.save().move(x,0,z).turn(-pi/2); p.add(f,0,top+12,.8,d*.8,34,{state,seed:r(),kind:PANE.far,phase:.5+i*.1}); f.back()
    }
    const x=w*.3
    f.ink('#9c4a3c',.3).lathe(x,top,z-d*.3,[[15,0],[11,120],[11,120],[14,124],[14,134],[10,136]],10)
    f.ink('#ffe2b0',.3).lathe(x,top+92,z-d*.3,[[12.6,0],[12.2,12]],10)
  } else if(style==='tiers') {
    const R=[[w+26,d+26,0],[w-18,d-18,44]]
    for(const [a,b,y] of R) {
      const H=26,i=30
      const L=[[-a/2,0,b/2],[a/2,0,b/2],[a/2,0,-b/2],[-a/2,0,-b/2]],M=[[-a/2+i,H,b/2-i],[a/2-i,H,b/2-i],[a/2-i,H,-b/2+i],[-a/2+i,H,-b/2+i]]
      f.ink(roofC,.5); for(let j=0;j<4;j++) { const n=(j+1)%4; f.flat(...[L[j],L[n],M[n],M[j]].map(v=>[v[0],v[1]+top+y,v[2]+z])) }
      f.flat(...[L[3],L[2],L[1],L[0]].map(v=>[v[0],v[1]+top+y,v[2]+z]))
      f.ink(key.accent,.5).rod([...L,L[0]].map(v=>[v[0],v[1]+top+y+1,v[2]+z]),2.4,5)
      f.ink(wall,.3).box(0,top+y+H-4,z,a-i*2,y?14:24,b-i*2,2)
      if(!y) { f.save().move(0,0,z+b/2-i); for(const t of [-1,0,1]) p.add(f,t*(a-60)*.3,top+H-1,.7,20,16,{state,seed:r(),kind:PANE.room,phase:.8}); f.back() }
    }
    f.ink(roofC,.5).save().move(0,top+78,z).roof(0,0,0,w-60,d-60,26,'hip',12).back()
    for(const s of [-1,1]) lantern(f,s*(w/2+6),top-22,z+d/2+8,.8,state,pick(r,['#ff8fa0','#ffb470','#ffd88a']),.6)
  } else { // flat, or a shallow house: a parapet with its name day in lamps
    f.ink(wall,.3).box(0,top-2,F-5,w,24,9,2).ink(trim,.45).box(0,top+20,F-5,w+6,6,13,2)
    const n=Math.max(2,Math.round(w/60)); for(let i=0;i<=n;i++) f.lathe(-w/2+6+i*(w-12)/n,top+26,F-5,[[4,0],[3,2],[5.6,6],[6,9],[4.6,13],[0,15]],12)
    if(d>80) { f.ink(shade(wall,.6),.2).box(0,top-2,z,w-8,6,d-8,1); if(r()<.6) tank(f,w*.2,top,z-d*.15,key) ; chimney(f,-w*.32,top,z-d*.2,46,shade(wall,.7)) }
  }
}
function tank(f,x,y,z,key) {
  f.ink('#3a2f55',.4); for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]) f.rod([[x+a*16,y,z+b*16],[x+a*13,y+34,z+b*13]],2,5)
  f.ink('#a8603f',.3).lathe(x,y+34,z,[[0,0],[21,0],[21,0],[21,38],[21,38]],12).ink(key.roof[1],.5).lathe(x,y+72,z,[[25,0],[0,20]],12)
  f.ink('#e0a060',.5).fine(); for(const q of [8,28]) f.lathe(x,y+34+q,z,[[21.6,0],[21.6,3]],12); f.fine(false)
}

// Glass Hill grows its vegetables over the shops.
function glasshouse(f,p,h,key,trim,r) {
  const w=h.w,d=h.d,state=h.id,n=Math.max(3,Math.round(w/46)),s=w/n,base=34,H=Math.max(112,h.h*.5),R=d/2
  f.ink(key.walls[h.seed%6],.35).box(0,0,-R,w,base,d,2).ink(trim,.45).box(0,base-2,-R,w+6,6,d+6,2)
  const curve=t=>{ const a=t*pi; return [-R+Math.cos(a)*R*(1),base+(t<.18||t>.82?0:0)+Math.pow(Math.sin(a),.62)*H] }
  f.ink('#f2ffe4',.6)
  for(let i=0;i<=n;i++) f.rod(Array.from({length:13},(_,k)=>{ const [z,y]=curve(k/12); return [-w/2+i*s,y,z] }),2.2,5)
  for(const t of [.12,.3,.5,.7,.88]) { const [z,y]=curve(t); f.rod([[-w/2,y,z],[w/2,y,z]],1.7,5) }
  // panes follow the curve in six bands
  for(let i=0;i<n;i++) for(let k=0;k<6;k++) {
    const [z0,y0]=curve(.0+k/6),[z1,y1]=curve((k+1)/6), l=Math.hypot(z1-z0,y1-y0), a=Math.atan2(y1-y0,-(z1-z0))
    f.save().move(-w/2+(i+.5)*s,y0,z0).tilt(-(pi/2-a)); p.add(f,0,0,0,s,l,{state,seed:r(),kind:PANE.leaf,phase:.1+k*.1+r()*.2}); f.back()
  }
  for(const q of [-1,1]) { f.save().move(q*w/2,base,-R).turn(q*pi/2); p.add(f,0,0,0,d*.72,H*.78,{state,seed:r(),kind:PANE.leaf,phase:.3}); f.back() }
  f.ink('#ffc25e',.9); for(let i=0;i<=n;i+=2) f.ball(-w/2+i*s,base+H+6,-R,4,7)
  door(f,p,0,36,74,key.shutter[0],trim,state,r(),{arch:true})
  lantern(f,32,62,8,.7,state,key.lamp)
}

// The row behind. One block, one roof, a few lights left on.
export function back(f,p,b) {
  const key=keys[b.district], r=random(b.seed), c=mix(key.walls[b.seed%6],key.sky[1],.62), roof=mix(pick(r,key.roof),key.sky[0],.35)
  f.save().move(b.x,0,b.y)
  f.ink(c,.15).brick(0,0,0,b.w,b.h,b.d).ink(shade(c,1.4),.2).box(0,b.h-6,0,b.w+8,8,b.d+8,2)
  if(b.kind==='spire') f.ink(roof,.3).lathe(0,b.h,0,[[b.w*.36,0],[b.w*.3,40],[b.w*.3,40],[b.w*.34,46],[0,150]],8)
  if(b.kind==='dome') f.ink(roof,.5).lathe(0,b.h,0,[[b.w*.38,0],[b.w*.4,24],[b.w*.28,b.w*.36],[0,b.w*.48]],12).post(0,b.h+b.w*.45,0,2,40,5)
  if(b.kind==='gable') f.ink(roof,.3).roof(0,b.h,0,b.w,b.d,60)
  if(b.kind==='tank') tank(f,0,b.h,0,key)
  for(let i=0;i<4;i++) { f.save().turn(i*pi/2); const ww=i%2?b.d:b.w, dd=i%2?b.w:b.d
    f.move(0,0,dd/2)
    for(let y=b.h-60;y>b.h-330&&y>40;y-=54) for(let x=-ww/2+24;x<ww/2-14;x+=32) if(r()<.5) p.add(f,x,y,.8,13,20,{state:r()<.16?ALWAYS:b.house??0,seed:r(),kind:PANE.far,phase:r()*.9})
    f.back() }
  f.back()
}
