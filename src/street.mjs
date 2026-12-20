import {createLens} from './lens.mjs'
import {backdrop} from './horizon.mjs'
import {ground} from './pavement.mjs'
import {blocks,obscured} from './blocks.mjs'
import {landmarks} from './landmarks.mjs'
import {createVolume} from './volume.mjs'
import {districtAt} from './districts.mjs'
import {names,instruments} from './booking.mjs'
const gold='#ffbd4e',paper='#ffe9b1',ink='#101629'
const colors={bass:'#72e0c0',brass:gold,keys:'#e4caff'}
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v))
const lensRig=createLens()
function dot(c,p,size,color){
 c.beginPath();c.ellipse(p.x,p.y,size,size*.31,0,0,2*Math.PI)
 c.strokeStyle=color;c.lineWidth=2;c.stroke()
}
function guide(c,l,g,beat,reduced){
 if(!g.tour?.target||g.tour.showing)return
 const {lead,tour}=g
 const dest=l.project(tour.target.x,tour.target.y)
 if(dest.d>l.near&&dest.d<1000)dot(c,dest,clamp(44*dest.k,17,84),gold)
 let start=lead,skip=65
 const pulse=reduced?0:Math.sin(beat*Math.PI)*3
 for(const point of tour.guide.slice(1)){
   const dx=point.x-start.x,dy=point.y-start.y
   const len=Math.hypot(dx,dy)
   const right=dx*l.right.x+dy*l.right.y
   const ahead=dx*l.forward.x+dy*l.forward.y
   for(;skip<len&&skip<860;skip+=68){
     const f=(skip+pulse)/len
     const p=l.project(start.x+dx*f,start.y+dy*f,1)
     if(p.d<l.near||p.y>l.h-65||p.x<4||p.x>l.w-4||p.k<.3)continue
     const size=clamp(p.k*.9,.62,1.6)
     c.save()
     c.translate(p.x,p.y);c.rotate(Math.atan2(-ahead*.65,right))
     c.scale(size,size)
     c.lineCap=c.lineJoin='round';c.beginPath()
     c.moveTo(-5,-9);c.lineTo(5,0);c.lineTo(-5,9)
     c.strokeStyle=ink;c.lineWidth=7;c.stroke()
     c.strokeStyle=gold;c.lineWidth=3;c.stroke()
     c.restore()
   }
   if(skip>=860)break
   skip-=len
   start=point
 }
}
function cue(c,l,g){
 const {lead,tour}=g
 const {w,h}=l
 const positions=[]
 function flag(p,txt,color,side=0){
    c.font='800 '+(w<660?15:18)+'px Barlow, sans-serif'
    const label=(side<0?'←  ':'')+txt+(side>0?'  →':'')
    const bw=c.measureText(label).width+20
    const x=clamp(p.x,bw*.5+8,w-bw*.5-8)
    let y=clamp(p.y,100,h*.57)
    while(positions.some(q=>Math.abs(q.x-x)<(q.width+bw)*.5+4&&Math.abs(q.y-y)<32))y+=34
    if(y>h*.69)return
    positions.push({x,y,width:bw})
    c.save();c.translate(Math.round(x),Math.round(y))
    c.fillStyle=ink;c.fillRect(-bw/2,-14,bw,28)
    c.fillStyle=color;c.textAlign='center';c.textBaseline='middle'
    c.fillText(label,0,0)
    c.restore()
 }
 const point=tour?.waypoint
 if(point){
   const x=point.x-lead.x,y=point.y-lead.y
   const right=x*l.right.x+y*l.right.y,ahead=x*l.forward.x+y*l.forward.y
   if(Math.hypot(x,y)>70&&(ahead<0||Math.abs(right)>ahead*.83)){
     const side=right<0?-1:1
     const caption=ahead<0 && -ahead>Math.abs(right)?'Behind you':'Route'
     flag({x:side>0?w:0,y:h*.39},caption,gold,side)
   }
 }
 for(const a of g.players){
   if(a.joined||obscured(l,a))continue
   const dist=Math.hypot(a.x-lead.x,a.y-lead.y)
   if(dist>620||dist<65)continue
   const p=l.project(a.x,a.y,94)
   const side=p.x<16?-1:p.x>w-16?1:0
   if(p.d<l.near||p.y>h*.71)continue
   flag(p,names[a.kind]+' · '+instruments[a.kind],colors[a.kind],side)
 }
}
function drawActor(c,l,g,a,p,env,dt,skin){
 const hero=a===env.lead,fan=a.kind==='fan'
 const {beat,t,reduced}=env
 const rel=Math.hypot(a.x-env.lead.x,a.y-env.lead.y)
 const scale=p.k*(fan?(.81+.055*(a.id%5)):1)
 const faceTarget=!hero&&!a.joined&&rel<400
 const dx=faceTarget?(env.lead.x-a.x)/(rel||1):a.dx
 const dy=faceTarget?(env.lead.y-a.y)/(rel||1):a.dy
 c.save()
 if(!hero){
   const cover=clamp((Math.abs(p.x-l.w*.5)-10)/(p.k*30),0,1)
   if(a.joined&&p.d<l.focal/(l.h*.20/78)&&p.y>l.h*.76)c.globalAlpha=.05+.95*cover
   if(p.y>l.h*.96)c.globalAlpha*=clamp(1-(p.y-l.h*.96)/(scale*24),0,1)
   if(!a.joined&&!fan)dot(c,p,25*scale,colors[a.kind])
 }
 g.figures.draw(c,{...a,street:true,dx:dx*l.right.x+dy*l.right.y,dy:-(dx*l.forward.x+dy*l.forward.y),x:p.x,y:p.y,
    walk:Math.min(1,a.speed/112),dt,zoom:p.k,scale,beat,t,reduced,skin:hero?skin:'street',
    cheer:fan&&a.queued,playing:!fan&&!(a.silentUntil>beat)})
 c.restore()
}
export function street(c,w,h,g,lead,actors,t,beat,dt,skin,reduced,stick){
 g.figures??=createVolume({detail:true})
 const l=lensRig.update({lead,w,h,actors,dt,beat,reduced,yaw:g.yaw||0})
 const env={lead,actors,t,beat,reduced,district:g.district||districtAt(lead.x,lead.y),shift:g.tour?.shift||0,chapter:g.mode==='chapter'}
 const queue=[],add=(d,paint)=>queue.push({d,paint})
 // A held shot leaves the frame budget to the band and its rhythm cues.
 // Bake a single plate once the camera stops. Moving shots retain full depth sorting.
 const shot=g.shot??={still:0,valid:false}
 const key=[w,h,l.x,l.y,l.yaw,l.height,env.shift,c.canvas.width].join(',')
 shot.still=key===shot.key?shot.still+1:0
 shot.key=key
 if(!shot.still)shot.valid=false
 const hold=shot.still>2
 function scenery(ctx){
   backdrop(ctx,l,env)
   ground(ctx,l,env)
   blocks(l,env,add)
   landmarks(l,env,add)
 }
 if(hold){
   if(!shot.valid){
     const canvas=shot.canvas??=document.createElement('canvas')
     if(canvas.width!==c.canvas.width||canvas.height!==c.canvas.height){
       canvas.width=c.canvas.width;canvas.height=c.canvas.height
     }
     const plate=canvas.getContext('2d',{alpha:false})
     plate.setTransform(c.getTransform())
     scenery(plate)
     queue.sort((a,b)=>b.d-a.d)
     for(const row of queue){plate.save();row.paint(plate);plate.restore()}
     queue.length=0
     shot.valid=true
   }
   c.drawImage(shot.canvas,0,0,w,h)
 }else scenery(c)
 guide(c,l,g,beat,reduced)
 for(const a of [lead,...actors]){
   const p=l.project(a.x,a.y)
   if(p.d<l.near||p.d>1060||p.x< -50*p.k||p.x>w+50*p.k||p.y-95*p.k>h)continue
   if(a!==lead&&p.d>l.focal/(h*.20/78)&&obscured(l,a))continue
   add(p.d,c=>drawActor(c,l,g,a,p,env,dt,skin))
 }
 queue.sort((a,b)=>b.d-a.d)
 for(const row of queue){c.save();row.paint(c);c.restore()}
 if(env.shift===1&&!reduced){
   c.strokeStyle='#a6ece838';c.lineWidth=1.25;c.beginPath()
   for(let i=0;i<110;i++){
     const x=((i*237.51-t*86)%w+w)%w,y=(i*78.13+t*570)%h
     c.moveTo(x,y);c.lineTo(x-3,y+18)
   }
   c.stroke()
 }
 cue(c,l,g)
 if(stick){
   c.save()
   c.beginPath();c.arc(stick.x,stick.y,44,0,Math.PI*2)
   c.fillStyle='#10162999';c.fill();c.strokeStyle=paper;c.lineWidth=2;c.stroke()
   c.beginPath();c.arc(stick.x+stick.dx,stick.y+stick.dy,17,0,Math.PI*2)
   c.fillStyle=paper;c.fill();c.restore()
 }
}
