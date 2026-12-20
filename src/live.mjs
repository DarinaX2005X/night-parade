// The whole game is usable while the optional mesh renderer loads, or if
// WebGL is unavailable. One shared context moves between street and stage.
import {wickHouses} from './blocks.mjs'
import {createLens} from './lens.mjs'

let troupe,loading=false
function warm(){
 const work=['drum','bass','town','brass','keys']
 const one=()=>{
   if(!troupe||!work.length||document.getElementById('home').hidden)return
   const task=work.shift()
   if(task==='town'){
     const lens=createLens().update({lead:{x:0,y:1650},w:1000,h:700})
     troupe.town(lens,{lead:{x:0,y:1650},beat:0,t:0,reduced:true},{lights:[],planters:[],houses:wickHouses})
   }else troupe.prepare(task)
   if(work.length)schedule()
 }
 const schedule=()=>window.requestIdleCallback?requestIdleCallback(one,{timeout:480}):setTimeout(one,75)
 schedule()
}
export function loadBand(){
 if(loading)return
 loading=true
 import('./band3d.mjs').then(({createBand})=>{troupe=createBand();warm()}).catch(e=>console.warn('Using the illustrated cast.',e.message))
}
export function layer(canvas,w,h){
 if(!troupe){loadBand();return null}
 return troupe.begin(canvas,w,h)?troupe:null
}
export function closeLayer(){troupe?.hide()}

export function contact(c,x,y,scale,intensity=1){
 c.save()
 c.translate(x,y)
 c.scale(scale,scale*.33)
 const shade=c.createRadialGradient(0,0,2,0,0,30)
 shade.addColorStop(0,'#100c2ed9')
 shade.addColorStop(.49,'#0c123c6b')
 shade.addColorStop(1,'#13234200')
 c.globalAlpha*=intensity
 c.fillStyle=shade;c.fillRect(-31,-30,62,62)
 c.restore()
}
