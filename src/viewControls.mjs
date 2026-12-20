const $=name=>document.getElementById(name)
const step=Math.PI/2
export function stageControls(g){
 const box=$('lensDock')
 let facing=0,angle=0
 let street=g.city
 try{if(localStorage.getItem('parade.lens')==='high')street=false}catch{}
 function set(){
   g.street=!!street&&$('layer').checked
   g.yaw=angle
   if(!box)return
   box.hidden=!g.city||!!g.concert||!$('layer').checked
   $('toSky').textContent=street?'Overhead':'Street view'
   $('orbitL').hidden=$('orbitR').hidden=!street
 }
 function switchView(){
   street=!street
   facing=angle=0
   try{localStorage.setItem('parade.lens',street?'street':'high')}catch{}
   set()
 }
 function key(e){
   if(!g.city||e.repeat||g.concert||document.querySelector('dialog[open]'))return
   if(e.code==='KeyC')switchView()
   if(street&&e.code==='KeyQ')facing--
   if(street&&e.code==='KeyF')facing++
 }
 if(box){
   $('orbitL').onclick=()=>facing--
   $('orbitR').onclick=()=>facing++
   $('toSky').onclick=switchView
 }
 set()
 window.addEventListener('keydown',key)
 return {
   steer(input,dt,reduced){
     if(!street||!$('layer').checked)return input
     // Settle each quarter turn without allowing the frame rate to change movement speed.
     angle+=(facing*step-angle)*(reduced?1:1-Math.exp(-dt*11))
     if(Math.abs(facing*step-angle)<.001)angle=facing*step
     g.yaw=angle
     const {ix,iy,stick}=input,u=Math.cos(angle),v=Math.sin(angle)
     return {ix:ix*u-iy*v,iy:ix*v+iy*u,stick}
   },
   update:set,
   destroy(){window.removeEventListener('keydown',key);if(box)box.hidden=true}
 }
}
