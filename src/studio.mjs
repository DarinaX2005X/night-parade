import {layer,closeLayer,contact} from './live.mjs'
import {createVolume} from './volume.mjs'
import {drawPerson} from './cast.mjs'
import {fit} from './scene.mjs'
import {names,instruments} from './booking.mjs'
const $=s=>document.getElementById(s)
const lines={
 drum:'Mara keeps the ferry running on time. Off shift she conducts the port with a pair of chipped sticks.',
 bass:'Kai works the night crane. The low notes carry down Wick Lane before you see the bass.',
 brass:'Inez calls the last shift home from Copper Bridge. Her trumpet leads Brass at Midnight.',
 keys:'Sol repairs sailcloth on Lantern Quay. Listen for the squeeze between the drum hits.'
}
export function studio(onPlay,onStop,alive,learned) {
 let solo='drum',skin='street',march=false,shade=false,relief=true,facing=1,previous=0
 const closeup=createVolume({detail:true})
 const mix={bass:true,brass:true,keys:true,zone:'market',crowd:0,previews:{}}
 function arrange(part){
   mix.letter=part
   solo=part
   mix[part]=true
 }
 function sync(){
   $('arrangement').hidden=!learned.brass&&!learned.keys
   for(const b of $('arrangement').children){
     const song=b.dataset.song
     b.hidden=!!song&&!learned[song]
     b.setAttribute('aria-pressed',song===(mix.letter||''))
   }
   $('about').textContent=lines[solo]
   $('suits').hidden=solo!=='drum'
   for(const btn of document.querySelectorAll('#room [data-member]')) btn.setAttribute('aria-pressed',btn.dataset.member===solo)
   for(const btn of document.querySelectorAll('#room [data-skin]')) btn.setAttribute('aria-pressed',btn.dataset.skin===skin)
   for(const btn of document.querySelectorAll('#room [data-track]')) btn.setAttribute('aria-pressed',mix[btn.dataset.track])
   $('relief').setAttribute('aria-pressed',relief)
   $('stride').setAttribute('aria-pressed',march)
   $('shade').setAttribute('aria-pressed',shade)
   $('listen').textContent=alive()?'Stop the mix':'Play the mix'
 }
 for(const k of Object.keys(names)){
   const btn=document.createElement('button')
   btn.dataset.member=k;btn.textContent=names[k]
   btn.onclick=()=>{solo=k;sync()}
   $('lineup').append(btn)
   if(k==='drum')continue
   const toggle=document.createElement('button')
   toggle.dataset.track=k;toggle.textContent=instruments[k]
   toggle.onclick=()=>{mix[k]=!mix[k];sync()}
   $('tracks').append(toggle)
 }
 for(const btn of $('suits').children)btn.onclick=()=>{skin=btn.dataset.skin;sync()}
 $('stride').onclick=()=>{march=!march;sync()}
 $('relief').onclick=()=>{relief=!relief;sync()}
 $('face').onclick=()=>{facing*=-1}
 $('shade').onclick=()=>{shade=!shade;sync()}
 for(const b of $('arrangement').children)b.onclick=()=>{
    if(b.dataset.song)arrange(b.dataset.song)
    else delete mix.letter
    sync()
 }
 $('listen').onclick=()=>{alive()?onStop():onPlay(mix);sync()}
 function paint(t,beat,reduced){
   const {c,w,h}=fit($('spot')),s=Math.min(w/113,h/120),y=h*.82
   c.save()
   c.translate(w*.5,y)
   c.scale(s,s)
   c.beginPath();c.arc(0,-42,43,0,Math.PI*2)
   c.fillStyle=shade?'#ffe9b1':'#ffb43f';c.fill()
   c.save();c.clip()
   if(!shade){
     c.fillStyle='#ea633d'
     for(let i=0;i<29;i++)c.fillRect(-45,-49+i*1.9,90,i*.06)
   }
   c.restore()
   c.fillStyle='#0b1326';c.beginPath();c.ellipse(0,1,50,7,0,0,Math.PI*2);c.fill()
   if(shade)c.filter='brightness(0.12)'
   const render=relief?closeup.draw:drawPerson
   const pose={x:0,y:0,dx:facing,dy:0,dt:Math.min(.05,t-previous),zoom:s,kind:solo,id:1,scale:1,skin:solo==='drum'?skin:'street',playing:true,cheer:false,walk:march?1:0,stride:beat,t,beat,reduced}
   const band=relief&&!shade?layer($('spot'),w,h):null
   if(band){
     contact(c,0,1,1)
     const spin=reduced?0:.13*Math.sin(t*.7)
     band.add({...pose,x:w*.5,y:y,scale:s,pitch:.12,dx:facing*.62+spin,dy:.89})
     band.end()
   }else{closeLayer();render(c,pose)}
   previous=t
   c.restore()
   c.font='800 '+Math.min(30,h*.075)+'px Barlow,sans-serif'
   c.textAlign='center';c.fillStyle='#ffe9b1'
   c.fillText(names[solo].toUpperCase()+'  ·  '+instruments[solo].toUpperCase(),w*.5,h*.96)
 }
 return {sync,paint,mix,arrange,warm:closeup.warm,get skin(){return skin}}
}
