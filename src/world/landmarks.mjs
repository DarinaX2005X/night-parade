// The seven stages. Each stands on its own plot, upstage of the apron, and
// carries the name of its district across the rooftops.
import {FX,arc,crescent,shade,mix} from './forge.mjs'
import {PANE,VENUE0,ALWAYS} from './surfaces.mjs'
import {districts as keys} from './palette.mjs'
import {districts} from '../districts.mjs'
import {landmarkPlots,random} from './layout.mjs'
import {windowUnit,awning,lantern,shutters} from './facades.mjs'

const pi=Math.PI,tau=2*pi,IRON='#232a50',GOLD='#ffb43f',BUTTER='#ffe9b1'

// A raised floor with curved steps and a row of footlights.
export function stageFloor(f,w,d,c,trim,state,h=20) {
  f.ink(shade(c,.5),.3).box(0,0,-d/2,w,h-3,d,2).ink(c,.55).box(0,h-5,-d/2+2,w+10,6,d+12,2)
  f.fine(); for(let i=1;i<9;i++) f.ink(shade(c,.72),.4).box(-w/2+i*w/9,h+.4,-d/2+4,1.6,1,d,.3); f.fine(false)
  for(const [r,y] of [[w*.22,0],[w*.19,7],[w*.16,14]]) f.ink(trim,.35).slab([[-r,0],[r,0],[r,7],[-r,7]].map(([x,q])=>[x,q+y]),-2,26-y*.9)
  const n=Math.round(w/44)
  for(let i=0;i<=n;i++) { const x=-w/2+i*w/n; if(Math.abs(x)<w*.22) continue
    f.ink(GOLD,.7).lathe(x,h-1,5,[[7,0],[8,5],[5,10],[0,11]],8,-pi/2,pi/2); f.act(state,FX.lamp,i/n).ink('#ffd98a',.3,3.4).ball(x,h+4,1,4.4,6).still() }
}

