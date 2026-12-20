// Everything between the houses: lamps, lines of flags, quays, bridges, boats,
// trees and the clutter people leave by their doors. One function per thing,
// each drawn around its own origin with +z towards the street.
import {FX,arc,shade,mix} from './forge.mjs'
import {PANE,ALWAYS,LAMP0} from './surfaces.mjs'
import {districts as keys} from './palette.mjs'
import {random} from './layout.mjs'
import {lantern} from './facades.mjs'

const pi=Math.PI, tau=2*pi, IRON='#232a50', LEAF=['#1f6f5c','#2f8f62','#4fae6a','#1d5a5e']
const pick=(r,a)=>a[Math.floor(r()*a.length)]
const wood=r=>pick(r,['#8a5540','#a86a44','#6b3d3f','#b98050'])

// Street lamps. Height is close to two people so the light falls on faces.
export function lamp(f,l) {
  const key=keys[l.district], s=LAMP0+l.id, c=key.lamp
  f.save().move(l.x,0,l.y).turn(l.side)
  const d=l.district
  f.ink(IRON,.6)
  if(d==='rail') {
    f.lathe(0,0,0,[[9,0],[8,10],[4,14],[3,150],[3,150],[0,152]],8).rod([[0,140,0],[0,158,4],[0,160,22],[0,152,30]],2.4,6)
    f.ink('#c95b36',.6).lathe(0,134,30,[[17,0],[13,8],[4,14],[4,20],[0,20]],10)
    f.act(s,FX.lamp).ink(c,.4,3.4).ball(0,134,30,8,9).still()
  } else if(d==='ferry'||l.water) {
    f.lathe(0,0,0,[[9,0],[9,8],[5,12],[4,26],[4,26],[3.2,128],[3.2,128],[6,132],[6,136],[0,136]],8)
    f.ink(key.accent,.6).lathe(0,40,0,[[4.4,0],[4.4,16]],8).ink(IRON,.6)
    f.lathe(0,166,0,[[15,0],[9,8],[3,14],[0,22]],8); for(const a of [0,1,2,3]) f.rod([[Math.cos(a*pi/2)*9,136,Math.sin(a*pi/2)*9],[Math.cos(a*pi/2)*12,167,Math.sin(a*pi/2)*12]],1.2,4)
    f.act(s,FX.lamp).ink(c,.4,3.4).lathe(0,138,0,[[6,0],[9,14],[8,27],[0,28]],8).still()
  } else if(d==='rain'||d==='salt') { // paper globes on a bowed arm
    f.lathe(0,0,0,[[9,0],[7,8],[3.4,14],[3,120]],8).rod([[0,118,0],[0,148,3],[0,164,16],[0,160,32],[0,150,36]],2.2,6)
    f.act(s,FX.lamp).ink(d==='rain'?pick(random(l.id+9),['#ffb470','#ff8f9e','#ffd27a']):c,.35,2.9).ball(0,126,36,16,12,d==='rain'?.82:1.05).still()
    f.ink(key.accent,.5).lathe(0,141,36,[[6,0],[6,4],[0,4]],8).lathe(0,108,36,[[4,0],[6,3],[0,4]],8)
    f.weight=.5; f.act(0,FX.leaf,.3).rod([[0,108,36],[0,92,36]],1.6,4).still()
  } else { // Low Moon, Glass Hill, Ropewalk: a four-pane lamp, after the windows
    f.lathe(0,0,0,[[11,0],[11,5],[7,9],[6,20],[8,24],[3.6,30],[3,120],[5,124],[5,124],[3,130],[0,132]],8)
    f.rod([[-13,118,0],[13,118,0]],1.6,5)
    f.ink('#ffb43f',.8).ball(-13,118,0,2.7,10).ball(13,118,0,2.7,10).lathe(0,60,0,[[4.6,0],[5.4,3],[4.6,6]],8).ink(IRON,.6)
    f.box(0,131,0,15,4,15,1).lathe(0,166,0,[[16,0],[14,3],[5,12],[3,16],[0,17]],4,pi/4,tau+pi/4)
    for(const a of [0,1,2,3]) { const x=Math.cos(a*pi/2+pi/4),z=Math.sin(a*pi/2+pi/4); f.rod([[x*9,134,z*9],[x*14.5,167,z*14.5]],1.3,4) }
    f.ink('#ffb43f',.8).ball(0,185,0,3,10)
    f.act(s,FX.lamp).ink(c,.4,3.4).lathe(0,135,0,[[8,0],[13,31],[13,31],[0,31]],4,pi/4,tau+pi/4).still()
  }
  f.back()
}

