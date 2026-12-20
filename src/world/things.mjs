// The things people do something with on the corners: dough, a tram, sheets on
// a line, a moon in the canal. The rules say where each one is and what state
// it is in. Here it is modelled once, on first sight, and moved every frame.
import * as T from '../three.mjs'
import {Forge,FX,arc} from './forge.mjs'
import {ALWAYS} from './surfaces.mjs'
import {districts as keys} from './palette.mjs'
import {random} from './layout.mjs'
import {props as kit} from './furniture.mjs'

const pi=Math.PI, tau=pi*2
const CORAL='#f4523f', GOLD='#ffb43f', CREAM='#fff3d6', MINT='#72e0c0', PETROL='#16777b', WINE='#7c1f3c', WOOD='#a86a44', INK='#1b2148', IRON='#39427a'
const dyes={red:CORAL,gold:GOLD,violet:'#8a5cd0',teal:'#2a9aa0',none:CREAM}
const glow=(f,c,k=2.4)=>f.act(ALWAYS,FX.lamp).ink(c,.35,k)

// Cloth hanging from y down to y-h, seen from both sides. It waves at the hem.
function sheet(f,x,y,w,h,c,phase=0,z=0) {
  f.act(ALWAYS,FX.cloth,phase)
  const n=4,m=4, P=(i,j)=>[x-w/2+w*i/n,y-h*j/m-Math.sin(i/n*pi)*3,z,j/m*.9]
  for(let i=0;i<n;i++) for(let j=0;j<m;j++) { const a=P(i,j),b=P(i+1,j),d=P(i+1,j+1),e=P(i,j+1); f.ink(c,.12); f.flat(e,d,b,a); f.flat(a,b,d,e) }
  f.still()
}

