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
        f.act(s,FX.lamp,t/T*.3).ink(mix(c,'#5a1f4e',.10+t/T*.62),.42,.62*(1-t/T*.6)).flat(A,b,C,E).still()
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
  }
}
export function landmark(f,p,id) {
  const i=districts.findIndex(d=>d.id===id), plot=landmarkPlots[i]
  if(!build[id]) return
  f.save().move(plot.x,0,plot.y); build[id](f,p,VENUE0+i,keys[id]); f.back().still()
}
export const landmarkIds=Object.keys(build)