// Lines across the street, hanging in a curve from one wall to the other.
export function span(f,s) {
  const key=keys[s.district], r=random(s.seed^0x31), dx=s.u-s.x, dz=s.v-s.y, L=Math.hypot(dx,dz), a=Math.atan2(dx,dz)
  f.save().move(s.x,s.z,s.y).turn(a-pi/2) // now x runs across the street
  const dip=L*.10+6, y=t=>-dip*4*t*(1-t), st=s.house
  f.ink('#1b2148',.3).rod(Array.from({length:13},(_,i)=>[i/12*L,y(i/12),0]),1.1,4)
  const top=t=>f.world(0,y(t),0)[1]
  const each=(gap,fn)=>{ const n=Math.floor((L-20)/gap); for(let i=0;i<n;i++) fn((i+.5)/n,i) }
  if(s.type==='bunting'||s.type==='signals') each(21,(t,i)=>{
    f.act(st,FX.unfurl,Math.abs(t-.0)*.9,top(t)).ink(key.cloth[i%key.cloth.length],.25)
    const x=t*L,k=y(t)
    const P=s.type==='bunting'?[[-9,0],[0,-24],[9,0]]:[[-9,0],[-9,-19],[9,-19],[9,0]], W=s.type==='bunting'?[0,1,0]:[0,1,1,0]
    f.flat(...P.map(([u,v],j)=>[x+u,k+v,.5,W[j]])).flat(...P.map(([u,v],j)=>[x+u,k+v,-.5,W[j]]).reverse())
  })
  if(s.type==='lanterns') each(46,(t,i)=>{
    const x=t*L,k=y(t)-5, c=[key.lamp,key.accent,key.lamp,'#ffd88a'][i%4]
    f.act(st,FX.lamp,.3).ink(c,.35,2.5).lathe(x,k-21,0,[[4,0],[9.5,6],[10.5,11],[9,16],[4,21]],9)
    f.still().ink('#2a2148',.5).post(x,k-1,0,4.6,3,8).post(x,k-23,0,4.4,3,8)
  })
  if(s.type==='vines') each(26,(t,i)=>{
    const x=t*L,k=y(t); f.act(0,FX.leaf,t); f.weight=.5
    f.ink(LEAF[i%4],.3).leaves(x,k-4,0,9,r,[LEAF[i%4],LEAF[(i+1)%4]],12,.8).leaves(x+8,k-11-(i%3)*6,(i%2)*6-3,6.5,r,[LEAF[(i+2)%4]],9,1.3)
    if(i%3===0) f.ink(key.accent,.3).ball(x+3,k-14,4,3.4,5)
    f.still()
  })
  if(s.type==='laundry') each(37,(t,i)=>{
    const x=t*L,k=y(t), c=pick(r,['#fff3d6','#f6c9c4','#bfe6da','#cfc7f5','#ffb43f','#f4523f']), kind=Math.floor(r()*3)
    f.act(0,FX.cloth,r()).ink(c,.2)
    const draw=P=>{ f.flat(...P.map(([u,v])=>[x+u,k+v,.7,Math.min(1,-v/46)])).flat(...P.map(([u,v])=>[x+u,k+v,-.7,Math.min(1,-v/46)]).reverse()) }
    if(kind===0) { draw([[-14,0],[-14,-42],[14,-42],[14,0]]) }
    else if(kind===1) { draw([[-9,0],[-9,-34],[9,-34],[9,0]]); draw([[-19,-3],[-17,-13],[-9,-12],[-9,0]]); draw([[9,0],[9,-12],[17,-13],[19,-3]]) }
    else { draw([[-10,0],[-12,-38],[-2,-38],[0,-8]]); draw([[0,-8],[2,-38],[12,-38],[10,0]]); draw([[-10,0],[0,-8],[10,0]]) }
    f.still().ink('#ffb43f',.4).box(x-8,k-3,0,2,6,3,.5).box(x+8,k-3,0,2,6,3,.5)
  })
  if(s.type==='cloths') { // dyed lengths hung to dry, with the street under them
    const n=Math.floor(L/58)
    for(let i=0;i<n;i++) {
      const c=key.cloth[(i+s.seed)%key.cloth.length], w=30, len=40+r()*34, x=(i+.5)/n*L
      for(const g of [1,-1]) {
        f.act(st,FX.unfurl,i/n*.6,top(x/L)).ink(g>0?c:shade(c,.55),.25)
        for(let k=0;k<4;k++) { const A=-len*k/4,B=-len*(k+1)/4, q=[f.v(x-w/2,y(x/L)+A,g*.6,0,0,g,k/4),f.v(x-w/2,y(x/L)+B,g*.6,0,0,g,(k+1)/4),f.v(x+w/2,y(x/L)+B,g*.6,0,0,g,(k+1)/4),f.v(x+w/2,y(x/L)+A,g*.6,0,0,g,k/4)]; g>0?f.quadI(...q):f.quadI(q[3],q[2],q[1],q[0]) }
      }
    }
    f.still()
  }
  if(s.type==='cables') { for(const o of [-7,7]) f.ink(IRON,.4).rod(Array.from({length:9},(_,i)=>[i/8*L,y(i/8)*.7-o,o]),1,4)
    each(64,(t)=>{ const x=t*L,k=y(t); f.ink('#c95b36',.6).lathe(x,k-14,0,[[12,0],[9,6],[3,11],[0,12]],9).act(st,FX.lamp,.4).ink(key.lamp,.4,3).ball(x,k-14,0,5.5,8).still() }) }
  if(s.type==='ropes') { for(const [o,c] of [[-9,'#d8b070'],[0,'#c98a3c'],[9,'#e8cf9a']]) f.ink(c,.15).rod(Array.from({length:11},(_,i)=>[i/10*L,y(i/10)*(1+o*.03)-4,o]),3.2,6)
    each(90,t=>lantern(f,t*L,y(t)-24,0,.8,st,key.lamp,.4)) }
  f.back()
}

