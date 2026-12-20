// The night behind a serenade: the whole band and a small crowd under one
// window, in a street that is already awake.
import {createGame} from '../game/index.mjs'
import {inside} from '../map.mjs'

export function createWindowNight() {
  const game=createGame({storage:null,seed:23,now:()=>Date.UTC(2026,11,20,20)})
  game.skipIntro?.()
  const {houses,state,tools}=game
  // A home with room for a band in front of it.
  const room=h=>{ const nx=Math.sin(h.side), ny=Math.cos(h.side); let n=0; for(let d=70;d<=270;d+=40) for(let s=-120;s<=120;s+=60) if(inside(h.x+nx*d+ny*s,h.y+ny*d-nx*s)) n++; return n }
  const home=houses.filter(h=>h.district==='moon'&&h.kind!=='shop').reduce((a,b)=>room(b)>room(a)?b:a)
  const nx=Math.sin(home.side), ny=Math.cos(home.side)
  for(const kind of ['bass','brass','keys']) tools.recruit(kind)
  tools.parade.jump({x:home.x+nx*165,y:home.y+ny*165})
  Object.assign(state.lead,{dx:-nx,dy:-ny})
  houses.forEach((h,i)=>{ if(Math.hypot(h.x-home.x,h.y-home.y)<1100) state.awake[i]=1 })
  game.lamps.forEach((l,i)=>{ if(Math.hypot(l.x-home.x,l.y-home.y)<1100) state.lit[i]=1 })
  for(const [i,m] of state.band.entries()) { m.x=state.lead.x+nx*40+ny*(i-1)*62; m.y=state.lead.y+ny*40-nx*(i-1)*62 }
  for(let i=0;i<22;i++) tools.parade.add({x:state.lead.x+nx*(90+i%4*30)+ny*((i%7)-3)*38,y:state.lead.y+ny*(90+i%4*30)-nx*((i%7)-3)*38,dx:-nx,dy:-ny},{home:i})
  let last=-1
  return {
    game, window:{x:home.x,y:home.y,z:Math.min(home.h*.62,230),side:home.side},
    step(dt,beat) {
      state.lead.dx=-nx; state.lead.dy=-ny
      // Mara keeps time, and the street answers her.
      const now=Math.floor(beat+.02); if(now!==last) { last=now; if(now%2===0) game.hit(now) }
      game.step(dt,{x:0,y:0,beat})
    }
  }
}
