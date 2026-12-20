import {layer,contact,closeLayer} from './live.mjs'
import {street} from './street.mjs'
import {sample} from './turn.mjs'
import {drawHarbor,drawFront} from './harbor.mjs'
import {drawPerson} from './cast.mjs'
import {coreRoads as roads} from './map.mjs'
import {names,instruments} from './booking.mjs'

const dark='#101629', gold='#ffb43f', cream='#ffe9b1', mint='#72e0c0', red='#ff6049'
const colors={drum:cream,bass:mint,brass:gold,keys:'#d4bdff'}
const tau=Math.PI*2
const clamp=(x,l,r)=>Math.max(l,Math.min(x,r))
export function warmStage(){
 const c=document.createElement('canvas').getContext('2d')
 drawHarbor(c,{x:0,y:690,w:20,h:20,t:0,beat:0,reduced:true,depth:true})
}
export function fit(canvas) {
 const w=canvas.clientWidth,h=canvas.clientHeight,r=Math.min(2,window.devicePixelRatio||1)
 if(canvas.width!==Math.round(w*r)||canvas.height!==Math.round(h*r)){
   canvas.width=Math.round(w*r)
   canvas.height=Math.round(h*r)
 }
 const c=canvas.getContext('2d')
 c.setTransform(r,0,0,r,0,0)
 c.clearRect(0,0,w,h)
 return {w,h,c}
}
function dot(c,x,y,r,color) {
 c.beginPath(); c.arc(x,y,r,0,tau); c.fillStyle=color;c.fill()
}
function badge(c,x,y,s,color=cream,size=18) {
 c.save()
 c.font='800 '+size+'px Barlow, sans-serif'
 c.textAlign='center'
 c.textBaseline='middle'
 const half=c.measureText(s).width/2+11
 c.translate(Math.round(x),Math.round(y))
 c.fillStyle=dark
 c.beginPath()
 c.moveTo(-half,-size*.8);c.lineTo(half+2,-size*.8)
 c.lineTo(half,size*.8);c.lineTo(6,size*.8);c.lineTo(0,size*.8+5)
 c.lineTo(-6,size*.8);c.lineTo(-half-2,size*.8);c.closePath();c.fill()
 c.fillStyle=color;c.fillText(s,0,0)
 c.restore()
}
function radar(c,g,w,h){
 const s=Math.min(.079,h*.22/1800,w*.175/1220)
 if(h<395 || s<.047) return
 const x=20+540*s, y=h-(w<620?90:24)-1820*s
 c.save()
 c.translate(x,y)
 c.fillStyle='#0a1225eb'
 c.beginPath(); c.roundRect(-540*s-11,-9,1220*s+22,1820*s+22,9); c.fill()
 c.fillStyle='#49617b'
 for(const [l,t,r,b] of roads)c.fillRect(l*s,t*s,(r-l)*s,(b-t)*s)
 c.strokeStyle='#72e0c0'; c.lineWidth=2
 c.beginPath();c.moveTo(-520*s,650*s);c.lineTo(-290*s,650*s);c.moveTo(-165*s,650*s);c.lineTo(295*s,650*s);c.moveTo(590*s,650*s);c.lineTo(650*s,650*s);c.stroke()
 c.fillStyle=gold;c.beginPath();c.arc(0,218*s,195*s,Math.PI,2*Math.PI);c.fill()
 c.fillStyle=dark;c.beginPath();c.arc(52*s,160*s,92*s,0,tau);c.fill()
 for(const a of g.actors){
  if(a.kind==='fan' && !a.joined)continue
  dot(c,a.x*s,a.y*s,a.kind==='fan'?1.45:3.2,colors[a.kind]||mint)
 }
 dot(c,g.lead.x*s,g.lead.y*s,6,cream)
 dot(c,g.lead.x*s,g.lead.y*s,4,red)
 c.restore()
}
export function paintWorld(canvas,g,cam,beat,t,dt,reduced,skin,stick,depth=true,f=1){
 const {c,w,h}=fit(canvas)
 const lead=sample(g.lead,depth?f:1),actors=depth?g.actors.map(a=>sample(a,f)):g.actors, final=g.phase==='finale', playing=final&&lead.arrived
 const collapse=g.phase==='breaking'||g.phase==='lost', concert=!!g.concert
 // The final approach is a wider theatrical shot. Copper is framed from
 // above before anyone reaches the loaded span so every falling bay is visible.
 const bridgeShot=!g.city&&lead.x< -155&&lead.y<870&&lead.y>432
 const useStreet=g.street&&g.phase==='play'&&(g.city||(!bridgeShot&&lead.y>435))&&!concert&&!g.study&&depth
 const spray=depth&&g.bridge&&g.bridge.state!=='safe'
 const tags=document.getElementById('routeNames')
 tags.hidden=!useStreet&&!spray
 if(!g.city&&!useStreet)document.getElementById('lensDock').hidden=true
 if(useStreet){
   street(c,w,h,g,lead,actors,t,beat,dt,skin,reduced,stick)
   if(g.clock&&!g.city&&!g.lesson)radar(c,g,w,h)
   return
 }
 const troupe=depth&&!g.study?layer(canvas,w,h):null
 if(!troupe)closeLayer()
 const view=cam.update({lead,actors,width:w,height:h,dt:dt*(g.fast?2.6:1),phase:g.phase,reduced,tour:g.city},depth)
 if(collapse){
   const u=reduced?1:Math.min(1,g.bridge.age/.65)
   const f=u*u*(3-2*u)
   view.x+=(-235-view.x)*f;view.y+=(667-view.y)*f
   view.zoom+=(Math.min(w/460,h/555)-view.zoom)*f
 }
 if(concert){
   const f=reduced?1:Math.min(1,g.concert.time/1.15)
   view.x+=(lead.x-view.x)*f;view.y+=(lead.y+40-view.y)*f
   view.zoom+=(Math.min(w/535,h/500)-view.zoom)*f
 }
 const {x,y,zoom:z}=view
 const sx=a=>(a-x)*z+w*.5, sy=a=>(a-y)*z+h*.5
 const pulse=reduced?0:Math.pow(1-beat%1,2)
 c.save()
 c.translate(w/2-x*z,h/2-y*z)
 c.scale(z,z)
 const opts={x,y,w:w/z,h:h/z,t,beat,reduced,depth,tour:g.city,shift:g.tour?.shift||0,district:g.district}
 drawHarbor(c,opts)
 g.bridge?.paint(c,opts)
 if(lead.y<650 && !final && !lead.arrived && !g.city && !collapse){
   c.fillStyle='#ffe9b12b'
   c.fillRect(-210,60,420,195)
   c.strokeStyle=cream;c.lineWidth=2/z;c.setLineDash([10,10])
   c.beginPath();c.moveTo(-210,60);c.lineTo(-210,255);c.lineTo(210,255);c.lineTo(210,60)
   c.stroke();c.setLineDash([])
 }
 let conductor=lead
 if(lead.arrived){
   // The booked arrival remains at the threshold for timing. Once control
   // passes to the stage, walk her to the reserved conductor's mark.
   const span=Math.hypot(lead.x,lead.y-92)
   const elapsed=(g.t-g.atStage)+(g.showTime||0)
   const u=Math.min(1,elapsed/Math.max(.3,span/100))
   const f=u*u*(3-2*u)
   conductor={...lead,x:lead.x*(1-f),y:lead.y+(92-lead.y)*f,
     stride:lead.stride+f*span/67,speed:600*u*(1-u),dx:u===1?1:-lead.x/Math.max(1,span),dy:(92-lead.y)/Math.max(1,span)}
 }
 const sorted=[...actors,conductor].sort((a,b)=>a.y-b.y)
 for (const a of sorted) {
   if(sx(a.x)<-100 || sx(a.x)>w+100 || sy(a.y)<-25 || sy(a.y)>h+160)continue
   const fan=a.kind==='fan',hero=a===conductor
   if(!fan && !lead.arrived && !g.study&&!collapse&&!concert){
     c.save()
     c.translate(a.x,a.y)
     c.strokeStyle=colors[a.kind];c.lineWidth=hero?3:1.8
     c.beginPath(); c.ellipse(0,0,hero?31:26,hero?12:10,0,0,tau); c.stroke()
     c.globalAlpha=.12+.35*pulse;c.fillStyle=colors[a.kind];c.fill()
     c.restore()
   }
   const real=hero?g.lead:g.actors[a.id-1]
   if(Math.abs(a.dx)>.16)real.turn=a.dx
   const draw=depth?cam.volume.draw:drawPerson
   const pose=g.bridge?.pose(a)
   if(pose){c.save();c.globalAlpha*=pose.alpha;c.translate(pose.x,pose.y);c.rotate(pose.angle);c.translate(-a.x,-a.y)}
   const actor={...a,dt,zoom:z,dx:Math.abs(a.dx)>.02?a.dx:Math.sign(real.turn||1)*.001,scale:fan?(.84+(a.id%5)*.055):1,skin:hero?skin:'street',
     beat,t,walk:collapse||concert||final&&!hero?0:Math.min(1,a.speed/112),playing:!fan&&!collapse&&(!final||hero||a.arrived),
     cheer:playing&&a.arrived||concert&&a.joined||fan&&(a.queued||collapse&&a.joined),reduced}
   if(troupe){
     const feet=pose||a
     contact(c,a.x,a.y,fan?.64:1)
     const faceFront=concert||final||collapse||a.arrived||!a.joined
     if(!pose||pose.alpha>.2)troupe.add({...actor,x:sx(feet.x),y:sy(feet.y),roll:pose?.angle||0,pitch:.19,dx:faceFront?.30:actor.dx,dy:faceFront?1:actor.dy,scale:z*actor.scale*(.7+.3*(pose?.alpha??1)),distance:Math.max(0,h-sy(feet.y))})
   }else draw(c,actor)
   if(pose)c.restore()
 }
 troupe?.end()
 if(depth)drawFront(c,{...opts,replaceCopper:g.bridge && g.bridge.state!=='safe'})
 if(spray){
   const {c:front}=fit(tags)
   front.save()
   front.translate(w/2-x*z,h/2-y*z);front.scale(z,z)
   g.bridge.front(front,opts)
   front.restore()
 }else g.bridge?.front(c,opts)
 c.restore()
 if(!final&&!collapse&&!concert){
   const size=w<650?15:18
   for(const a of g.players){
     if(g.study||a.joined || Math.abs(a.x-lead.x)>660) continue
     const u=sx(a.x),v=sy(a.y-95)-(z<.7?9:0)
     if(u<0||u>w||v<85||v>h)continue
     badge(c,clamp(u,63,w-63),v,names[a.kind]+'  ·  '+instruments[a.kind],colors[a.kind],size)
   }
   if(g.phase==='play' && !g.study && !g.lesson && !g.city){
     if(lead.y>=810 && lead.y<=1260 && (g.mode!=='roam'||lead.dy<=0)){
       const cy=clamp(sy(724),102,h*.5)
       if(lead.x<230)badge(c,clamp(sx(-235),60,w-60),cy,g.bridge?'Weak span':'Narrow bridge',g.bridge?'#ff9c78':gold,size)
       if(lead.x>-200)badge(c,clamp(sx(435),60,w-60),cy,'Wide quay',mint,size)
     } else if(lead.y<810){
       const u=sx(0)
       badge(c,clamp(u,74,w-74),clamp(sy(62),100,h-70),(u<50?'←  ':'')+'MOON SHELL'+(u>w-50?'  →':''),cream,size+2)
     }
   }
   if(!lead.arrived && !g.study){
   const px=sx(lead.x),py=sy(lead.y-88)-pulse*4
   c.save();c.translate(px,py);c.fillStyle=red;c.strokeStyle=cream;c.lineWidth=2
   c.beginPath();c.moveTo(-9,-10);c.lineTo(9,-10);c.lineTo(0,0);c.closePath();c.fill();c.stroke();c.restore()
   }
   if(g.clock && g.phase==='play' && !g.study && !g.lesson && !g.city)radar(c,g,w,h)
 } else if((playing||concert)&&!reduced){
   for(let i=0;i<78;i++){
     c.save()
     c.translate((i*153.73+t*20*Math.sin(i))%w,(i*374.12+t*(65+i%53))%(h+40)-20)
     c.rotate(i+t*(2+i%7))
     c.fillStyle=[gold,red,mint,cream][i%4]
     c.fillRect(-3,-1.5,8,3);c.restore()
   }
 }
 if(!collapse&&!concert&&!final){
    const projection={w,h,sx,sy,beat,reduced,t,z,zoom:z}
    g.guide?.paint(c,projection)
    g.tour?.paint(c,projection)
 }
 if(stick&&!final&&!collapse&&!concert){
   c.save();dot(c,stick.x,stick.y,44,'#10162999');c.strokeStyle=cream;c.lineWidth=2;c.stroke()
   dot(c,stick.x+stick.dx,stick.y+stick.dy,17,cream);c.restore()
 }
}