// Each maker models into `part()` and may return a function that moves it.
const makers={
  bench({part}) { const f=part(); f.ink(WOOD,.3).box(0,38,0,40,5,78,1.4); for(const z of [-32,32]) for(const x of [-15,15]) f.box(x,0,z,5,38,5,1); f.ink('#8a5136',.3).box(0,12,0,34,3,70,1)
    f.ink('#e8cf9a',.12).lathe(0,0,-12,[[10,14],[13,19],[12,29],[5,34],[6,37],[0,36]],9); f.ink('#c98a3c',.2).lathe(2,43,30,[[8,0],[11,7],[8,7],[0,5]],10); for(let i=0;i<4;i++) f.ink('#e0a050',.3).ball(Math.cos(i*1.6)*5+2,51,30+Math.sin(i*1.6)*5,4.6,7,.8) },
  dough({part}) { const f=part(); f.ink('#ffe6bd',.3).lathe(0,0,0,[[0,0],[13,0],[16,5],[14,11],[7,15],[0,16]],18); f.fine().ink('#fff6e0',.2).ball(5,14,4,2.4,6).fine(false)
    return (o,g,q)=>{ const flat=o.state==='flat', k=flat?.34:.62+.6*(o.rise??0), b=q.calm?0:q.hit*(flat?0:.16); g.scale.set((flat?1.35:1.08)+b,k-b*.8,(flat?1.35:1.08)+b) } },
  awning({part},o,scene) { const f=part(), way=o.x>scene.x?-1:1; f.turn(way*pi/2)
    for(let i=0;i<7;i++) { const x=-35+i*10; f.ink(i%2?CREAM:CORAL,.25).flat([x,0,40],[x+10,0,40],[x+10,14,0],[x,14,0]).flat([x,14,-.6],[x+10,14,-.6],[x+10,-1,39],[x,-1,39]).flat([x,-7,40],[x+10,-7,40],[x+10,0,40],[x,0,40]).flat([x,0,39.4],[x+10,0,39.4],[x+10,-7,39.4],[x,-7,39.4]) }
    f.ink(IRON,.5).rod([[-35,0,40],[35,0,40]],1.3,5)
    let at=-9; return (p,g,q)=>{ if(p.state==='bounce'&&g.was!=='bounce') at=q.t; g.was=p.state; const a=q.t-at; g.position.y+=a<1.4?-Math.sin(a*13)*9*Math.exp(-a*3.4):0 } },
  button({part}) { const f=part(); f.save().tilt(pi/2); glow(f,GOLD,1.1).lathe(0,-2,0,[[0,0],[8,0],[9,2],[8,4],[5.6,4],[5.6,3],[0,3]],16).back().still()
    return (o,g,q)=>{ g.visible=o.state!=='given'; g.rotation.y=q.t*1.6 } },
  ladder({part}) { const f=part(); f.ink('#c98a4a',.3); for(const z of [-9,9]) f.rod([[0,0,z],[0,136,z*.8]],2,6); for(let y=12;y<134;y+=14) f.rod([[0,y,-9],[0,y,9]],1.5,5)
    let k=0; return (o,g,q)=>{ k+=((o.state==='down'?1:0)-k)*(1-Math.exp(-q.dt*5)); g.rotation.z=.07+k*(pi/2-.1); g.position.y+=k*3 } },
  'fern-cart'({part},o,s) { const f=part(), r=random(5); f.turn(.5); kit.cart(f,r,keys.glass); for(const x of [-22,0,22]) { f.save().move(x,24,0).scale(.75); kit.fern(f,r); f.back() }
    let k=1; return (p,g,q)=>{ k+=((p.state==='squashed'?.45:1)-k)*(1-Math.exp(-q.dt*9)); g.scale.y=k } },
  'washing-line'({part},o) {
    const w=o.width??250, line=part(), wet=part(), n=Math.abs(Math.round(o.y/110)), cloths=[CREAM,'#f6c9c4','#bfe6da','#ffd88a','#d8c4f4']
    line.ink('#e8dcc0',.2).rod(Array.from({length:9},(_,i)=>{ const t=i/8; return [-w/2+w*t,152-Math.sin(t*pi)*9,0] }),.9,4)
    for(const x of [-w/2,w/2]) line.ink(WOOD,.3).rod([[x,0,0],[x,158,0]],2.6,6).ink(GOLD,.5).ball(x,160,0,4,7)
    const list=[[-82,58,70],[-14,62,78],[52,46,52],[96,26,58]]
    list.forEach(([x,ww,h],i)=>{ const top=150-Math.sin((x+w/2)/w*pi)*9; sheet(wet,x,top,ww,h,cloths[(i+n)%5],i*.2); wet.ink(CORAL,.4); for(const k of [-.42,.42]) wet.box(x+ww*k,top-5,0,2,8,3,.6) })
    let k=0; return (p,g,q)=>{ const want=p.state==='flying'?1:p.state==='gone'?1.5:p.state==='stuck'?.35:0; k+=(want-k)*(1-Math.exp(-q.dt*(want>k?6:3))); const c=g.children[1]; c.visible=k<1.35; c.position.y=152*(1-Math.cos(k*1.5)); c.position.z=Math.sin(k*1.5)*100; c.rotation.x=-k*1.5 } },
  tram({part}) {
    const f=part(), L=196, W=62
    f.ink(WINE,.4).box(0,8,0,W-8,10,L-14,2).ink(CORAL,.55).box(0,16,0,W,36,L,6).ink(GOLD,.6).box(0,50,0,W+2,4,L+2,1.4).ink(CREAM,.45).box(0,88,0,W,8,L,4).ink(PETROL,.5).box(0,95,0,W-10,7,L-22,3)
    for(const z of [-L/2+4,-58,-20,20,58,L/2-4]) for(const s of [-1,1]) f.ink(CREAM,.45).box(s*(W/2-3),53,z,5,36,6,1.2)
    f.ink(INK,.3).brick(0,53,0,W-16,35,L-18); glow(f,'#ffc46a',1.5); for(const z of [-77,-39,0,39,77]) for(const s of [-1,1]) f.box(s*(W/2-5),55,z,2,30,z?30:32,.6); for(const s of [-1,1]) f.box(0,56,s*(L/2-6),W-18,28,2,.6)
    for(const s of [-1,1]) { f.box(0,27,s*(L/2+1),13,11,3,2); f.still().ink(GOLD,.6).lathe(0,64,s*(L/2+3),[[0,0]],3); f.ink(CREAM,.5).box(0,95,s*(L/2-12),26,17,4,2).ink(WINE,.4).box(0,98,s*(L/2-9.4),8,10,1.4,.4).box(2.6,106,s*(L/2-9.2),3,2,1.4,.3); glow(f,'#ffc46a',1.5) }
    f.still().ink(IRON,.5); for(const z of [-62,62]) for(const s of [-1,1]) f.save().move(s*24,9,z).roll(pi/2).lathe(0,-3,0,[[0,0],[11,0],[11,6],[0,6]],12).back()
    f.rod([[0,102,10],[0,158,-52]],1.6,5).rod([[-16,158,-52],[16,158,-52]],1.8,5)
    let y=null; return (o,g,q)=>{ if(y===null||Math.abs(o.y-y)>160) y=o.y; y+=(o.y-y)*(1-Math.exp(-q.dt*22)); g.position.z=y; g.visible=o.state!=='away'; if(o.state==='running'&&!q.calm) { g.position.y+=Math.abs(Math.sin(q.t*9))*1.1; g.rotation.z=Math.sin(q.t*4.6)*.008 } } },
  suitcase({part}) { const f=part(), lid=part(); f.ink('#a85f34',.35).box(0,0,0,50,16,32,3).ink(GOLD,.6).box(-15,-.4,0,4,17,33,1).box(15,-.4,0,4,17,33,1); glow(f,'#ffd27a',1.6).box(0,15.4,0,40,1.4,24,.4).still()
    lid.ink('#b86c3c',.35).box(0,0,16,50,12,32,3).ink(GOLD,.6).box(-15,0,16,4,12.6,33,1).box(15,0,16,4,12.6,33,1).box(0,2,33,10,5,2,.8).ink(WINE,.4).rod([[-7,13,16],[-5,17,16],[5,17,16],[7,13,16]],1.4,5)
    let k=0, hop=0; return (o,g,q)=>{ k+=((o.state==='open'?1:0)-k)*(1-Math.exp(-q.dt*6)); hop=Math.max(0,hop-q.dt*5); if(o.knock) hop=1; const c=g.children[1]; c.position.set(0,16+hop*5,-16); c.rotation.x=-k*1.9-hop*.16; g.position.y+=hop*3; g.rotation.z=Math.sin(q.t*40)*.03*hop } },
  rowboat({part}) { const f=part(); f.save().turn(pi/2).scale(1.15); kit.rowboat(f,random(8),keys.ferry); f.back() },
  // The empty one. Its admiral is standing in front of it.
  plinth({part}) { const f=part(); f.save().move(0,0,-52).ink('#8f86b8',.35).box(0,0,0,84,10,60,3).ink('#a79cc8',.35).box(0,10,0,64,44,44,3).ink('#8f86b8',.35).box(0,54,0,74,8,54,3).ink(GOLD,.7).box(0,24,22.6,40,16,2,.8).back() },
  'paper-boat'({part},o) { const f=part(), c=o.owner==='Mara'?'#ffd9a0':'#cfe0ff', e=o.owner==='Mara'?CORAL:PETROL
    const A=[0,9,30],B=[0,9,-30],K=[0,-3,17],M=[0,-3,-17],p=[11,7,0],q=[-11,7,0]
    f.ink(c,.15).flat(M,K,A,p).flat(p,B,M).flat(K,M,q,A).flat(q,M,B); f.flat(A,q,p).flat(B,p,q); f.ink(c,.12).flat([0,5,13],[5,6,0],[0,31,0]).flat([5,6,0],[0,5,-13],[0,31,0]).flat([0,5,-13],[-5,6,0],[0,31,0]).flat([-5,6,0],[0,5,13],[0,31,0]); glow(f,e,.9).slab([[0,30],[0,40],[11,35]],-.5,1).still()
    return (p,g,q)=>{ const r=p.state==='lost'?.5:0; g.position.y=-25+Math.sin(q.t*2.1+p.x)*1.8; g.rotation.set(Math.sin(q.t*1.6+p.x)*.07,0,r+Math.sin(q.t*1.9)*.08); g.scale.setScalar(p.state==='won'?1.25+.08*q.hit:1.15) } },
  'finish-line'({part}) { const f=part(); for(const x of [-58,58]) f.ink(x<0?CORAL:CREAM,.4).post(x,-44,0,3.4,104,8,3).ink(GOLD,.6).ball(x,64,0,5.5,8); f.ink('#e8dcc0',.2).rod(Array.from({length:9},(_,i)=>[-58+i*14.5,56-Math.sin(i/8*pi)*10,0]),.9,4)
    for(let i=0;i<8;i++) { const x=-51+i*14.5,y=55-Math.sin((i+.5)/8*pi)*10; f.act(ALWAYS,FX.cloth,i*.1).ink([CORAL,CREAM,GOLD,MINT][i%4],.2); f.flat([x-6,y,0,0],[x,y-17,0,.9],[x+6,y,0,0]).flat([x+6,y,0,0],[x,y-17,0,.9],[x-6,y,0,0]).still() } },
  'water-moon'({part}) { const whole=part(), bits=part(), disc=(f,x,z,r,k)=>{ glow(f,'#ffcf7a',k).save().move(x,0,z).lathe(0,0,0,[[0,-1.4],[r*.94,-1.4],[r,0],[r*.94,1.4],[0,1.4]],r>20?36:14).back().still() }
    disc(whole,0,0,46,1.5); whole.ink('#f0a04c',.3); for(const [x,z,r] of [[-14,9,9],[13,-12,7],[8,19,5]]) glow(whole,'#f0a04c',1).lathe(x,1.2,z,[[r,0],[r*.8,.9],[0,.9]],14).still()
    const r=random(4); for(let i=0;i<26;i++) { const a=i*2.4,d=14+Math.sqrt(i)*21; disc(bits,Math.cos(a)*d,Math.sin(a)*d,4+r()*5,1.7) }
    let k=0; return (o,g,q)=>{ const many=o.state==='many', lift=o.lift??0; k+=(lift-k)*(1-Math.exp(-q.dt*3)); const c=g.children; c[0].visible=!many; c[1].visible=many; c[0].position.y=-26+k*150+Math.sin(q.t*1.4)*1.2; c[0].rotation.z=Math.min(1,k*1.3)*1.32; c[0].scale.setScalar(o.state==='shaken'&&!q.calm?1+.05*Math.sin(q.t*17):1); c[1].position.y=-26+Math.sin(q.t*1.7)*.8; c[1].rotation.y=q.t*.05 } },
  'fishing-rod'({part}) { const f=part(); f.ink(CORAL,.6).ball(0,0,0,4.4,9).ink(CREAM,.5).lathe(0,-.6,0,[[4.6,0],[4.2,3],[1,5.4],[0,5.6]],10)
    return (o,g,q)=>{ g.position.x=o.x+26; g.position.y=-25+(o.state==='tug'?Math.sin(q.t*11)*3.4-2:Math.sin(q.t*2)*1.2); g.visible=o.state!=='rest' } },
  chessboard({part}) { const f=part(), men=part(); f.ink(IRON,.5).post(0,-40,0,4,38,8,3).lathe(0,-40,0,[[16,0],[15,3],[0,5]],12).ink(WOOD,.35).box(0,-3,0,46,3.4,46,1)
    for(let i=0;i<8;i++) for(let j=0;j<8;j++) f.ink((i+j)%2?WINE:CREAM,.4).flat([-18+i*4.5,.6,-13.5+j*4.5],[-13.5+i*4.5,.6,-13.5+j*4.5],[-13.5+i*4.5,.6,-18+j*4.5],[-18+i*4.5,.6,-18+j*4.5])
    const at=[[0,1],[1,0],[1,3],[2,2],[3,4],[2,6],[0,6],[6,1],[7,3],[5,3],[6,5],[4,5],[7,6],[5,7]]; at.forEach(([i,j],n)=>{ const x=-15.7+i*4.5,z=-15.7+j*4.5,h=n%5===0?8:5.4; men.ink(i<4?CREAM:'#3a2c5c',.5).lathe(x,.6,z,[[1.8,0],[1.3,1.2],[.8,h*.6],[1.5,h*.8],[0,h]],8) })
    let hop=0,moves=0,k=0; return (o,g,q)=>{ if(o.moves!==moves) { moves=o.moves; hop=1 } hop=Math.max(0,hop-q.dt*4); k+=((o.state==='scattered'?1:0)-k)*(1-Math.exp(-q.dt*7)); const m=g.children[1]; m.position.y=hop*2.4; m.rotation.set(0,hop*.05+k*.5,0); m.scale.set(1+k*.35,1-k*.75,1+k*.35) } },
  umbrella({part}) { const f=part(); f.ink(WOOD,.35).rod([[0,-130,0],[0,14,0]],1.8,7); const n=10
    for(let i=0;i<n;i++) { const a=i/n*tau,b=(i+1)/n*tau,R=72,c=i%2?CREAM:CORAL, P=(t,r,y)=>[Math.sin(t)*r,y,Math.cos(t)*r]; f.ink(c,.25).flat(P(a,R,-16),P(b,R,-16),P(b,R*.5,6),P(a,R*.5,6)).flat(P(a,R*.5,6),P(b,R*.5,6),[0,16,0]); f.ink(i%2?'#c8b898':'#8c2443',.15).flat(P(a,R*.5,5),P(b,R*.5,5),P(b,R,-17),P(a,R,-17)).flat([0,15,0],P(b,R*.5,5),P(a,R*.5,5)) }
    f.ink(GOLD,.6).ball(0,18,0,3.4,8) },
  vat({part},o) { const f=part(), c=dyes[o.colour]??CORAL; f.ink('#6b3d3f',.35).lathe(0,0,0,[[24,0],[28,9],[27,32],[27,32],[24,32],[24,26]],18).ink(GOLD,.6).lathe(0,16,0,[[28.4,0],[28,4]],18); f.act(ALWAYS,FX.lamp).ink(c,.9,.7).lathe(0,27,0,[[24.2,0],[0,.1]],18).still(); f.ink(WOOD,.3).rod([[-6,22,2],[14,70,-6]],2.2,5)
    const g2=part(); glow(g2,c,2.2); for(let i=0;i<6;i++) g2.ball(Math.cos(i*2.4)*(5+i*2.4),28,Math.sin(i*2.4)*(5+i*2.4),2.4+i%3,7,.7); g2.still()
    return (p,g,q)=>{ const m=p.state==='shaking'&&!q.calm; g.rotation.z=m?Math.sin(q.t*26)*.035:0; const b=g.children[1]; b.visible=p.state!=='still'; b.position.y=p.state==='glowing'?1+2*q.hit:Math.abs(Math.sin(q.t*8))*5 } },
  'skipping-rope'({part},o) { const f=part(), half=(o.to-o.from)/2-13, n=26; f.ink('#ffd88a',.25,.5).rod(Array.from({length:n+1},(_,i)=>{ const t=i/n; return [-half+half*2*t,-Math.sin(t*pi)*43,0] }),2,6); f.ink(CORAL,.5).rod([[-half-7,0,0],[-half+5,-2,0]],2.8,7).rod([[half-5,-2,0],[half+7,0,0]],2.8,7)
    let a=0; return (p,g,q)=>{ g.position.y+=45; const want=p.state==='arch'?pi:p.state==='caught'?0:p.state==='bow'?.2:(p.turn??0)*tau; if(p.state==='turning') a=want; else { let d=want-a; d=Math.atan2(Math.sin(d),Math.cos(d)); a+=d*(1-Math.exp(-q.dt*8)) } g.rotation.x=a } },
  flag({part},o) { const f=part(); f.ink(WOOD,.3).post(0,-60,0,3,110,8,2.4).ink(GOLD,.6).ball(0,53,0,5,8); const c=dyes[o.state]??CORAL; f.save().move(0,0,0); sheet(f,24,48,44,30,c,.3); f.back()
    let y=null; return (p,g,q)=>{ y??=p.z; y+=(p.z-y)*(1-Math.exp(-q.dt*1.4)); g.position.y=y } },
  lantern({part}) { const f=part(); f.ink(INK,.5).lathe(0,0,0,[[8,0],[9,3],[6,4]],10).lathe(0,20,0,[[6,0],[8,2],[3,8],[0,9]],10).rod(arc(0,27,6,0,pi,8).map(([x,y])=>[x,y,0]),.9,4); glow(f,'#d8ffb0',2.2).lathe(0,4,0,[[6,0],[6.8,8],[6,16],[0,16]],10).still(); return (o,g)=>{ g.children[0].scale.y=o.state==='down'?.92:1 } }
}

