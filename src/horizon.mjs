// A pair of cylindrical prints wrapped around the port. The upper plate
// carries starlight and the far shore, the lower one the working waterfront.
const TAU = 2 * Math.PI
const W = 4096, H = 224, units = W / TAU
const moonBearing=.065
const ink = '#182542', gilt = '#ffb43f', paper = '#ffe9b1', mist = '#72e0c0'
const watches = [
  {zenith:'#10162f', high:'#1d355d', low:'#25888d', hill:'#276579', far:'#224566', roof:'#1d3152', edge:'#47768b'},
  {zenith:'#151c39', high:'#354673', low:'#689da8', hill:'#426287', far:'#304666', roof:'#203555', edge:'#547688'},
  {zenith:'#272444', high:'#705378', low:'#ffae73', hill:'#b16a6c', far:'#684664', roof:'#363354', edge:'#bf746c'}
]

function path(c, color, points, width = 0) {
  c.beginPath()
  c.moveTo(points[0], points[1])
  for (let i=2; i<points.length; i+=2) c.lineTo(points[i],points[i+1])
  if (width) {
    c.lineWidth=width
    c.strokeStyle=color
    c.stroke()
  } else {
    c.fillStyle=color
    c.fill()
  }
}

function box(c,color,x,y,w,h) {
  c.fillStyle=color
  c.fillRect(x,y,w,h)
}

function dot(c,color,x,y,r) {
  c.beginPath()
  c.arc(x,y,r,0,TAU)
  c.fillStyle=color
  c.fill()
}

function star(c,color,x,y,r) {
  path(c,color,[x-r*.7,y+1,x-1,y-1,x+1,y-r,x+1.5,y-1,x+r*.64,y-1,x+1,y+1,x-1,y+r,x-1.5,y+1])
}

function air(c, p, shift, random) {
  const dusk = c.createLinearGradient(0,0,0,H)
  dusk.addColorStop(0,p.zenith)
  dusk.addColorStop(.38,p.high)
  dusk.addColorStop(.86,p.low)
  box(c,dusk,0,0,W,H)

  c.globalAlpha = shift ? .38 : .9
  for (let i=0; i<690; i++) {
    const x = random()*W, y = random()*144
    if (i%29===0) star(c,i%2 ? mist : gilt,x,y,4+random()*5)
    else dot(c,i%3 ? '#ffe9b19c' : '#a4e8eeca',x,y,.4+random()**3*1.1)
  }
  // A hooked chain of stars above each coast.
  for (const [x,y,s] of [[287,57,-1],[991,74,1],[1950,64,-1],[2805,63,1],[3350,89,1]]) {
    c.save()
    c.translate(x,y)
    c.scale(s,1)
    const chain=[0,0,23,9,57,-7,67,-32,102,-18,88,0,57,-7]
    path(c,'#89e6d855',chain,1.2)
    for (let i=0;i<12;i+=2) {
      if (i%6===0) star(c,paper,chain[i],chain[i+1],8)
      else dot(c,mist,chain[i],chain[i+1],1.7)
    }
    c.restore()
  }
  c.globalAlpha = 1
  for (let x=15;x<W-265;x+=87+random()*120) {
    const y=54+random()*87
    const cloud=shift===1 ? '#1b254755' : shift===2 ? '#ffc49350' : '#3b8f9d55'
    c.save()
    c.translate(x,y)
    c.scale(.35+random()*.7,.42+random())
    path(c,cloud,[0,0,74,-11,55,-12,212,-24,139,-15,185,-15])
    path(c,cloud,[52,4,244,-18,148,-12])
    c.restore()
    // Consume the same sequence in every watch so weather never moves roofs.
    for (let j=0;j<35;j++) {
      const u=x+random()*165, v=y+random()*85
      if (shift===1) path(c,'#c5f4ff29',[u,v,u+8,v+28],1)
    }
  }
  for (let i=0;i<1900;i++) {
    const x=random()*W,y=random()*H
    box(c,i%3 ? '#b4daed21' : '#09143431',x,y,1+random()*2,.75)
  }
  // Leave an inlet beneath the moon. On a phone its apparent diameter
  // across the skyline is nearly double its width on the wide lens.
  const inlet=x=>Math.min(1,Math.max(0,(170-Math.abs(x-W/2-moonBearing*units))/68))
  for (let x=0;x<W;x+=2) {
    const y=144+27*inlet(x)+10*Math.sin(x*TAU/W*8)+5*Math.cos(x*TAU/W*17)
    box(c,p.hill,x,y,2,H-y)
  }
  // Distant stepped roofs. Keep a low opening towards Moon Shell.
  for (let x=0;x<W;) {
    const w=10+Math.floor(random()*23)
    const y=Math.max(170*inlet(x+w/2),151-random()*39+17*Math.cos(x*TAU/W*10))
    box(c,p.far,x,y,w,H-y)
    if (random()<.42) {
      box(c,p.far,x+3,y-9,w-6,10)
      box(c,p.far,x+w*.5,y-20,1,12)
    }
    if (random()<.56) box(c,'#ffd99588',x+2,y+4,w*.56,2)
    x+=w
  }
}