// The edge of a street where no house stands.
export function rail(f,e) {
  const key=keys[e.district], r=random(e.seed), L=e.length, n=Math.max(1,Math.round(L/62)), s=L/n
  f.save().move(e.x,0,e.y).turn(e.side)
  if(e.kind==='rail') {
    f.ink(mix(key.ground[1],'#ffe2b0',.25),.3); for(let i=0;i<n;i++) f.box(-L/2+(i+.5)*s,-6,-4,s-1.4,11,14,2)
    for(let i=0;i<=n;i++) f.ink(IRON,.6).lathe(-L/2+i*s,4,-4,[[5.5,0],[5,6],[3,9],[3,34],[5.4,36],[6,40],[4.6,44],[1.6,46.5],[0,47]],10)
    for(const [h,q] of [[36,4],[22,7]]) for(let i=0;i<n;i++) f.ink(h>30?key.accent:'#39427a',.5).rod([0,.25,.5,.75,1].map(t=>[-L/2+(i+t)*s,h-q*4*t*(1-t),-4]),h>30?2.1:1.5,5)
  } else {
    const c=mix(pick(r,key.walls),key.ground[0],.45), H=34+r()*16
    for(let i=0;i<n;i++) f.ink(shade(c,.9+r()*.25),.25).box(-L/2+(i+.5)*s,0,-14,s-1,H,12,2)
    f.ink(key.trim[0],.4).box(0,H-2,-14,L,6,17,2)
    for(let i=0;i<=n;i++) if(i%2===0) { f.ink(c,.3).box(-L/2+i*s,0,-14,17,H+12,17,2.4).ink(key.trim[0],.45).lathe(-L/2+i*s,H+11,-14,[[4.6,0],[3.2,2],[5.4,6],[6,8.5],[5,12],[2.4,14.4],[0,15]],12) }
    // a soft hedge above keeps the yard behind from reading as a hole
    for(let x=-L/2+14;x<L/2-8;x+=25) { f.weight=.35; f.act(0,FX.leaf,r()).ink(LEAF[0],.3).leaves(x,H+4+r()*7,-30,14+r()*8,r,[pick(r,LEAF),pick(r,LEAF)],26,.95).still(); if(r()<.4) for(let j=0;j<3;j++) f.ink(pick(r,key.cloth),.3).ball(x-9+r()*18,H+13+r()*9,-21+r()*5,2.6,6) }
  }
  f.back()
}

// Retaining walls where the ground stops at water.
export function quays(f,waters,rect,inside) {
  const tone=id=>mix(keys[id].ground[0],'#101629',.35)
  return (id,w)=>{
    const [l,t,r,b]=w.rect
    for(const [axis,line,a,z,nx,nz] of [['x',t,l,r,0,1],['x',b,l,r,0,-1],['y',l,t,b,1,0],['y',r,t,b,-1,0]]) {
      const lo=axis==='x'?rect[0]:rect[1], hi=axis==='x'?rect[2]:rect[3], cross=axis==='x'?[rect[1],rect[3]]:[rect[0],rect[2]]
      if(line<cross[0]||line>=cross[1]) continue
      for(let s=Math.max(a,lo);s<Math.min(z,hi)-1;s+=100) {
        const e=Math.min(s+100,z,hi), m=(s+e)/2, x=axis==='x'?m:line, y=axis==='x'?line:m
        if(inside(x-nx*4,y-nz*4)) continue // water on both sides
        f.ink(tone(id),.3).box(x-nx*3,-40,y-nz*3,axis==='x'?e-s:9,40.5,axis==='x'?9:e-s,1.5)
        f.ink(mix(keys[id].trim[0],keys[id].ground[1],.6),.35).box(x-nx*2,-7,y-nz*2,axis==='x'?e-s-1.5:15,9,axis==='x'?15:e-s-1.5,2)
        f.fine().ink('#1a5a52',.3).box(x+nx*2.4,-40,y+nz*2.4,axis==='x'?e-s:1.2,15,axis==='x'?1.2:e-s,.5).fine(false)
      }
    }
  }
}