const build={
  // Moon Shell: fourteen folded petals, a brass lip and a crescent hung inside.
  moon(f,p,s,key) {
    f.move(0,0,-6)
    stageFloor(f,690,190,'#8c3f3a',key.trim[0],s)
    const N=13,R=318,D=176,B=26, at=(a,t,k)=>{ const c=Math.pow(Math.cos(t*pi/2),.72)*(1+k); return [Math.cos(a)*R*c,B+Math.sin(a)*R*c*1.12,-14-D*Math.sin(t*pi/2)] }
    const bulge=q=>Math.sin(q*pi)
    for(let i=0;i<N;i++) {
      const a0=pi*i/N,a1=pi*(i+1)/N,c=[ '#f4523f','#ffd08a','#1f9b94' ][i%3===0?0:i%3===1?1:2]
      const M=4,T=6
      for(let t=0;t<T;t++) for(let m=0;m<M;m++) {
        const q=(u,v)=>{ const a=a0+(a1-a0)*u, g=bulge(u); return at(a,v,g*.055*(1-v)) }
        const A=q(m/M,t/T*.96),b=q((m+1)/M,t/T*.96),C=q((m+1)/M,(t+1)/T*.96),E=q(m/M,(t+1)/T*.96)
        f.act(s,FX.lamp,t/T*.3).ink(mix(c,'#4a1848',t/T*.66),.5,.95*(1-t/T*.6)).flat(A,b,C,E).still()
        const o=(v)=>[v[0]*1.04,B+(v[1]-B)*1.04,v[2]-9]
        f.ink(mix(key.roof[2],'#16777b',.5),.4).flat(o(A),o(E),o(C),o(b))
      }
      // the scalloped lip
      const lip=Array.from({length:7},(_,k)=>{ const u=k/6,a=a0+(a1-a0)*u; const v=at(a,0,bulge(u)*.075+.012); return [v[0],v[1],v[2]+1] })
      f.ink(GOLD,.85).rod(lip,7.5,7)
      f.ink('#ffe2b0',.5).rod([at(a0,.02,0),at(a0,.3,0),at(a0,.6,0),at(a0,.94,0)],3.4,5)
      const v=at((a0+a1)/2,0,.098); f.act(s,FX.lamp,i/N*.9).ink('#ffd98a',.3,3.6).ball(v[0],v[1],v[2]+7,8,8).still()
      for(const u of [0,1]) { const z=at(a0+(a1-a0)*u,0,.03); f.act(s,FX.lamp,i/N*.9).ink('#ff9a6a',.3,3.2).ball(z[0],z[1],z[2]+10,5,7).still() }
    }
    // crescent
    f.ink('#2a2148',.3).rod([[-52,330,-70],[-26,262,-70]],1.2,4).rod([[52,330,-70],[26,262,-70]],1.2,4)
    f.act(s,FX.lamp,.4).ink('#ffcf70',.6,1.9)
    f.slab(crescent(0,200,88,34,222,74),-76,13,true).still()
    f.act(s,FX.lamp,.5).ink('#fff0c8',.5,2.4); for(const [x,y,r] of [[44,226,13],[74,196,7],[22,192,6]]) f.slab(Array.from({length:8},(_,i)=>{ const a=i*pi/4+pi/2,k=i%2?r*.28:r*1.5; return [x+Math.cos(a)*k*.7,y+Math.sin(a)*k] }),-70,3); f.still()
    // towers at the wings, with banners that fall when the hill wakes
    for(const q of [-1,1]) {
      f.save().move(q*356,0,-60)
      f.ink(key.walls[1],.4).box(0,0,0,58,250,62,4).ink(key.trim[0],.45).box(0,116,0,66,9,70,2).box(0,246,0,70,11,74,3)
      f.ink(key.roof[1],.6).lathe(0,256,0,[[40,0],[35,18],[22,40],[6,66],[0,92]],8,pi/8,tau+pi/8).ink(GOLD,.9).ball(0,352,0,6,8)
      for(const y of [30,140]) windowUnit(f,p,0,y,30,66,{state:s,phase:.4,seed:.3+y*.001,trim:key.trim[0],z:31,kind:PANE.arch})
      f.back()
    }
  },

  // Skylight: a glasshouse opened like an eyelid over the stage, with palms
  // inside and a lamp for every second rib.
  glass(f,p,s,key) {
    stageFloor(f,640,170,'#1f5a52',key.trim[0],s)
    f.move(0,0,-60)
    const R=300,N=12,T=7, at=(u,v,k=1)=>{ const a=pi*u, b=v*pi*.5; return [Math.cos(a)*R*k*Math.cos(b*.94),20+Math.sin(a)*Math.cos(b*.6)*R*1.12*k,-Math.sin(b)*R*.78*k] }
    for(let i=0;i<=N;i++) { f.ink('#f2ffe4',.6).rod(Array.from({length:T+1},(_,t)=>at(i/N,t/T)),i%3?3:5,6)
      if(i%2===0&&i>0&&i<N) { const v=at(i/N,0,1.05); f.act(s,FX.lamp,i/N*.8).ink('#d8ffb0',.3,3.2).ball(v[0],v[1],v[2],7,12).still() } }
    for(const t of [0,2,4,6]) f.ink('#f2ffe4',.6).rod(Array.from({length:N*2+1},(_,i)=>at(i/N/2,t/T)),t?2.4:8,7)
    const r=random(51)
    for(let i=0;i<N;i++) for(let t=0;t<T;t++) { // glazing, seen from the stalls
      const A=at(i/N,t/T,.99),B=at((i+1)/N,t/T,.99),C=at((i+1)/N,(t+1)/T,.99),D=at(i/N,(t+1)/T,.99)
      const c=mix(['#2f8f7d','#8bcfae','#1d6a6e','#e8b65a'][(i*3+t*5)%7%4],'#0d3a40',t/T*.6)
      f.act(s,FX.lamp,(t+i%3)/T*.6).ink(c,.75,(r()<.25?1.5:.75)*(1-t/T*.4)).flat(A,B,C,D).still(); f.ink('#1d5a5e',.6).flat(D,C,B,A) }
    for(const [x,z,h] of [[-190,-70,170],[180,-90,200],[-95,-150,230],[90,-150,190]]) palm(f,x,z,h)
    for(const q of [-1,1]) { // stair towers with a spiral of glass
      f.save().move(q*352,0,-20); f.ink(key.walls[1],.45).post(0,0,0,40,290,14).ink(key.trim[0],.5).lathe(0,286,0,[[40,0],[49,6],[49,14],[41,18]],14).ink(key.roof[1],.8).lathe(0,302,0,[[44,0],[41,24],[26,50],[6,66],[0,90]],14).ink(GOLD,.9).ball(0,396,0,6,9)
      for(let i=0;i<9;i++) { f.save().turn(-1.2+i*.34).move(0,0,40); p.add(f,0,34+i*27,1,20,30,{state:s,seed:r(),kind:PANE.leaf,phase:i*.08}); f.back() }
      f.back() }
  },

  // Bay Nine: the night mail has come through the fan window and stopped at the
  // buffers with its lamp on the crowd.
  rail(f,p,s,key) {
    stageFloor(f,650,180,'#5a3140',key.trim[0],s)
    f.move(0,0,-90)
    f.ink(key.walls[0],.35).slab([[-372,0],[372,0],[372,236],[300,300],[-300,300],[-372,236]],-60,60)
    for(let i=0;i<7;i++) { const x=-324+i*108; f.ink(shade(key.walls[0],1.25),.35).box(x,0,4,18,236,16,3).ink(key.trim[0],.45).box(x,228,6,28,12,24,2) }
    const R=196, B=70, r=random(9) // the fan window
    f.ink('#1b1430',.2).slab(arc(0,B,R+10,0,pi,30),.6,2)
    for(let i=0;i<12;i++) for(let k=0;k<3;k++) { const a0=pi*i/12+.02,a1=pi*(i+1)/12-.02,r0=44+k*50,r1=r0+45, q=(a,d)=>[Math.cos(a)*d,B+Math.sin(a)*d,4]
      f.act(s,FX.lamp,i/12*.6+k*.1).ink(['#ffb050','#ff7b3a','#ffd08a','#e8513a'][(i+k*2)%4],.5,1.05).flat(q(a0,r0),q(a0,r1),q(a1,r1),q(a1,r0)).still() }
    f.ink(key.trim[0],.5).rod(arc(0,B,R+12,0,pi,30).map(v=>[v[0],v[1],8]),9,7)
    // clock tower
    f.ink(key.walls[1],.4).box(0,296,-30,130,150,70,4).ink(key.trim[0],.5).box(0,440,-30,150,12,90,3).ink(key.roof[1],.6).lathe(0,452,-30,[[88,0],[62,34],[26,66],[8,110],[0,120]],4,pi/4,tau+pi/4)
    f.save().move(0,372,6).tilt(pi/2).ink(GOLD,.8).lathe(0,0,0,[[58,0],[62,4],[58,9],[50,9]],28).act(s,FX.lamp,.2).ink('#fff0cc',.4,1.9).lathe(0,1,0,[[51,0],[51,2],[0,2]],28).still().back()
    f.ink('#1b1430',.4); for(let i=0;i<12;i++) { const a=i*pi/6; f.save().move(Math.sin(a)*41,372+Math.cos(a)*41,9).roll(-a).box(0,-4,0,i%3?3:5,9,2,.5).back() }
    f.save().move(0,372,11).roll(.5).box(0,0,0,5,36,2,1).back().save().move(0,372,12).roll(-1.1).box(0,0,0,6,25,2,1).back()
    // the engine
    f.save().move(0,20,86)
    f.save().tilt(pi/2).ink('#26407c',.75).lathe(0,-150,-62,[[0,0],[50,0],[50,150],[50,150],[44,158],[44,158],[0,162]],22).ink(GOLD,.85).lathe(0,-40,-62,[[50.6,0],[52.4,4],[50.6,8]],22).lathe(0,-4,-62,[[50.6,0],[52.4,4],[50.6,8]],22).back()
    f.save().move(0,62,10).tilt(pi/2).ink('#3a5aa8',.7).lathe(0,0,0,[[40,0],[38,6],[12,10],[0,10]],20).back()
    f.act(s,FX.lamp,.1).ink('#fff0c8',.3,4).ball(0,118,6,14,12).still().ink(GOLD,.85).lathe(0,100,4,[[14,0],[18,8],[18,8],[0,8]],12)
    f.ink('#1b2148',.6).lathe(0,108,-50,[[13,0],[11,40],[11,40],[19,52],[19,58],[0,58]],14).ink(GOLD,.8).ball(0,112,-96,14,12)
    f.ink('#e8513a',.6).box(0,6,8,132,20,14,4); for(const x of [-46,46]) f.save().move(x,16,16).tilt(pi/2).ink('#c9ccd8',.7).lathe(0,0,0,[[5,0],[5,12],[13,14],[13,18],[0,18]],12).back()
    for(const x of [-58,58]) f.save().move(x,6,-40).roll(-Math.sign(x)*pi/2).ink('#e8513a',.6).lathe(0,-4,0,[[0,0],[27,0],[27,8],[0,8]],18).back()
    f.back()
    for(const q of [-1,1]) for(let i=0;i<3;i++) windowUnit(f,p,q*(270),30+i*68,38,50,{state:s,phase:.3+i*.1,seed:r(),trim:key.trim[0],z:1,hood:1})
  },

  // Chain Pier: a striped light on the harbour wall, and a paddle steamer tied
  // up behind the stage with every cabin lit.
  ferry(f,p,s,key) {
    stageFloor(f,660,170,'#3a6ab0','#fff3d6',s)
    f.move(0,0,-60)
    f.save().move(-250,0,-110) // the light
    f.ink('#c9ccd8',.35).lathe(0,-40,0,[[92,0],[84,54],[84,54],[76,60],[0,60]],18)
    for(let i=0;i<6;i++) { const a=60-i*5.2,b=a-5.2; f.ink(i%2?'#f5efe2':'#e8513a',.65).lathe(0,18+i*62,0,[[a,0],[b,62]],20) }
    for(const [i,t] of [[0,.2],[1,-.3],[2,.35],[3,-.1],[4,.2]]) { f.save().turn(t).move(0,0,57-i*5.2); p.add(f,0,46+i*62,1.4,15,26,{state:s,seed:.2*i,kind:PANE.arch,phase:.2+i*.1}); f.back() }
    f.ink('#24407e',.6).lathe(0,390,0,[[30,0],[46,8],[46,14],[0,14]],18).rod(arc(0,0,44,0,tau,18).map(v=>[v[0],424,v[1]]),2,5)
    for(let i=0;i<9;i++) f.rod([[Math.cos(i*.7)*44,404,Math.sin(i*.7)*44],[Math.cos(i*.7)*44,424,Math.sin(i*.7)*44]],1.3,4)
    f.act(s,FX.lamp,.1).ink('#fff0c8',.3,3.8).post(0,406,0,19,42,12).still().ink('#24407e',.6); for(let i=0;i<8;i++) f.rod([[Math.cos(i*pi/4)*25,404,Math.sin(i*pi/4)*25],[Math.cos(i*pi/4)*25,450,Math.sin(i*pi/4)*25]],2,4)
    f.ink('#e8513a',.65).lathe(0,448,0,[[33,0],[28,12],[14,28],[0,36]],16).ink(GOLD,.9).ball(0,490,0,7,10); f.back()
    f.save().move(95,0,-130) // the steamer
    const L=480, hullP=[[-L/2,30],[L/2-40,30],[L/2+26,96],[L/2+20,104],[-L/2-10,104],[-L/2-16,70]]
    f.ink('#f5efe2',.55).slab(hullP.map(([x,y])=>[x,y-52]),-36,72).ink('#e8513a',.6).slab([[-L/2-4,-24],[L/2-36,-24],[L/2-20,-6],[-L/2-8,-6]],-37,74)
    f.ink('#24407e',.5).box(-10,50,0,420,8,82,2).ink('#f5efe2',.5).box(-20,58,0,370,52,60,3).ink(key.walls[2],.5).box(-20,108,0,390,7,74,2).ink('#f5efe2',.5).box(-50,114,0,240,44,50,3).ink(key.walls[2],.5).box(-50,156,0,256,7,62,2)
    for(let i=0;i<10;i++) p.add(f,-182+i*36,68,31,22,30,{state:s,seed:i*.37,phase:i*.07,kind:PANE.arch}); for(let i=0;i<6;i++) p.add(f,-146+i*38,124,26,24,24,{state:s,seed:i*.53,phase:.3+i*.07})
    for(const x of [-110,-10]) f.ink('#e8513a',.6).post(x,160,0,19,70,16,21).ink('#1b2148',.5).lathe(x,212,0,[[21,0],[21.6,20],[21.6,20],[0,20]],16)
    f.save().move(120,36,40).tilt(pi/2).ink('#24407e',.6).lathe(0,0,0,[[78,0],[78,20],[78,20],[0,20]],26).ink(GOLD,.7).lathe(0,18,0,[[62,0],[66,3],[62,6]],26).back()
    for(let i=0;i<8;i++) { f.ink('#ffe2b0',.5).save().move(120,36,62).roll(i*pi/4).box(0,0,0,7,60,3,1).back() }
    for(let i=0;i<13;i++) { const x=-230+i*40,y=236-Math.abs(i-6)*13; f.act(s,FX.lamp,i/13).ink(i%2?'#ffd79a':'#ff8a50',.3,3).ball(x,y,0,5,9) } f.still().ink('#1b2148',.4).rod(Array.from({length:13},(_,i)=>[-230+i*40,240-Math.abs(i-6)*13,0]),1.2,4).rod([[10,160,0],[10,242,0]],3,6)
    f.back()
    for(const q of [-1,1]) { f.ink('#24407e',.6).box(q*340,0,0,34,190,34,4).ink(GOLD,.85).ball(q*340,206,0,17,14); f.ink(IRON,.6).rod(Array.from({length:13},(_,i)=>{ const t=i/12; return [q*(340-t*250),186-Math.sin(t*pi)*60-t*96,6] }),4,6) }
  },

  // The Brine Organ: a hill of salt with the pipes standing out of it. The tide
  // is the bellows.
  salt(f,p,s,key) {
    stageFloor(f,640,170,'#b8637c','#fff6ea',s)
    f.move(0,0,-70)
    const tone=['#e8909a','#ffd9c4','#6fb8b4','#c2566a','#f7e3c8','#9a6aa8']
    for(let i=0;i<25;i++) {
      const k=i-12, a=Math.abs(k), x=k*25, h=452-Math.pow(a,1.32)*13+(i%2)*26, R=11.5-(a>8?2:0), z=-150-Math.cos(k/12*pi/2)*46+(i%2)*20, y=30+Math.cos(k/12*pi/2)*44
      f.ink(tone[(i*5)%6],.85).lathe(x,y,z,[[R*.3,0],[R,26],[R,h-y],[R,h-y],[R*.72,h-y],[R*.72,h-y-8]],12).ink('#1b1430',.2).box(x,y+34,z+R-1.4,R*1.1,11,2,.6)
      f.ink(GOLD,.9).lathe(x,h-12,z,[[R+.4,0],[R+2.4,3],[R+.4,7]],12); if(i%2===0) f.act(s,FX.lamp,a/12*.7).ink('#ffd0b8',.3,2.8).ball(x,h+9,z,5.5,9).still()
    }
    for(const [x,z,R,h] of [[0,-190,215,116],[-205,-170,150,96],[215,-176,158,104],[-318,-96,92,62],[326,-96,88,66],[-112,-112,96,56],[122,-108,100,54]]) f.ink('#ffece8',.45).lathe(x,-4,z,[[R,0],[R*.86,h*.2],[R*.55,h*.62],[R*.26,h*.92],[0,h]],20)
    f.ink(key.walls[3],.5).box(0,20,-20,130,60,44,4).ink('#fff6ea',.6).box(0,58,6,112,7,22,1.6); f.fine().ink('#1b1430',.5); for(let i=0;i<14;i++) f.box(-50+i*7.6,64,2,3,3,12,.5); f.fine(false)
    for(const q of [-1,1]) { f.save().move(q*356,0,-34); f.ink(key.walls[0],.4).box(0,0,0,64,170,64,4).ink(key.trim[0],.5).box(0,166,0,74,9,74,2).ink(key.roof[0],.8).lathe(0,175,0,[[36,0],[40,16],[32,42],[12,62],[0,70]],16).ink(GOLD,.9).ball(0,250,0,6,9); windowUnit(f,p,0,50,30,64,{state:s,phase:.4,seed:.3,trim:key.trim[0],z:32,kind:PANE.arch}); f.back() }
  },

  // Cloth Hall: three roofs one above another, and the week's dye hung out of
  // every window as a backdrop.
  rain(f,p,s,key) {
    stageFloor(f,650,160,'#5a2f6a',key.trim[0],s)
    f.move(0,0,-96)
    const r=random(77)
    const tier=(y,w,d,H,o)=>{ const a=w/2+o,b=d/2+o,n=12, e=(t,q)=>{ const u=2*t-1; return [u*a,y+Math.pow(Math.abs(u),3)*20,q*b] }
      for(const q of [1,-1]) for(let i=0;i<n;i++) { const A=e(i/n,q),B=e((i+1)/n,q),C=[B[0]*.72,y+H,q*d*.24],D=[A[0]*.72,y+H,q*d*.24]; f.ink(i%2?key.roof[0]:mix(key.roof[0],key.roof[1],.5),.6); q>0?f.flat(A,B,C,D).flat([A[0],A[1]-4,A[2]],[D[0],D[1]-4,D[2]],[C[0],C[1]-4,C[2]],[B[0],B[1]-4,B[2]]):f.flat(B,A,D,C) }
      f.ink(key.roof[1],.5).flat(e(1,1),e(1,-1),[a*.72,y+H,-d*.24],[a*.72,y+H,d*.24]).flat(e(0,-1),e(0,1),[-a*.72,y+H,d*.24],[-a*.72,y+H,-d*.24])
      f.ink(key.accent,.6).rod(Array.from({length:n+1},(_,i)=>e(i/n,1)),5,7)
      for(const q of [0,1]) { const v=e(q,1); f.ink(GOLD,.9).ball(v[0],v[1]+4,v[2],7,9); lantern(f,v[0],v[1]-46,v[2],1.6,s,'#ff8fa0',.3) } }
    f.ink(key.walls[0],.4).box(0,0,-30,600,190,110,4); tier(186,600,120,52,34)
    f.ink(key.walls[1],.4).box(0,232,-30,400,96,90,4); tier(322,400,96,46,30)
    f.ink(key.walls[0],.4).box(0,364,-30,220,74,70,4); tier(432,220,76,44,26)
    f.ink(GOLD,.9).lathe(0,474,-30,[[20,0],[9,14],[16,30],[6,44],[10,56],[0,84]],12)
    for(let i=0;i<9;i++) if(i<3||i>5) windowUnit(f,p,-264+i*66,110,36,56,{state:s,phase:r()*.6,seed:r(),trim:key.trim[0],z:26,kind:PANE.arch})
    for(let i=0;i<5;i++) windowUnit(f,p,-140+i*70,246,34,52,{state:s,phase:.3+r()*.4,seed:r(),trim:key.trim[0],z:16,hood:1}); for(let i=0;i<3;i++) windowUnit(f,p,-62+i*62,376,28,42,{state:s,phase:.6,seed:r(),trim:key.trim[0],z:6})
    for(let i=0;i<11;i++) { // long cloths, let down when the hall wakes
      const x=-250+i*50,w=38,top=f.world(0,188,0)[1],len=i>2&&i<8?166:74, c=key.cloth[i%4]
      f.act(s,FX.unfurl,.1+Math.abs(i-5)*.07,top); for(const g of [1,-1]) { f.ink(g>0?c:shade(c,.5),.3); for(let k=0;k<6;k++) { const A=188-len*k/6,B=188-len*(k+1)/6,z=44+g*.6,q=[f.v(x-w/2,A,z,-.3,0,g,k/6),f.v(x-w/2,B,z,-.3,0,g,(k+1)/6),f.v(x+w/2,B,z,.3,0,g,(k+1)/6),f.v(x+w/2,A,z,.3,0,g,k/6)]; g>0?f.quadI(...q):f.quadI(q[3],q[2],q[1],q[0]) } }
      f.still() }
    for(const q of [-1,1]) f.ink('#e83f86',.45).box(q*322,0,30,18,186,18,3).ink(GOLD,.8).box(q*322,0,30,28,14,28,3)
  },

  // The Spindle: a cone of rope as tall as a church and the wheel that winds it.
  rope(f,p,s,key) {
    stageFloor(f,640,170,'#7a4a34','#ffe9c0',s)
    f.move(0,0,-80)
    const c=['#e8a83c','#d8603c','#f3d79a','#5f9a6a','#c98a3c']
    f.save().move(-120,0,-60).ink('#6a3a30',.4).lathe(0,0,0,[[128,0],[128,18],[120,24],[0,24]],26)
    for(let i=0;i<24;i++) { const a=104-i*3.5; f.ink(c[Math.floor(i/3)%5],.28).lathe(0,24+i*15,0,[[a-3,0],[a+3.5,4],[a+4,8],[a+1,12],[a-6,15]],26) }
    f.ink('#6a3a30',.4).lathe(0,384,0,[[40,0],[44,8],[16,18],[12,60],[12,60],[22,68],[22,80],[0,92]],16).ink(GOLD,.9).ball(0,486,0,12,12)
    for(let i=0;i<18;i++) { const t=i/18,a=t*tau*2.6,R=112-t*74; f.act(s,FX.lamp,t).ink('#ffd9a0',.3,3).ball(Math.sin(a)*R,50+t*330,Math.cos(a)*R,5,9) } f.still().back()
    for(const z of [-96,-16]) f.ink('#6a3a30',.4).rod([[92,0,z],[196,232,z]],11,7).rod([[300,0,z],[196,232,z]],11,7).rod([[118,62,z],[274,62,z]],7,6)
    f.ink('#f3d79a',.2).rod([[-100,400,-30],[40,396,-40],[196,420,-56]],4,6).rod([[-60,90,40],[60,66,10],[196,44,-56]],4,6)
    for(const q of [-1,1]) { f.ink(key.walls[1],.4).box(q*352,0,-30,64,208,64,4).ink(key.trim[0],.5).box(q*352,202,-30,78,10,78,3).ink(key.roof[0],.5).save().move(q*352,212,-30).roof(0,0,0,64,64,60,'hip',8).back(); f.save().move(q*352,0,0); windowUnit(f,p,0,94,32,60,{state:s,phase:.4,seed:.4,trim:key.trim[0],z:3,shutter:key.shutter[1]}); p.add(f,0,24,3,40,52,{state:s,kind:PANE.bill,arg:q>0?3:7}); f.back() }
  }
}

