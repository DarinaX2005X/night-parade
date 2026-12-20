// Copper Bridge. The rules weigh everybody on it and say how far each of the
// four bays bends and drops. The boards, beams and ropes here follow those
// numbers, so what creaks is what is carrying the crowd.
import * as T from '../three.mjs'
import {Forge,FX,arc} from './forge.mjs'
import {ALWAYS} from './surfaces.mjs'
import {random} from './layout.mjs'
import {MOTE} from './motes.mjs'

const X=-235, NORTH=548, BAY=63, N=4, EACH=6, SAG=1.9, W=66, WATER=-31, pi=Math.PI
const COPPER='#d9713c', GREEN='#3fa08c', BOARD=['#b0704a','#9a5c40','#c08254','#a5654a']

// How far the deck hangs at y, in world units. People stand on this.
export function sagAt(bridge,x,y) {
  if(!bridge||Math.abs(x-X)>44||y<NORTH||y>NORTH+BAY*N||bridge.state==='breaking'||bridge.state==='down') return 0
  const p=(y-NORTH)/BAY, i=Math.min(N-1,Math.floor(p)), b=bridge.bays, at=k=>k<=0||k>=N?0:(b[k-1].bend+b[k].bend)/2
  return -SAG*(at(i)+(at(i+1)-at(i))*(p-i))
}

