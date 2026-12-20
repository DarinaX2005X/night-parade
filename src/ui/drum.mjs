// The one object under the player's hand. It is a drum head seen from above,
// printed in two inks. The coral plate and the petrol plate slide in from the
// sides and meet exactly on the beat. Only then does the moon knocked out of
// both plates show through. The hoop around the head fills with groove.
import {clamp,mix} from './dom.mjs'

const tau=Math.PI*2, INK='#101629'
export const grooves=['Tap','Strut','Swing','Roar']
const hoopInk=['#e8872f','#ffb43f','#f4523f','#72e0c0']
let paper

function emblem() {
  const p=new Path2D()
  p.arc(0,0,1,0,tau)
  // The crescent and its star, wound the other way so they stay open.
  p.moveTo(.16,-.72)
  p.bezierCurveTo(-.5,-.66,-.78,-.1,-.6,.32); p.bezierCurveTo(-.4,.78,.2,.86,.56,.5)
  p.bezierCurveTo(.1,.56,-.2,.28,-.2,-.08); p.bezierCurveTo(-.2,-.38,-.06,-.6,.16,-.72); p.closePath()
  p.moveTo(.36,-.5); p.quadraticCurveTo(.4,-.12,.74,-.06); p.quadraticCurveTo(.4,0,.36,.36)
  p.quadraticCurveTo(.3,0,-.02,-.06); p.quadraticCurveTo(.3,-.12,.36,-.5); p.closePath()
  return p
}
export function createDrum(canvas) {
  // A canvas this small is drawn by the processor, so the first print does not
  // have to wait for the graphics process to start.
  const plain={willReadFrequently:true}, c=canvas.getContext('2d',plain)
  const moon=emblem()
  let w=0,h=0,dpr=1,R=100,cx=0,cy=0,my=0,M=24,travel=60,start=0,sweep=0,base
  let shown=0,kick=0,last=null,struck=-9,burst=[],beatAt=0,tierAt=-9,tier=0,turn=0
  if(!paper) { paper=new Image(); paper.src=new URL('../../art/ui-paper.png',import.meta.url).href; paper.onload=()=>{ if(w) print() } }

  function layout(width,height,round) {
    dpr=Math.min(2,devicePixelRatio||1); w=width; h=height
    canvas.width=w*dpr; canvas.height=h*dpr
    if(round) {
      R=Math.min(w,h)/2-22; cx=w/2; cy=h/2; my=-R*.12; M=R*.33; travel=R*.86
      start=.62*Math.PI; sweep=1.46*Math.PI
    } else {
      R=w*.355; cx=w/2; cy=R+18; my=-R*.5; M=R*.25; travel=R*.66
      start=-Math.PI-.02; sweep=Math.PI+.04
    }
    print()
  }
  // Everything that does not move is printed once.
  function print() {
    base=document.createElement('canvas'); base.width=w*dpr; base.height=h*dpr
    const g=base.getContext('2d',plain); g.scale(dpr,dpr); g.translate(cx,cy)
    g.fillStyle='rgba(8,11,26,.5)'; g.beginPath(); g.arc(6,8,R+2,0,tau); g.fill()
    g.fillStyle=INK; g.beginPath(); g.arc(0,0,R+2,0,tau); g.fill()
    g.lineWidth=R*.1; g.strokeStyle='#304068'; g.beginPath(); g.arc(0,0,R*.93,start,start+sweep); g.stroke()
    const head=R*.845
    g.save(); g.beginPath(); g.arc(0,0,head,0,tau); g.clip()
    g.fillStyle='#fff1cb'; g.fillRect(-R,-R,2*R,2*R)
    g.fillStyle='#f6cf8f'; g.beginPath(); g.moveTo(R,-R*.5); g.lineTo(R*.12,R*.9); g.lineTo(-R*.6,R); g.lineTo(R,R); g.fill()
    g.fillStyle='#fff9e6'; g.beginPath(); g.moveTo(-R,-R*.2); g.lineTo(-R*.2,-R); g.lineTo(R*.1,-R); g.lineTo(-R,R*.2); g.fill()
    if(paper.complete&&paper.naturalWidth) { g.globalCompositeOperation='multiply'; g.fillStyle=g.createPattern(paper,'repeat'); g.fillRect(-R,-R,2*R,2*R) }
    g.restore()
    // Tension rods
    for(let i=0;i<14;i++) {
      const a=i/14*tau+.22
      g.save(); g.rotate(a); g.translate(0,-R)
      g.fillStyle=INK; g.beginPath(); g.moveTo(-7,-6); g.lineTo(7,-7); g.lineTo(6,9); g.lineTo(-6,9); g.fill()
      g.fillStyle='#ffe9b1'; g.beginPath(); g.moveTo(-4,-5); g.lineTo(5,-6); g.lineTo(4,6); g.lineTo(-4,6); g.fill()
      g.fillStyle='#e8872f'; g.beginPath(); g.moveTo(1,-5); g.lineTo(5,-6); g.lineTo(4,6); g.lineTo(1,6); g.fill()
      g.restore()
    }
  }
  function plate(x,color,alpha) {
    if(alpha<=0) return
    c.save(); c.globalCompositeOperation='multiply'; c.globalAlpha=alpha
    c.translate(x,my); c.scale(M,M); c.fillStyle=color; c.fill(moon,'nonzero'); c.restore()
  }
  function knocked(x,color,alpha) {
    c.save(); c.globalCompositeOperation='multiply'; c.globalAlpha=alpha
    c.translate(x,my); c.scale(M,M); c.fillStyle=color; c.fill(moon,'evenodd'); c.restore()
  }
  function draw({beat=0,groove=0,tier:level=0,dt=.016,reduced=false}) {
    if(!w) return
    beatAt=beat
    shown=mix(shown,groove,1-Math.exp(-dt*9))
    kick*=Math.exp(-dt*13)
    turn*=Math.exp(-dt*9)
    if(level!==tier) { if(level>tier) tierAt=beat; tier=level }
    const phase=((beat%1)+1)%1, pulse=Math.exp(-phase*5)
    c.setTransform(dpr,0,0,dpr,0,0); c.clearRect(0,0,w,h)
    const scale=reduced?1:1-kick*.055+pulse*.012
    c.translate(cx,cy); c.scale(scale,scale); c.rotate(reduced?0:turn*.09); c.translate(-cx,-cy)
    c.drawImage(base,0,0,w,h)
    c.translate(cx,cy)

    // Groove, in four lengths with a knife gap between them
    const gap=.045
    c.lineWidth=R*.1
    for(let i=0;i<4;i++) {
      const part=clamp(shown/25-i)
      if(part<=0) break
      const a=start+sweep*i/4+(i?gap:0), b=start+sweep*(i+part)/4-(part===1&&i<3?gap:0)
      c.strokeStyle=hoopInk[i]; c.globalAlpha=i===level?.82+.18*pulse:1
      c.beginPath(); c.arc(0,0,R*.93,a,Math.max(a,b)); c.stroke()
    }
    c.globalAlpha=1

    c.save(); c.beginPath(); c.arc(0,0,R*.845,0,tau); c.clip()
    // Waves travel outward across the skin after a hit
    const since=beat-struck
    if(last&&since<1.1&&!reduced) for(let i=0;i<2;i++) {
      const t=since*1.6-i*.16
      if(t>0&&t<1) { c.strokeStyle=last==='off'?'#304068':i?'#f4523f':'#e8872f'; c.globalAlpha=(1-t)*.75; c.lineWidth=(1-t)*9+1; c.beginPath(); c.arc(0,my,M*1.1+t*R*1.1,0,tau); c.stroke() }
    }
    c.globalAlpha=1
    // The place where the plates have to land
    c.strokeStyle=INK; c.globalAlpha=.32; c.lineWidth=2.4; c.beginPath(); c.arc(0,my,M+3.5,0,tau); c.stroke(); c.globalAlpha=1
    const frozen=last&&since>=0&&since<.2&&!reduced
    if(frozen) { // Hold the print as it was struck, so a miss can be seen
      const slip=last==='perfect'?0:(last==='good'?M*.2:M*.62)
      knocked(-slip,last==='off'?'#7c86e0':'#f4523f',1); knocked(slip,last==='off'?'#304068':'#16777b',1)
    } else if(reduced) {
      knocked(0,'#16777b',.25+.75*pulse); knocked(0,'#f4523f',.25+.75*pulse)
    } else {
      const settle=clamp(1-phase/.2)
      if(settle>0) { knocked(0,'#f4523f',settle); knocked(0,'#16777b',settle) }
      const gone=1-phase, arrive=clamp((phase-.1)/.3)
      knocked(-gone*travel,'#f4523f',arrive); knocked(gone*travel,'#16777b',arrive)
    }
    // The name of the groove
    const bump=reduced?0:Math.exp(-Math.max(0,beat-tierAt)*2.2)
    c.save(); c.translate(0,my+M+R*.2); c.scale(1+bump*.5,1+bump*.5)
    c.font=`${Math.round(R*.19)}px Ranchers, Impact, sans-serif`; c.textAlign='center'; c.textBaseline='middle'
    c.fillStyle='#f4523f'; c.fillText(grooves[level]??grooves[3],1.4,1.6); c.fillStyle=INK; c.fillText(grooves[level]??grooves[3],0,0)
    c.restore(); c.restore()

    // Paper petals thrown off the hoop
    if(!reduced) for(let i=burst.length;i--;) {
      const p=burst[i]; p.t+=dt/p.life
      if(p.t>=1) { burst.splice(i,1); continue }
      const r=R*.98+p.reach*(1-(1-p.t)**3)
      c.save(); c.rotate(p.a); c.translate(0,-r); c.rotate(p.spin*p.t); const s=(1-p.t)*p.size
      c.fillStyle=p.color; c.beginPath(); c.moveTo(0,-s*1.5); c.quadraticCurveTo(s*.2,-s*.2,s*.8,0); c.quadraticCurveTo(s*.2,s*.2,0,s*1.5); c.quadraticCurveTo(-s*.2,s*.2,-s*.8,0); c.quadraticCurveTo(-s*.2,-s*.2,0,-s*1.5); c.fill(); c.restore()
    }
  }
  function hit(quality,level=tier) {
    last=quality; struck=beatAt; kick=1; turn=quality==='off'?1:0
    const n=quality==='perfect'?10+level*3:quality==='good'?5+level:0
    for(let i=0;i<n;i++) burst.push({t:0,a:(i+.5)/n*Math.PI*1.5-Math.PI*.75+Math.random()*.16,life:.32+Math.random()*.24,reach:16+level*4+Math.random()*12,size:5+Math.random()*4+level,spin:Math.random()*2-1,color:['#ffe9b1','#ffb43f','#f4523f','#72e0c0'][i%(2+Math.min(2,level))]})
    if(burst.length>60) burst.splice(0,burst.length-60)
  }
  return {layout,draw,hit}
}