function derrick(c,x,y,size) {
  c.save()
  c.translate(x,y)
  c.scale(size,Math.abs(size))
  // Triangular jib, stays, pulley, suspended hook and counterweight.
  path(c,ink,[-23,125,-4,-4,5,-4,29,125,19,125,1,22,-14,125])
  path(c,ink,[-13,63,11,41,-6,24,6,12,-2,-12,-45,21],2)
  path(c,ink,[-3,-11,96,-40,93,-32,-43,32,-47,24])
  path(c,'#527680',[-46,24,93,-40,89,-37,-45,26])
  path(c,ink,[-43,22,-6,-34,13,-46,33,-19,95,-41],2)
  path(c,ink,[13,-46,0,1,-6,-33],3)
  box(c,ink,-46,26,19,15)
  box(c,ink,-12,-10,30,20)
  box(c,gilt,3,-7,6,8)
  box(c,paper,11,-7,5,8)
  box(c,ink,89,-35,1.5,54)
  path(c,ink,[86,12,94,12,90,20,94,22,88,25,87,21,90,21])
  dot(c,'#ff7f57',13,-46,2.5)
  c.restore()
}

function beacon(c,x,y) {
  c.save()
  c.translate(x,y)
  path(c,'#ffe9b11c',[-1,-2,-130,-12,-176,20,0,2,140,34,165,5])
  path(c,ink,[-14,104,-7,12,7,12,15,104])
  path(c,'#41697c',[0,12,6,11,13,94,-1,98])
  path(c,ink,[-9,36,9,26,10,36,-10,47,-11,62,11,50,12,62,-11,74])
  path(c,ink,[-15,7,16,7,8,16,-8,16])
  box(c,ink,-10,-9,20,18)
  box(c,paper,-8,-6,16,12)
  box(c,'#fda54a',-2,-6,3,12)
  path(c,ink,[-15,-8,0,-22,15,-8])
  path(c,gilt,[-13,-9,0,-22,11,-12],1.5)
  box(c,ink,-1,-34,2,15)
  dot(c,gilt,0,-34,2)
  c.restore()
}

function glasshouse(c,p,x,y,size) {
  c.save()
  c.translate(x,y)
  c.scale(size,1)
  box(c,ink,-34,-5,68,H-y)
  box(c,p.roof,-32,2,64,11)
  box(c,ink,-1,-60,2,24)
  box(c,ink,-7,-46,14,18)
  box(c,gilt,-5,-44,10,6)
  dot(c,gilt,0,-60,2)
  c.fillStyle=p.edge
  c.beginPath()
  c.arc(0,-5,32,Math.PI,TAU)
  c.fill()
  c.strokeStyle=ink
  c.lineWidth=3
  for (const radius of [9,23,32]) {
    c.beginPath()
    c.ellipse(0,-5,radius,32,0,Math.PI,TAU)
    c.stroke()
  }
  box(c,ink,-29,-19,58,3)
  for(let j=-27;j<30;j+=8) box(c,j<5 ? gilt : paper,j,3,5,8)
  c.restore()
}

function wharf(c,p,shift,random) {
  // North looks towards the glassworks, east into the freight harbour.
  for (const [x,y,s] of [[181,131,1],[510,125,-.75],[1326,124,1],[1861,129,1],
    [2495,147,-.85],[2900,128,1.12],[3120,132,-.88],[3340,112,1],[3910,125,-1]]) {
    derrick(c,x,y,s)
  }
  for (const x of [61,955,2204,3207]) beacon(c,x,101)
  for (const site of [[704,126,1.3],[1570,146,.74],[2300,126,1],[3720,142,1.45]]) {
    glasshouse(c,p,...site)
  }

  for (let x=0;x<W;) {
    const w=24+Math.floor(random()*42)
    const y=144+Math.floor(random()*43)
    const edge=x+Math.floor(w*.72), roof=Math.floor(random()*4)
    box(c,ink,x,y,w,H-y)
    box(c,p.roof,x,y,edge-x,H-y)
    if (roof===0) {
      path(c,ink,[x-2,y,edge-12,y-20,x+w-8,y-17,x+w+1,y])
      path(c,p.roof,[x,y,edge-12,y-20,edge,y])
      path(c,p.edge,[x-2,y,edge-12,y-20,edge+2,y],1.6)
      dot(c,gilt,edge-12,y-6,2)
    } else if (roof===1) {
      box(c,ink,x+3,y-15,w-6,16)
      box(c,p.edge,x+3,y-15,w-6,2)
      box(c,p.roof,x+6,y-26,7,12)
      for (let j=x+7;j<edge;j+=6) box(c,'#ef996c',j,y-10,4,6)
    } else if (roof===2) {
      box(c,ink,edge,y-18,6,18)
      box(c,p.edge,x,y-2,edge-x,2)
    } else {
      path(c,ink,[x,y,x+7,y-12,x+w-7,y-15,x+w,y])
      path(c,p.edge,[x,y,edge,y-2,edge-1,y+1,x,y+1])
      box(c,p.roof,x+6,y-20,5,14)
    }
    for (let row=y+6;row<H-12;row+=13) {
      const lit=shift===2 ? .25 : .65
      for (let j=x+4;j<edge-4;j+=9) {
        const light=random()
        if (light>=lit) {
          box(c,ink,j,row,5,8)
          continue
        }
        box(c,'#ffa3421a',j-2,row-2,9,12)
        box(c,light<.15 ? paper : light<.32 ? '#ffbc5f' : '#ca775d',j,row,5,8)
        box(c,p.roof,j,row+3,5,1)
      }
    }
    x+=w
  }
  const base=c.createLinearGradient(0,H-44,0,H-6)
  base.addColorStop(0,'#18254200')
  base.addColorStop(1,ink)
  box(c,base,0,H-44,W,44)
}