export function createCopper(world) {
  const root=new T.Group(); root.name='copper bridge'; world.scene.add(root)
  const {solid,depth}=world.city.materials, r=random(31)
  const add=f=>{ const m=new T.Mesh(f.geometry(),solid); m.customDepthMaterial=depth; m.castShadow=m.receiveShadow=true; m.frustumCulled=false; root.add(m); return m }

  // --- what stands: piers, and a gate with two lanterns at either end
  const f=new Forge()
  for(const [y,way] of [[NORTH,-1],[NORTH+BAY*N,1]]) {
    f.save().move(X,0,y).turn(way>0?0:pi)
    f.ink('#6a5a8c',.3).box(0,-46,7,W+26,45,16,2.4)
    for(const s of [-1,1]) {
      f.ink('#8a78a8',.35).box(s*(W/2+7),-40,6,15,64,17,2.2); f.ink(COPPER,.75).box(s*(W/2+7),24,6,18,5,20,1.6).post(s*(W/2+7),29,6,4,74,9,3.2).ink(GREEN,.6).lathe(s*(W/2+7),62,6,[[4.2,0],[6,3],[4.2,6]],10)
      f.ink('#1b2148',.5).lathe(s*(W/2+7),103,6,[[5,0],[8,3],[6,5]],10).lathe(s*(W/2+7),124,6,[[7,0],[9,2],[3,9],[0,11]],10); f.act(ALWAYS,FX.lamp).ink('#ffb44d',.35,2.1).lathe(s*(W/2+7),107,6,[[5.4,0],[6.8,8],[6.4,17],[0,17]],10).still()
    }
    f.ink(COPPER,.75).rod(arc(0,92,W/2+7,0,pi,14,20).map(([x,h])=>[x,h,6]),2.6,7).ink(GREEN,.6).rod(arc(0,92,W/2+1,0,pi,14,15).map(([x,h])=>[x,h,6]),1.3,5)
    f.ink('#ffcf7a',.6).save().move(0,108,6).tilt(pi/2).lathe(0,-2,0,[[0,0],[9,0],[9,4],[0,4]],18).back()
    f.back()
  }
  add(f)

  // --- what moves: a pair of beams with rope rails for each bay, and loose boards
  const bays=Array.from({length:N},(_,i)=>{
    const g=new Forge()
    for(const s of [-1,1]) {
      g.ink(COPPER,.7).box(s*(W/2-5),-12,0,7,8,BAY+1,1.2).ink(GREEN,.5).rod([[s*(W/2-5),-12,-BAY/2],[s*(W/2-5),-21,0],[s*(W/2-5),-12,BAY/2]],1.6,5)
      g.ink('#8a4a3c',.35).post(s*(W/2+1),-8,0,2.8,44,8,2.3).ink('#ffb43f',.6).ball(s*(W/2+1),37,0,3.4,7)
      for(const h of [17,32]) g.ink('#ecd9b0',.15).rod(Array.from({length:7},(_,k)=>{ const z=-BAY/2+BAY*k/6; return [s*(W/2+1),h-Math.sin(Math.abs(z)/BAY*2*pi)*2.4,z] }),1.3,5)
    }
    g.ink(COPPER,.6).box(0,-11,0,W-12,5,5,1)
    return add(g)
  })
  const boards=[]
  for(let i=0;i<N;i++) for(let k=0;k<EACH;k++) {
    const g=new Forge(), d=BAY/EACH; g.ink(BOARD[Math.floor(r()*4)],.3).box(0,-4.4,0,W+3*r(),4.4,d-.9,.9); for(const s of [-1,1]) g.fine().ink('#ffd08a',.6).ball(s*(W/2-5),.2,0,1.1,5).fine(false)
    boards.push({m:add(g),bay:i,at:(k+.5)/EACH,late:r()*.22,spin:(r()-.5)*2.4,yaw:(r()-.5)*1.7,out:(r()-.5)*60,deep:r()})
  }
  const fall=d=>d*d, was=new Float32Array(N); let creak=0
  return {root,update(state,{dt,beat,t,reduced}) {
    const b=state.bridge, L=state.lead; if(!b) return
    root.visible=Math.abs(L.x-X)<2000&&Math.abs(L.y-675)<2000; if(!root.visible) return
    const at=k=>k<=0||k>=N?0:-SAG*(b.bays[k-1].bend+b.bays[k].bend)/2
    const strain=b.state==='strain'?Math.max(0,(b.load-.5)*2):0, crack=b.state==='breaking'?Math.min(1,b.age/.35):0
    const bob=i=>reduced?0:Math.sin(t*2+i*1.7)*1.6
    bays.forEach((m,i)=>{
      const p=at(i),q=at(i+1), d=fall(b.bays[i].drop), jit=reduced?0:(strain*.5+crack*1.6)*Math.sin(t*43+i*2)
      m.position.set(X+jit*.5,(p+q)/2+d*(WATER-6)+jit*.5,NORTH+BAY*(i+.5))
      m.rotation.set(-Math.atan2(q-p,BAY)+d*(i%2?.5:-.42),0,d*(i%2?-.34:.4)+jit*.012)
    })
    boards.forEach((o,n)=>{
      const p=at(o.bay),q=at(o.bay+1), k=Math.max(0,Math.min(1,(b.bays[o.bay].drop-o.late)/(1-o.late))), d=fall(k), afloat=k>=1
      const jump=reduced?0:(strain*.9+crack*2.6)*Math.max(0,Math.sin(t*31+n*1.9))
      o.m.position.set(X+o.out*d*.7,p+(q-p)*o.at+jump+d*(WATER+1-o.deep*2)+(afloat?bob(n):0),NORTH+BAY*(o.bay+o.at)+o.out*d*.35)
      o.m.rotation.set(-Math.atan2(q-p,BAY)+Math.sin(k*pi)*o.spin*1.6+(afloat?bob(n+3)*.03:0),o.yaw*d,Math.sin(k*pi)*o.spin+o.spin*.06*d)
    })
    // splinters while it holds, a wall of spray when a bay goes in
    const motes=world.motes; if(!motes||reduced) return
    creak-=dt; if(strain>.15&&creak<0) { creak=.16; const y=NORTH+Math.random()*BAY*N; motes.add(MOTE.dust,X+(Math.random()-.5)*W,y,-6,0,0,-30,.8,7,'#d9a577',t); motes.add(MOTE.paper,X+(Math.random()-.5)*W,y,2,(Math.random()-.5)*50,(Math.random()-.5)*50,70,.9,1.8,'#c08254',t) }
    b.bays.forEach((v,i)=>{
      if(b.state==='breaking'&&was[i]<.9&&v.drop>=.9) for(let j=0;j<34;j++) { const a=Math.random()*pi*2,s=40+Math.random()*90; motes.add(j%3?MOTE.star:MOTE.dust,X+Math.cos(a)*24,NORTH+BAY*(i+.5)+Math.sin(a)*24,WATER+6,Math.cos(a)*s,Math.sin(a)*s,170+Math.random()*170,1+Math.random()*.7,j%3?2+Math.random()*3:16+Math.random()*16,j%3?'#dff6ff':'#8fd6e0',t) }
      was[i]=v.drop })
  }}
}
