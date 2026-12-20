import {createCamera} from './camera.mjs'
import {createVolume} from './volume.mjs'
import {booking} from './booking.mjs'

// Two lenses run on one simulation. Switching layers never rewinds a footstep.
let volume
export function lenses() {
 const a=createCamera(), b=createCamera({depth:true})
 volume??=createVolume()
 volume.clear?.()
 volume.warm?.()
 return {
   volume,
   update(opts,depth){
     const print=a.update(opts)
     const stage=b.update(opts)
     return depth?stage:print
   }
 }
}
export function testTurn(){
 const game=booking('roam')
 const targets=[[0,975],[-235,975],[-235,450],[10,450]]
 let next=0
 function walk(){
   const a=game.lead
   let [x,y]=targets[next]
   if(Math.hypot(a.x-x,a.y-y)<5 && next<targets.length-1) [x,y]=targets[++next]
   const n=Math.max(1,Math.hypot(a.x-x,a.y-y))
   game.advance((x-a.x)/n,(y-a.y)/n)
 }
 for(let i=0;i<205;i++)walk()
 game.events.length=0
 return {game,walk,done:()=>game.t>=12.8}
}

// Keep the last two fixed samples. Only rendering interpolates them.
export function snapshot(g){
 for (const a of g.actors) remember(a)
 remember(g.lead)
}
function remember(a){a.px=a.x;a.py=a.y;a.ps=a.stride}
export function sample(a,f){
 if(a.px==null||f>=1)return a
 return {...a,x:a.px+(a.x-a.px)*f,y:a.py+(a.y-a.py)*f,stride:a.ps+(a.stride-a.ps)*f}
}