let plates
function bake(shift) {
  // Repaint on a change of watch only. Two plates occupy 7 MiB at any DPR.
  let state=8564
  const random=()=>(state=state*16807%2147483647)/2147483647
  function plate(existing,paint) {
    const canvas=existing || document.createElement('canvas')
    if (!existing) {
      canvas.width=W
      canvas.height=H
    }
    const c=canvas.getContext('2d')
    c.clearRect(0,0,W,H)
    paint(c,watches[shift],shift,random)
    return canvas
  }
  return {shift,air:plate(plates?.air,air),wharf:plate(plates?.wharf,wharf)}
}

function panorama(c,plate,w,bottom,height,center,scale) {
  const width=W*scale
  const left=w/2-center*scale
  let x=((left%width)+width)%width-width
  // Let the viewport clip whole plates. Splitting a fractional source
  // rectangle at the viewport edges can shift the rightmost row of lamps.
  for (;x<w;x+=width) c.drawImage(plate,x,bottom-height,width,height)
}

function moon(c,x,y,r,shift) {
  c.save()
  c.translate(x,y)
  c.scale(r,r)
  c.globalAlpha*=shift===1 ? .46 : shift===2 ? .78 : 1
  const glow=c.createRadialGradient(0,0,.4,0,0,2.5)
  glow.addColorStop(0,'#ffad4970')
  glow.addColorStop(1,'#ffa44700')
  box(c,glow,-2.5,-2.5,5,5)
  const copper=c.createLinearGradient(0,-1,0,1)
  copper.addColorStop(0,'#fff0bb')
  copper.addColorStop(.47,'#ffca5f')
  copper.addColorStop(1,'#f47442')
  c.rotate(-.62)
  c.fillStyle=copper
  c.beginPath()
  const d=.49, inner=.84
  const a=Math.acos((1+d*d-inner*inner)/(2*d))
  const b=Math.acos((1-d*d-inner*inner)/(2*d*inner))
  c.arc(0,0,1,a,-a)
  c.arc(d,0,inner,-b,b,true)
  c.fill()
  c.strokeStyle='#ffe9b192'
  c.lineWidth=.026
  c.beginPath()
  c.arc(0,0,1.11,2.15,4.36)
  c.stroke()
  c.rotate(.62)
  c.scale(.04,.04)
  star(c,paper,11,-6,7)
  star(c,gilt,20,2,3)
  c.restore()
}

export function backdrop(c,lens,env) {
  const {w,horizon,yaw,x,y,focal}=lens
  if (w<=0 || horizon<=0 || focal<=0) return
  const shift=env.shift===1 || env.shift===2 ? env.shift : 0
  if (plates?.shift!==shift) plates=bake(shift)
  const scale=focal/units
  const center=W/2+yaw*units
  const below=horizon+2
  panorama(c,plates.air,w,below,below,center,scale)
  // Keep the copper disk round on the tall, narrower phone lens.
  const moonX=w/2+Math.atan2(Math.sin(moonBearing-yaw),Math.cos(moonBearing-yaw))*focal
  const r=horizon*.155
  if (moonX>-r*3 && moonX<w+r*3) {
    const yFraction=.37+.12*Math.max(0,Math.min(1,1.8-w/focal))
    moon(c,moonX,horizon*yFraction,r,shift)
  }
  // The cranes and rooftops sit on a more local arc. Use the component
  // of camera travel parallel to the skyline for their apparent displacement.
  const travel=x*Math.cos(yaw)+y*Math.sin(yaw)
  const height=Math.min(below,scale*H*1.32)
  panorama(c,plates.wharf,w,below,height,center+units*travel/20000,scale)
}