export function createThings(world) {
  const root=new T.Group(); root.name='things'; world.scene.add(root)
  const {solid,depth}=world.city.materials, made=new Map(); let tick=0
  function make(o,scene) {
    const maker=makers[o.type]; if(!maker) return null
    const g=new T.Group(), benches=[]
    const move=maker({part() { const f=new Forge(); benches.push(f); return f }},o,scene)
    for(const f of benches) { const m=new T.Mesh(f.geometry(),solid); m.customDepthMaterial=depth; m.castShadow=m.receiveShadow=true; m.frustumCulled=false; g.add(m) }
    root.add(g); return {g,move,seen:0}
  }
  const q={t:0,dt:0,hit:0,calm:false}
  return {root,update(state,{dt,beat,t,reduced}) {
    tick++; q.t=t; q.dt=Math.min(dt,.05); q.hit=Math.exp(-(beat-Math.floor(beat))*5); q.calm=!!reduced
    for(const s of state.scenes) for(const o of s.props) {
      const k=s.type+'|'+o.id+'|'+(o.type==='flag'?o.state:'')
      let m=made.get(k); if(m===undefined) made.set(k,m=make(o,s)); if(!m) continue
      m.seen=tick; m.g.visible=true; m.g.position.set(o.x,o.z||0,o.y); m.g.rotation.set(0,0,0); m.move?.(o,m.g,q)
    }
    for(const [k,m] of made) if(m&&m.seen!==tick) { if(tick-m.seen>900) { root.remove(m.g); for(const c of m.g.children) c.geometry.dispose(); made.delete(k) } else m.g.visible=false }
  }}
}