// A road over water. The paving is drawn by the ground; this is what holds it.
export function deck(f,d,id) {
  const key=keys[id], [l,t,r,b]=d.rect, along=d.along, L=along==='x'?r-l:b-t, W=along==='x'?b-t:r-l
  f.save().move((l+r)/2,0,(t+b)/2); if(along==='x') f.turn(pi/2) // z runs along the deck
  const n=Math.max(1,Math.round(L/170)), s=L/n, stone=mix(key.ground[1],'#ffe2b0',.18)
  for(const q of [-1,1]) f.ink(stone,.3).box(q*(W/2-3),-13,0,11,14,L,2)
  for(let i=0;i<n;i++) for(const q of [-1,1]) { // a round arch between every pair of piers
    const z=-L/2+s*(i+.5), R=Math.min(s/2-8,60)
    f.save().move(q*(W/2-2),0,z).turn(q*pi/2)
    f.ink(shade(stone,.62),.25).slab([[-s/2,-4],[-s/2,-44],[-R,-44],...arc(0,-44,R,pi,0,10,30),[s/2,-44],[s/2,-4]].reverse(),-6,6).back()
    f.ink(shade(stone,.8),.3).box(q*(W/2+3),-44,-L/2+s*i,14,50,20,3)
  }
  f.back()
}