// A palm with broad folded fronds.
export function palm(f,x,z,h) {
  f.ink('#7a4a3a',.25).rod([[x,14,z],[x+6,h*.5,z],[x-4,h,z]],6,8)
  f.act(0,FX.leaf,.2)
  for(let i=0;i<9;i++) {
    const a=i*.7,c=Math.cos(a),d=Math.sin(a); f.ink(i%2?'#4fae6a':'#2f8f62',.3,.30)
    const q=[[0,0],[24,17],[50,13],[72,-4],[82,-18]], w=[3,10,11,7,0], P=(m,o)=>[x-4+c*q[m][0]-d*w[m]*o,h+q[m][1]-Math.abs(o)*3,z+d*q[m][0]+c*w[m]*o,m/4]
    for(let k=0;k<4;k++) f.flat(P(k,0),P(k+1,0),P(k+1,1),P(k,1)).flat(P(k,0),P(k,1),P(k+1,1),P(k+1,0)).flat(P(k,0),P(k,-1),P(k+1,-1),P(k+1,0)).flat(P(k,0),P(k+1,0),P(k+1,-1),P(k,-1))
  }
  f.still()
}

// The parts that turn. Each is its own mesh, so the blocks stay still.
export const movers=[
  {id:'rope',x:196,y:232,z:-136,build(f,s) {
    f.save().tilt(pi/2).ink('#d8603c',.5).lathe(0,-14,0,[[170,0],[188,0],[188,0],[188,28],[188,28],[170,28],[170,28],[170,0]],40).ink(GOLD,.85).lathe(0,14,0,[[171,0],[179,4],[187,0]],40).back()
    for(let i=0;i<12;i++) { f.save().roll(i*pi/6); f.ink(i%2?'#f3d79a':'#8a4f3a',.4).lathe(0,26,0,[[6,0],[9,20],[5,40],[8,74],[5,108],[7,144],[7,146]],8).back(); const a=i*pi/6+pi/12; f.act(s,FX.lamp,i/12).ink('#ffd9a0',.3,3).ball(Math.cos(a)*179,Math.sin(a)*179,18,6,9).still() }
    f.save().tilt(pi/2).ink('#6a3a30',.5).lathe(0,-22,0,[[0,0],[34,0],[34,44],[34,44],[20,50],[0,52]],20).back() },
   turn:(m,dt,v)=>{ m.rotation.z-=dt*(.05+v*.5) }}
]
export function landmark(f,p,id) {
  const i=districts.findIndex(d=>d.id===id), plot=landmarkPlots[i]
  f.save().move(plot.x,0,plot.y); build[id](f,p,VENUE0+i,keys[id]); f.back().still()
}