// --- props, by name -------------------------------------------------------
const crate=(f,x,y,z,s,c)=>{ f.ink(c,.25).box(x,y,z,s,s*.86,s,1.6); f.fine().ink(shade(c,.6),.25).box(x,y+s*.16,z,s+1.4,s*.1,s+1.4,.6).box(x,y+s*.6,z,s+1.4,s*.1,s+1.4,.6).fine(false) }
const barrel=(f,x,y,z,s,c)=>{ f.ink(c,.35).lathe(x,y,z,[[10*s,0],[13*s,11*s],[13*s,19*s],[10*s,30*s],[10*s,30*s],[0,30*s]],11).ink('#ffb43f',.6).lathe(x,y+5*s,z,[[11.9*s,0],[12.6*s,3*s]],11).lathe(x,y+22*s,z,[[12.8*s,0],[12*s,3*s]],11) }
const bush=(f,x,y,z,s,r,c=LEAF)=>{ f.act(0,FX.leaf,r()); f.weight=.6; f.ink(c[0],.3).leaves(x,y,z,s*1.06,r,[pick(r,c),pick(r,c),c[1]],s>15?34:18,.9).still() }
const hull=(f,L,W,H,c,rim,y=-33)=>{ // an open boat, bow towards +x
  const n=10, ring=(k,h,in_)=>{ const o=[]; for(let i=0;i<=n;i++) { const t=i/n, x=-L/2+L*t, w=W/2*Math.pow(Math.sin(pi*Math.min(1,.16+t*.84)),.6)*(1-in_*.12)*k; o.push([x,h+Math.pow(Math.abs(t-.4)*1.6,2)*H*.36,w]) } return o }
  const A=ring(.62,y,0),B=ring(1,y+H,0)
  for(const s of [1,-1]) for(let i=0;i<n;i++) {
    const q=[A[i],A[i+1],B[i+1],B[i]].map(v=>[v[0],v[1],v[2]*s])
    f.ink(c,.5); s>0?f.flat(...q):f.flat(...q.slice().reverse())
    f.ink(shade(c,.4),.2); s>0?f.flat(...q.slice().reverse()):f.flat(...q)
  }
  f.ink(rim,.5).rod(B.map(v=>[v[0],v[1],v[2]]),1.9,5).rod(B.map(v=>[v[0],v[1],-v[2]]),1.9,5)
  f.ink(shade(c,.5),.2); for(let i=0;i<n;i++) { const a=B[i],b=B[i+1],k=y+H*.35; f.flat([a[0],k,a[2]*.8],[b[0],k,b[2]*.8],[b[0],k,-b[2]*.8],[a[0],k,-a[2]*.8]) }
}
export const props={
  tree(f,r,k) {
    f.ink('#4a2c3c',.2).rod([[0,0,0],[2,40,1],[-2,78,0]],6.5,7).rod([[0,52,0],[14,84,4]],3.4,5).rod([[0,60,0],[-13,86,-3]],3,5)
    f.ink(shade(k.ground[1],1.2),.3).lathe(0,0,0,[[24,0],[24,6],[20,8],[20,5],[0,5]],12)
    const c=k===keys.rope?['#b8752f','#d89a3c','#8a7a3a']:k===keys.rail?['#8a3a4a','#b5563c','#6a3a5a']:LEAF
    for(const [x,y,z,s] of [[0,112,0,30],[19,97,8,21],[-20,99,-4,22],[4,92,-17,20],[-5,95,18,20],[6,132,2,19]]) bush(f,x,y,z,s,r,c)
    f.act(ALWAYS,FX.lamp); for(let i=0;i<5;i++) { const a=i*1.3; f.ink(k.lamp,.3,2.2).ball(Math.cos(a)*30,82+i*9,Math.sin(a)*28,2.6,5) } f.still()
  },
  crates(f,r,k) { const c=wood(r); crate(f,-12,0,0,27,c); crate(f,16,0,3,23,wood(r)); if(r()<.7) { f.save().move(-8,23.5,0).turn(.4); crate(f,0,0,0,21,wood(r)); f.back() } f.ink(pick(r,k.cloth),.3).ball(16,21,3,6,6).ball(11,21,7,5.4,6).ball(20,21,-2,5.4,6) },
  kiosk(f,r,k) {
    f.ink(k.walls[1],.45).lathe(0,0,0,[[30,0],[30,8],[27,10],[27,88],[27,88]],8,pi/8,tau+pi/8).ink('#ffe2b0',.45).lathe(0,86,0,[[28,0],[34,5],[34,10],[28,12]],8,pi/8,tau+pi/8)
    f.ink(k.accent,.55).lathe(0,97,0,[[34,0],[28,14],[10,24],[6,40],[0,44]],8,pi/8,tau+pi/8).ink('#ffc25e',.9).ball(0,144,0,5,8)
    f.act(ALWAYS,FX.lamp).ink('#ffb44d',.3,1.5).box(0,40,24.5,30,34,3,1).still().ink('#8a5540',.3).box(0,34,30,42,5,16,1.4)
    for(let i=0;i<5;i++) f.ink(pick(r,k.cloth),.4).box(-15+i*7.5,39,32,5.4,8,4,.8)
  },
  planter(f,r,k) { f.ink(pick(r,k.walls),.4).box(0,0,0,46,20,22,3).ink(k.trim[0],.4).box(0,18,0,50,5,26,2); for(let i=0;i<4;i++) bush(f,-17+i*11.5,29,0,10,r); f.weight=.6; for(let i=0;i<5;i++) f.act(0,FX.leaf,r()).ink(pick(r,k.cloth),.3).ball(-18+i*9,38+r()*6,5+r()*4,3.6,6); f.still() },
  fern(f,r,k) { f.ink('#2a7a6a',.4).lathe(0,0,0,[[10,0],[15,18],[16,21],[13,21],[0,19]],10); f.act(0,FX.leaf,r()); for(let i=0;i<9;i++) { const a=i*.7,c=Math.cos(a),s=Math.sin(a),l=24+r()*12; f.ink(LEAF[i%4],.25).rod([[0,18,0],[c*l*.5,40+r()*8,s*l*.5],[c*l,30,s*l]],2.2,4,t=>t) } f.still() },
  cloche(f,r,k) { f.ink('#8bcfae',.4).lathe(0,0,0,[[28,0],[28,16],[26,18],[0,18]],12); bush(f,0,30,0,13,r); f.ink('#f2ffe4',.8); for(let i=0;i<6;i++) { const a=i*pi/3; f.rod(Array.from({length:7},(_,j)=>{ const t=j/6*pi/2; return [Math.cos(a)*27*Math.cos(t),18+Math.sin(t)*44,Math.sin(a)*27*Math.cos(t)] }),1.2,4) } f.ball(0,64,0,4,7); f.act(ALWAYS,FX.lamp).ink('#d8ffb0',.3,2.4).ball(0,44,0,4,7).still() },
  signal(f,r,k) { f.ink('#ffe9c4',.4).post(0,0,0,4,150,7,3).ink(IRON,.5).box(0,0,0,20,8,20,2); for(const [y,a,c] of [[128,-.5,'#f4523f'],[96,0,'#ffb43f']]) { f.save().move(3,y,5).roll(a); f.ink(c,.5).box(24,-5,0,46,11,3,1).ink('#fff3d6',.4).box(36,-5,.4,7,11.4,3,.6).back().act(ALWAYS,FX.lamp).ink(c,.4,3).ball(-5,y,4,5,8).still() } f.ink(IRON,.5); for(let y=10;y<140;y+=12) f.fine().box(0,y,-5,11,1.6,1.6,.4); f.fine(false) },
  tank(f,r,k) { f.ink('#7a2f48',.5).save().move(0,30,0).roll(-pi/2).lathe(0,-40,0,[[0,0],[16,0],[21,6],[21,74],[16,80],[0,80]],14).back().ink('#ffb43f',.5).box(-20,0,0,6,14,36,1).box(20,0,0,6,14,36,1).ink(IRON,.6).post(0,50,0,5,12,8) },
  wagon(f,r,k) { f.ink('#a83a34',.4).box(0,16,0,78,36,38,2).ink('#ffd08a',.4).box(0,50,0,82,4,42,1.4); f.ink(IRON,.6); for(const x of [-24,24]) for(const z of [-17,17]) f.save().move(x,11,z).tilt(pi/2).lathe(0,-2,0,[[0,0],[11,0],[11,4],[0,4]],12).back(); f.ink('#1b1a30',.2); for(let i=0;i<7;i++) f.ball(-28+i*9.5,53,(i%3-1)*9,9,6,.8) },
  anchor(f,r,k) { f.save().move(0,0,0).roll(.25).ink('#39427a',.6).rod([[0,10,0],[0,72,0]],4,7).rod(arc(0,40,30,-pi*.95,-.05*pi,10).map(([x,y])=>[x,y,0]),4.4,7).rod([[-18,60,0],[18,60,0]],3,6).rod(arc(0,80,8,0,tau,10).map(([x,y])=>[x,y,0]),2.4,5).back() },
  buoyrack(f,r,k) { f.ink(wood(r),.3).rod([[-34,0,0],[-34,70,0]],3,6).rod([[34,0,0],[34,70,0]],3,6).rod([[-38,66,0],[38,66,0]],3,6); for(let i=0;i<5;i++) { const c=['#f07a4a','#fff3d6','#2a9aa0'][i%3]; f.act(0,FX.sign,i*.2,f.world(0,64,0)[1],0).ink('#ffe9b1',.2).rod([[-26+i*13,64,0],[-26+i*13,50,0]],.9,4).ink(c,.5).ball(-26+i*13,42,0,8,9,1.15).ink('#fff3d6',.5).lathe(-26+i*13,40,0,[[8.3,0],[8.3,4]],9).still() } },
  saltcone(f,r,k) { const s=.8+r()*.6; f.ink('#ffe6e6',.5).lathe(0,-8,0,[[34*s,0],[24*s,16*s],[11*s,44*s],[3*s,60*s],[0,62*s]],14).ink('#f0b8c4',.4).lathe(0,-8,0,[[37*s,0],[33.6*s,3*s]],14); if(r()<.4) f.ink(wood(r),.3).rod([[30*s,-6,14],[12*s,54*s,6]],1.8,5) },
  barrow(f,r,k) { f.ink(k.walls[4],.4).save().move(0,12,0).tilt(.05).box(0,6,0,30,14,42,3).back().ink('#ffe6e6',.4).ball(0,26,0,15,9,.7).ink(IRON,.5).save().move(0,9,26).roll(pi/2).lathe(0,-2,0,[[0,0],[9,0],[9,4],[0,4]],10).back().rod([[-11,18,-18],[-13,24,-42]],1.8,5).rod([[11,18,-18],[13,24,-42]],1.8,5) },
  sluice(f,r,k) { f.ink('#7a3f7a',.4).box(-22,-30,0,7,74,9,1.6).box(22,-30,0,7,74,9,1.6).box(0,42,0,58,7,11,2).ink('#3fa7a2',.5).box(0,-20,0,36,40,4,1.4).ink('#ffc25e',.8).save().move(0,52,0).tilt(pi/2).lathe(0,-2,0,[[7,0],[10,2],[7,4]],10).back() },
  windpump(f,r,k) { f.ink('#fff6ea',.4); for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]) f.rod([[a*22,-20,b*22],[a*5,118,b*5]],2.2,5); for(const y of [20,62]) { const q=20-y*.13; f.rod([[-q,y,-q],[q,y,-q],[q,y,q],[-q,y,q],[-q,y,-q]],1.4,4) } f.save().move(0,122,8); for(let i=0;i<8;i++) { f.save().roll(i*pi/4+.2).ink(i%2?k.accent:'#fff3d6',.4).slab([[-2,6],[3,6],[10,38],[-6,38]],0,1.4).back() } f.ink('#ffc25e',.8).ball(0,0,2,5,8).back() },
  reeds(f,r,k) { for(let i=0;i<16;i++) { const x=(r()-.5)*54,z=(r()-.5)*40,h=32+r()*36; f.act(0,FX.leaf,r()).ink(pick(r,['#5f7a4a','#8a8f4a','#2f8f62']),.2).rod([[x,-30,z],[x+3,h*.5-10,z],[x+7,h,z]],1.5,4,t=>t); if(i%3===0) f.ink('#8a4f3a',.3).rod([[x+7,h,z],[x+8,h+12,z]],2.8,5,()=>1) } f.still() },
  vat(f,r,k) { const c=pick(r,k.cloth); f.ink('#6b3d3f',.35).lathe(0,0,0,[[24,0],[27,8],[26,30],[26,30],[23,30],[23,24]],14).ink('#ffb43f',.6).lathe(0,16,0,[[27.4,0],[27.2,4]],14).ink(c,.95,.12).lathe(0,24,0,[[23.4,0],[0,0.1]],14).ink(wood(r),.3).rod([[-6,20,2],[14,66,-6]],2.2,5) },
  spool(f,r,k) { const s=.8+r()*.5; f.save().move(0,25*s,0).roll(r()<.6?pi/2:0); const c=pick(r,['#e8cf9a','#c98a3c','#b5563c']); f.ink(wood(r),.3).lathe(0,-18*s,0,[[0,0],[25*s,0],[25*s,0],[25*s,5*s],[25*s,5*s],[0,5*s]],16).lathe(0,13*s,0,[[0,0],[25*s,0],[25*s,0],[25*s,5*s],[25*s,5*s],[0,5*s]],16).ink(c,.15); for(let i=0;i<6;i++) f.lathe(0,(-13+i*4.4)*s,0,[[17*s,0],[19.4*s,2.2*s],[17*s,4.4*s]],14); f.back() },
  cart(f,r,k) { f.ink(wood(r),.3).box(0,20,0,70,6,36,1.6).box(0,26,-16,70,16,4,1).box(0,26,16,70,16,4,1).ink('#c24b36',.45); for(const z of [-22,22]) f.save().move(8,20,z).tilt(pi/2).lathe(0,-2,0,[[14,0],[20,0],[20,4],[14,4],[14,0]],14).back().rod([[-12,20,z],[28,20,z]],1.6,4).rod([[8,0,z],[8,40,z]],1.6,4); f.ink('#d8b070',.15); for(let i=0;i<3;i++) f.save().move(-22+i*20,33,0).lathe(0,0,0,[[6,0],[14,1],[15,6],[13,11],[6,11]],12).back(); f.ink(wood(r),.3).rod([[-34,22,-12],[-72,8,-12]],2,5).rod([[-34,22,12],[-72,8,12]],2,5) },
  rowboat(f,r,k) { f.act(0,FX.float,r()); hull(f,92,36,21,pick(r,k.walls),k.trim[0]); f.ink('#a86a44',.3).box(-16,-22,0,9,3,28,1).box(14,-22,0,9,3,30,1).rod([[-20,-12,-24],[34,-18,-30]],1.8,5).still() },
  barge(f,r,k) { const p=r(); f.act(0,FX.float,p); hull(f,190,60,32,pick(r,k.roof),k.accent); f.ink(pick(r,k.walls),.45).box(-40,-14,0,64,34,36,3).ink(k.trim[0],.45).box(-40,19,0,72,5,44,2).ink(IRON,.6).post(-62,22,0,4.5,26,8); f.ink('#ffb44d',.4,1.5); for(const x of [-58,-40,-22]) f.box(x,-4,18.4,11,13,1.4,1).box(x,-4,-18.4,11,13,1.4,1); for(let i=0;i<4;i++) f.ink(pick(r,k.cloth),.3).box(18+i*17,-14,(i%2)*10-5,15,14+r()*10,20,2); f.still() },
  mooring(f,r,k) { f.ink('#5a3442',.25).post(0,-44,0,7,74,8,6).post(14,-44,6,6,58,8,5).ink(k.trim[0],.4).post(0,30,0,7.4,5,8,5).ink('#d8b070',.2).lathe(0,10,0,[[7.6,0],[9,3],[7.6,6],[9,9],[7.6,12]],9) },
  buoy(f,r,k) { f.act(0,FX.float,r()).ink('#f4523f',.6).lathe(0,-36,0,[[0,0],[18,4],[20,12],[12,20],[6,44],[6,44],[0,46]],12).ink('#fff3d6',.6).lathe(0,-12,0,[[11.6,0],[9.5,8]],12); f.act(ALWAYS,FX.lamp).ink('#ffd27a',.4,3.4).ball(0,15,0,5,8).still() },
  crane(f,r,k) { f.ink(k.accent,.5); for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]) f.rod([[a*18,-40,b*18],[a*10,150,b*10]],3.4,5); for(let y=0;y<140;y+=28) { const q=15.5-y*.042; f.rod([[-q,y,q],[q,y+26,q*.95]],1.6,4).rod([[q,y,-q],[-q,y+26,-q*.95]],1.6,4) } f.ink(k.walls[1],.45).box(0,150,0,38,30,34,3).ink(k.accent,.5).rod([[0,170,10],[0,268,140]],4,6).rod([[0,178,-20],[0,268,140]],1.6,4).ink(IRON,.4).rod([[0,266,138],[0,120,138]],1.2,4); f.ink('#ffb43f',.4).box(0,96,138,26,24,26,2); f.act(ALWAYS,FX.lamp).ink('#ff6a50',.4,3.6).ball(0,276,142,4,7).still() },
  // the small things beside doors
  pots(f,r,k) { for(const [x,s] of [[-9,1],[8,.8]]) { f.ink(pick(r,['#c46a48',k.walls[1],'#e9e2d6']),.45).lathe(x,0,0,[[6*s,0],[9*s,12*s],[10*s,14*s],[8*s,14*s],[0,12*s]],9); bush(f,x,21*s,0,8*s,r); f.ink(pick(r,k.cloth),.3).ball(x+3,27*s,4,2.8,5).ball(x-4,25*s,4,2.6,5) } },
  bench(f,r,k) { f.ink(IRON,.6).box(-20,0,0,3,17,15,.8).box(20,0,0,3,17,15,.8).ink(k.accent,.4); for(let i=0;i<3;i++) f.box(0,16,-5+i*5,50,2.6,4,.8); for(let i=0;i<2;i++) f.box(0,23+i*7,-9,50,4.6,2.4,.8) },
  barrel(f,r,k) { barrel(f,0,0,0,.95,wood(r)); if(r()<.5) barrel(f,-23,0,-3,.8,wood(r)) },
  bicycle(f,r,k) { const c=k.accent; for(const x of [-17,17]) f.ink(IRON,.6).rod(Array.from({length:15},(_,i)=>[x+Math.cos(i/14*tau)*12,13+Math.sin(i/14*tau)*12,0]),1.4,4); f.ink(c,.7).rod([[-17,13,0],[-5,13,0],[9,30,0],[-9,30,0],[-17,13,0]],1.6,5).rod([[-5,13,0],[-11,35,0]],1.6,5).rod([[17,13,0],[11,38,0],[6,40,5]],1.6,5).ink('#5a3442',.4).box(-12,35,0,11,3.4,6,1.4).ink('#c98a3c',.2).box(17,29,0,10,9,14,2) },
  postbox(f,r,k) { f.ink('#f4523f',.75).lathe(0,0,0,[[11,0],[11,4],[9.4,6],[9.4,48],[9.4,48],[12,50],[11,56],[5,62],[0,63]],14).ink('#1b2148',.4).box(0,40,9,10,2.4,2,.6).ink('#ffe9b1',.5).box(0,26,9,8,8,1.6,.6) },
  trolley(f,r,k) { f.ink('#ffb43f',.5).box(0,9,0,34,3,24,1).rod([[-17,10,-10],[-19,48,-10],[-19,48,10],[-17,10,10]],1.8,5).ink(IRON,.5).ball(-11,5,9,4.6,7).ball(11,5,9,4.6,7); const c=['#8a4f3a','#465182','#c95b36']; f.ink(c[0],.35).box(1,12,0,26,14,18,2.4).ink(c[1],.35).box(2,26,0,20,11,15,2.4).ink(c[2],.35).box(0,37,0,14,8,12,2) },
  crate(f,r,k) { crate(f,0,0,0,24,wood(r)) },
  lobster(f,r,k) { for(const [x,y] of [[-14,0],[14,0],[0,17]]) { f.ink('#a86a44',.3).box(x,y,0,26,2.6,18,.8); for(const s of [-10,0,10]) f.rod(arc(0,0,8.4,0,pi,6,15).map(([z,q])=>[x+s,y+2+q,z]),1.1,4) } f.ink('#f4523f',.5).ball(0,38,0,6,8) },
  sacks(f,r,k) { for(const [x,y,s] of [[-10,0,1],[11,0,.9],[0,17,.8]]) f.ink(pick(r,['#e8cf9a','#fff3d6','#d8b0a0']),.15).lathe(x,y,0,[[10*s,0],[13*s,6*s],[12*s,16*s],[5*s,22*s],[6*s,26*s],[0,25*s]],9) },
  umbrellas(f,r,k) { f.ink('#4a2f7c',.4).lathe(0,0,0,[[9,0],[11,24],[9,24],[0,20]],10); for(let i=0;i<4;i++) { const a=i*1.7,x=Math.cos(a)*4,z=Math.sin(a)*4; f.ink(pick(r,k.cloth),.4).lathe(x,16,z,[[1,0],[3.6,10],[1.2,32],[0,33]],6).ink('#ffb43f',.6).rod([[x,48,z],[x,56,z],[x+4,58,z]],1,4) } },
  baskets(f,r,k) { for(const [x,z] of [[-13,0],[12,3]]) { f.ink('#c98a3c',.2).lathe(x,0,z,[[8,0],[13,13],[14,15],[11,15],[0,12]],10); for(let i=0;i<5;i++) f.ink(pick(r,k.cloth),.4).ball(x+Math.cos(i*1.3)*6,15,z+Math.sin(i*1.3)*6,4.6,6) } },
  coil(f,r,k) { f.ink(pick(r,['#e8cf9a','#c98a3c']),.15); for(let i=0;i<4;i++) f.lathe(0,i*5,0,[[11,0],[16,0.4],[18,2.6],[16,5],[11,5]],14) }
}
export function dress(f,d) {
  const fn=props[d.type]; if(!fn) return
  f.save().move(d.x,0,d.y).turn(d.side).scale(d.s); fn(f,random(d.seed),keys[d.district]); f.back(); f.still()
}
