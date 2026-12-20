// Bellwater cut-paper company. Local coordinates in painted world units, feet at the origin.
// Fixed silhouettes are compiled once. Moving seams, grips and soles use joint coordinates.
const I='#101629', N='#182542', B='#304068', E='#16777b', T='#72e0c0',
  R='#f4523f', W='#ffe9b1', Y='#ffb43f', P='#fff4cf', V='#9360bf', L='#d6aff2'
const complexion=[
  ['#723042','#bb5740','#ff9d5c'], ['#a14738','#eb854b','#ffcc7b'],
  ['#c16a4c','#ffae77','#ffe1a3'], ['#491e34','#953f36','#ed7746']
]
const paths=new Map(), tau=2*Math.PI
const {sin,cos,abs,max,min}=Math
function panel(c,color,d,w=0,ink=I) {
  let path=paths.get(d)
  if(!path) paths.set(d,path=new Path2D(d))
  if(w){ c.lineWidth=w; c.strokeStyle=ink; c.stroke(path) }
  if(color){ c.fillStyle=color; c.fill(path) }
}
function cut(c,color,...pt) {
  c.beginPath()
  c.moveTo(pt[0],pt[1])
  for(let i=2;i<pt.length;i+=2)c.lineTo(pt[i],pt[i+1])
  c.closePath()
  c.fillStyle=color
  c.fill()
}
function dot(c,col,x,y,a,b=a,r=0) {
  c.beginPath()
  c.ellipse(x,y,a,b,r,0,tau)
  c.fillStyle=col
  c.fill()
}
function line(c,col,w,x,y,X,Y) {
  c.beginPath()
  c.moveTo(x,y)
  c.lineTo(X,Y)
  c.lineWidth=w
  c.strokeStyle=col
  c.stroke()
}
function windowRow(c,x,y,w,h) {
  c.fillStyle=P
  for(let i=0;i<4;i++)c.fillRect(x+i*w,y,w*.59,h)
}
function crescent(c,x,y,k,col) {
  c.save()
  c.translate(x,y)
  c.scale(k,k)
  panel(c,col,'M2 -5 C-5 -4 -4 4 3 4 C-6 9 -9 -5 2 -5')
  c.restore()
}

// Weight alternates at half-strides. Shoe and cuff remain independent of shoulder motion.
function leg(c,s,phase,gait,forward,depth,bob,lean,style) {
  const stride=2/Math.PI*Math.asin(cos(phase))*s*gait
  const lift=max(0,-sin(phase)*s)*gait
  const hip=lean+s*3.4, x=s*(5-3.1*forward*gait)+stride*forward*16.75
  const y=-1.1-s*.85-lift*5.6+stride*depth*7.25
  const high=-30+bob
  const knee=(x+hip)/2+1.1+lift*3.8, mid=(high+y)/2-.3
  const dark=s===1, drummer=style==='drum', brass=style==='brass'
  const denim=drummer?'#375494':brass?'#6b3047':B
  const cuff=drummer?Y:brass?W:T
  c.save()
  c.translate(x,y)
  c.rotate(.36*lift)
  panel(c,I,'M-2 -6 H2 L2.5 -3.4 Q8 -3 7 .4 L.4 1 -1 .2 -2.8 .7 Z',.75)
  panel(c,dark?'#bd5941':brass?Y:W,'M1 -3 Q6 -3 6.3 -.6 L2 -.3Z')
  panel(c,dark?B:T,'M-2 -.1 L6 -.5 6.5 .3 -2 .8Z')
  c.restore()
  cut(c,I,hip-5,high-3,hip+5.8,high-2,knee+4,mid,x+3,y-3,x-3.2,y-2.4,
    knee-4.5,mid+1,knee-3.7,mid-2)
  cut(c,dark?N:denim,hip-4.1,high-2,hip+4.8,high,knee+3.4,mid-1,knee-1,mid+1,
    knee+2.8,mid,x+2.4,y-5,x-2.7,y-4,knee-3.4,mid)
  cut(c,dark?B:brass?R:'#6288bf',hip-3.9,high,knee-3.5,mid,x-2.6,y-4,
    knee-1.9,mid,knee+1,mid-2,knee-2,mid-2)
  if(drummer||brass) {
    line(c,dark?'#a76247':cuff,.65,hip-2.7,high,knee-2.3,mid)
    line(c,dark?'#a76247':cuff,.65,knee-2.3,mid,x-1.7,y-5)
  }
  cut(c,dark?B:cuff,x-3,y-6,x+2.6,y-6.8,x+2.8,y-5,x-3,y-4)
}

// Heads face three quarters to retain eye contact while traveling upstage.
function head(c,kind,skin,nod,stage,flutter,time) {
  const [a,b,h]=skin, drum=kind==='drum', bass=kind==='bass', horn=kind==='brass'
  c.save()
  c.translate(drum?.5:bass?-2:0,-56.8)
  c.rotate(nod)
  if(drum) {
    panel(c,I,'M-7 -4 C-15 -4 -16 4 -12 5 C-14 10 -8 12 -6 9 C-4 12 0 9 0 5 L3 -5Z',1)
    panel(c,'#512340','M-12 -2 Q-16 2 -11 4 Q-12 1 -9 1 Q-10 7 -5 5 Q-9 4 -6 0Z')
    panel(c,'#ae493e','M-13 4 Q-15 9 -9 9 Q-14 8 -12 5 M-13 -2 Q-17 2 -13 4 Q-15 1 -13 -2')
  } else if(horn) {
    panel(c,I,'M2 -5 Q-10 -10 -10 2 L-5 9 Q-13 13 -14 7 Q-13 4 -16 5 Q-18 14 -9 15 Q-1 15 -1 3Z')
    panel(c,'#b03444','M-9 -2 Q-13 0 -11 6 Q-9 11 -14 12 Q-7 13 -8 6 L-6 -2Z')
  } else if(bass) panel(c,I,'M-7 -5 Q-10 0 -6 6 L-3 4 4 -3Z')
  else panel(c,'#cfccbc','M-6 -6 Q-10 0 -6 6 L-2 6 4 -4Z',1)
  panel(c,a,'M-5 -5 L4 -6 6 1 5 5 1.5 7 -2 5 -5 1Z',1.5)
  panel(c,b,'M-2 -4 L4.8 -4 5.3 -.6 7.4 1.4 5.6 2 5 5 2 6.3 -.9 4 -1.8 .5Z')
  panel(c,h,'M-1 1 L3 .5 1 2.6Z M4 -1 L7.4 1.4 5.2 1.5Z M2 6.2 L5 4 4.8 5.3 Z')
  panel(c,a,'M3 -.8 L5.2 1.6 3.7 2Z M-1.5 -.8 L3 -1.3 0 .2Z')
  dot(c,b,-4,.8,1.65,2,-.55)
  line(c,a,.65,-4.7,0,-3.8,1.3)
  if(!bass&&!horn&&!drum) {
    panel(c,'#ebe0be','M-5 2 Q-3 5 1 3 Q4 1 6 2 Q7 3 8 4 L5 4 6 6 1 10 -3 8 -6 5Z',.9)
    cut(c,'#a79c9c',-5,3,0,5,-1,6,3,5,0,9,-4,6)
    panel(c,I,'M1 4 L6 4 Q4 6 1 4')
  } else if(bass) {
    panel(c,I,'M-6 2 L0 5 Q4 8 6 4 L5 8 2 9 -3 7Z M2 3 Q4 1 6 2 L7 4 4 3.4 2 4Z')
  } else if(drum) {
    panel(c,I,'M.4 2.7 Q3 3.3 5.5 2.3 Q4.2 5.9 .4 2.7')
    panel(c,P,'M1.4 3 Q3.8 3.5 5.5 2.3 Q4 4.5 1.4 3')
    panel(c,'#ff6a5b','M2 4.1 L5 3.5 Q4 5 2 4.1')
  } else dot(c,'#a32640',5,3,1.1,.9)
  panel(c,I,'M-1.8 -1.6 Q-.6 -3 3 -2.2 L2.5 -1.8 Q0 -2 -1.8 -1.6')
  if((time%4.4)<.09 || horn) panel(c,I,'M-1 -.7 Q1.3 0 3 -.9 Q2 1 -1 -.7')
  else {
    panel(c,P,'M-.6 -.2 Q1 -1.4 3 -.6 Q2.2 .75 -.6 -.2')
    dot(c,I,2,-.5,.64,.84)
    panel(c,I,'M-1.6 -1 L.1 -.95 Q2 -1.4 3.2 -.7 Q.4 -.9 .1 -.25Z')
  }
  if(drum||horn) {
    dot(c,Y,-3.8,3,.9,.9)
    dot(c,Y,-3.8,5.1,1.55,2.1)
    dot(c,I,-3.8,5.1,1,1.5)
    dot(c,P,-4.5,3.4,.5)
  }
  if(drum) cap(c,stage,flutter)
  else if(horn) {
    panel(c,I,'M-8 2 Q-12 -9 -3 -10 Q6 -11 7 -5 L6 -3 2 -5 -3 -.5 -4 -3Z',.9)
    panel(c,'#8d2b42','M-9 0 Q-12 -11 2 -10 L6 -7 Q0 -9 -4 -5 L0 -6Z')
    panel(c,R,'M-9 -3 Q-6 -10 2 -8 Q-4 -8 -9 -3')
    panel(c,Y,'M-10 -5 Q-2 -11 6 -6 L7 -5 Q-2 -8 -10 -2Z')
    dot(c,T,-7,-5,1.45)
  } else if(bass) {
    panel(c,'#cc5340','M-8 -1 Q-10 -11 -2 -11 Q5 -11 6 -4Z',1.3)
    panel(c,Y,'M-7 -6 Q-6 -12 0 -10 Q-5 -10 -7 -6')
    panel(c,R,'M-9 -3 L5 -6 7 -3 -8 .3Z',.8)
    windowRow(c,-7,-2.6,1,.9)
    line(c,I,.55,-4,-.6,.8,-.4)
    dot(c,I,1,-.1,2)
    dot(c,T,1,-.1,1.5)
    cut(c,I,0,1,2,-1,2,1)
  } else {
    panel(c,'#e1daba','M-7 0 Q-10 -5 -7 -7 L-9 -10 -5 -9 Q-3 -12 2 -10 Q10 -11 6 -5 L0 -4 -3 -1 -4 -4Z',1.2)
    panel(c,P,'M-8 -10 L-4 -7 Q6 -12 7 -9 Q2 -13 -4 -9Z')
    panel(c,'#a499a1','M-6 -1 L-7 -6 Q-4 -4 2 -6 L-3 -2 -4 -4Z')
    line(c,I,.7,-4,-.7,5,.1)
    dot(c,I,1,-.3,2.45)
    dot(c,'#504774',1,-.3,1.8)
    line(c,T,.62,.2,.4,1.4,-1.3)
    dot(c,I,5.6,-.5,1.4,2)
  }
  c.restore()
}

function cap(c,stage,flutter) {
  c.save()
  c.translate(-5,-7)
  c.rotate(flutter*.11)
  if(stage) {
    panel(c,Y,'M0 5 Q-23 3 -24 -9 L-16 -6 -19 -15 -10 -11 -8 -18 0 -12Z',1.5)
    panel(c,W,'M0 4 Q-14 -14 -8 -18 Q-2 -19 0 -8 L1 -14 Q9 -11 0 4Z')
    panel(c,P,'M0 4 L-19 -14 Q-11 -17 -7 -9 L-6 -3 -12 -8Z M0 4 Q-15 5 -23 -8 L-13 -4 -15 -8Z')
    panel(c,'#d88137','M0 4 L-11 -8 -9 -3 -21 -7Z M0 4 L-6 -14 -2 -9Z')
    crescent(c,-11,-7,1.12,I)
    panel(c,null,'M-2 0 L-8 -15 M-1 0 L1 -10 M-13 -6 L-19 -10 M-10 0 L-17 -3',.35,'#cc6d39')
  } else {
    panel(c,W,'M0 3 Q-10 -10 -21 -7 L-18 -10 -22 -10 Q-16 -17 -9 -13 L-6 -9 -7 -13 Q1 -10 0 3Z',1.5)
    panel(c,P,'M-1 -5 Q-7 -14 -19 -11 L-14 -14 -9 -12 -6 -9 -7 -12Z')
    panel(c,'#ec9e4d','M1 3 Q-7 -12 -17 -9 Q-8 -10 0 4 M-13 -8 L-18 -7 -11 -6Z')
    panel(c,null,'M-17 -11 L-14 -11 M-13 -11 L-10 -12 M-8 -9 L-8 -11 M-6 -8 L-5 -10 M-4 -6 L-3 -9',.34,'#ec9e4d')
  }
  c.restore()
  panel(c,stage?I:R,'M-8 -1 L-11 -8 Q-7 -13 5 -12 L7 -5 2 -3Z',1.6)
  panel(c,stage?'#7d3150':'#af273a','M-10 -8 L-3 -7 2 -11 3 -5 -8 -.5Z')
  panel(c,stage?Y:'#ff8c55','M-11 -8 Q-7 -13 5 -12 L6 -10 Q1 -12 -11 -8')
  panel(c,null,'M-9 -7 L-8 -7 M-7 -7 L-6 -7 M-5 -7 L-4 -7 M-3 -7 L-2 -7 M-1 -7 L0 -7',.33,Y)
  panel(c,I,'M-6 -3 Q4 -6 10 -4 Q7 -1 1 -2 L-4 .2Z')
  panel(c,Y,'M-8 -3 L6 -6 6 -5 -8 -1Z M0 -2 Q7 -2 10 -4 Q8 -1 0 -2')
  if(stage) crescent(c,3,-9,.86,W)
  else {
    dot(c,Y,3.2,-7.5,2.1)
    crescent(c,3.7,-7.5,.29,I)
  }
  dot(c,Y,-7,-4.5,1.65)
  dot(c,P,-7.5,-5,.7)
}
function sleeve(c,base,shade,trim,sx,sy,ex,ey,x,y,bell=false) {
  line(c,I,8.6,sx,sy,ex,ey)
  line(c,shade,7.4,sx,sy,ex,ey)
  line(c,base,4.6,sx-1,sy-1,ex-1,ey-.5)
  cut(c,trim,sx-2,sy-2,sx-4,sy+1,ex-3,ey,ex-2,ey-2)
  c.save()
  c.translate(ex,ey)
  c.rotate(Math.atan2(y-ey,x-ex))
  const d=Math.hypot(y-ey,x-ex)
  c.scale(d/11,1)
  dot(c,shade,0,0,3.55)
  if(bell){
    panel(c,base,'M-2 -3 L4 -4 8 -6 Q11 -2 9 6 L2 4 -3 3Z',1.4)
    panel(c,shade,'M-3 0 L9 4 9 6 -3 3Z M4 -4 L8 -6 8 -3Z')
    cut(c,trim,5,-4,6,-5,7,5,6,5)
    panel(c,null,'M-2 -2 L3 -3 M1 -1.6 L4 -2.3 M3 3 L6 4 M1 3 L2 3.4',.3,trim)
  } else {
    panel(c,base,'M-2 -3 L10 -2.5 10 2 -2 3.8Z',.9)
    panel(c,shade,'M-3 1 L2 -1 0 1 10 0 10 2.3 -1 3.6Z')
    cut(c,trim,6,-2.7,8,-2.6,8,2.7,6,3.2)
    line(c,trim,.6,4.5,-2.7,4.7,2.6)
    dot(c,P,7,-1,.52)
    panel(c,null,'M-1 -2 L3.4 -2 M0 -1.3 L2 -1.4 M4 .5 L2 1',.3,trim)
  }
  c.restore()
}
function grip(c,skin,x,y,angle=0) {
  c.save()
  c.translate(x,y)
  c.rotate(angle)
  panel(c,skin[1],'M-2 -1 L.6 -2 2 -1.8 2.6 .5 .4 2 -2 1.6Z',1.1)
  panel(c,skin[2],'M-2 -1 L1 -2 2 -.8 -.8 -.5 .6 .5 -1 -.1Z M2 0 L2 1 0 1Z')
  c.restore()
}

function drum(c,skin,stage,beat,sway) {
  const accent=stage?P:Y
  // Far hand and its stick clear the rim, even at maximum rebound.
  const lift=1-cos((beat-.5)*tau)
  const wristY=-41-lift
  sleeve(c,R,'#922139',accent,5,-46,14,-39,20,wristY)
  panel(c,I,'M-2 -36 Q8 -43 23 -38 L24 -24 Q13 -16 -1 -21Z',1.6)
  panel(c,stage?'#6f223f':E,'M-1 -34 Q9 -31 23 -36 L23 -25 Q16 -20 0 -22Z')
  panel(c,stage?'#411937':'#16445a','M-1 -34 L7 -33 9 -22 0 -22Z')
  panel(c,Y,'M-2 -24 Q9 -21 24 -28 L24 -24 Q11 -17 -2 -22Z')
  panel(c,P,'M-2 -24 Q9 -21 24 -28 Q12 -20 -2 -24')
  panel(c,null,'M2 -22 L4 -21.8 M6 -21.8 L7 -21.8 M10 -22 L12 -22.2 M17 -23 L19 -23.7 M21 -24 L23 -25',.32,'#b84535')
  panel(c,Y,'M0 -33 L4 -24 6 -33 9 -24 5 -30 4 -23Z M19 -35 L21 -28 22 -36 23 -36 21 -25Z')
  crescent(c,14,-28,.94,accent)
  windowRow(c,13,-29,1.36,1.9)
  if(stage) {
    panel(c,Y,'M-1 -21 L3 -17 7 -20 12 -16 17 -21 20 -19 23 -23 17 -22 8 -20Z')
    for(let i=0;i<3;i++) {
      const x=[3,12,20][i], y=[-17.5,-16.6,-19.5][i], tug=sin(i+sway)*.9
      line(c,Y,.5,x,y,x+tug,y+1.95)
      dot(c,P,x+tug,y+1.95,.8)
    }
  }
  dot(c,Y,11,-36,13,4.6,-.1)
  dot(c,I,11,-37,12.9,4.2,-.1)
  dot(c,W,11,-37,12,3.45,-.1)
  dot(c,P,14,-37.6,8.3,2.8,-.12)
  panel(c,null,'M4 -36 Q7 -35 10 -36 M6 -36.8 L8 -37 M14 -37 L17 -37.5 M15 -38 L16 -38.2',.4,'#ebb671')
  for(let i=0;i<5;i++)dot(c,P,.3+5.5*i,-31.8-i*i*.2,.67)
  line(c,I,1.8,22,wristY-1,14,-37-lift*4)
  line(c,Y,1.1,22,wristY-1,14,-37-lift*4)
  dot(c,R,14,-37-lift*4,1.15)
  grip(c,skin,20,wristY,-1.1)
  const high=1-cos(beat*tau), x=-2.7+high*.72, y=-36.4-high*2
  sleeve(c,R,'#b52737',accent,-7,-46,-14,-34+high*.5,x,y)
  line(c,I,1.9,x-3,y+.5,8,-36-high*6)
  line(c,Y,1.05,x-3,y+.5,8,-36-high*6)
  dot(c,'#c63531',8,-36-high*6,1.3)
  dot(c,W,7.6,-36.4-high*6,.55)
  grip(c,skin,x,y,-.3)
  if(stage) {
    panel(c,Y,'M-5 -51 Q-13 -52 -15 -46 L-8 -45Z',1.2)
    for(let i=0;i<6;i++)line(c,i%2?P:Y,.87,-14+i,-46,-15+i,-41-i*.2)
  }
}

function bass(c,skin,beat) {
  const pick=sin(beat*tau), stop=sin(beat*Math.PI*.5)*3
  c.save()
  c.translate(10,-6)
  c.rotate(.11+.018*pick)
  sleeve(c,E,'#124658',T,-10,-39,8,-37,1,-45+stop)
  panel(c,'#923233','M-3 -40 Q-14 -38 -10 -30 Q-7 -26 -10 -22 C-19 -14 -16 2 0 1 C15 2 15 -13 9 -22 Q6 -25 10 -30 Q13 -39 3 -40Z',2)
  panel(c,'#d76432','M-1 -40 Q-11 -38 -7 -30 Q-4 -26 -8 -21 C-16 -10 -10 1 1 0 C15 0 15 -14 8 -21 Q4 -25 9 -30 Q13 -39 3 -40Z',.7)
  panel(c,Y,'M2 -40 Q13 -38 8 -30 L6 -28 Q9 -37 2 -38Z M8 -21 Q20 -5 2 0 Q15 -6 8 -21 M-9 -16 Q-14 -6 -3 -3 Q-12 -7 -9 -16')
  panel(c,'#ad3e2e','M0 -29 Q-3 -22 -3 -18 Q-6 -10 -1 -4 L5 -4 3 -24Z')
  panel(c,null,'M-9 -34 Q-5 -41 1 -39 M6 -24 Q5 -21 8 -19 Q13 -12 9 -7 M-8 -6 Q-7 -3 -2 -2',.46,W)
  panel(c,null,'M-6 -32 Q-5 -30 -5 -28 M-5 -35 Q-3 -29 -5 -22 M6 -37 Q8 -34 5 -29 M6 -34 L5 -32 M-7 -8 Q-6 -6 -4 -5 M-8 -12 Q-8 -8 -5 -6 M8 -16 Q10 -13 9 -11',.36,Y)
  panel(c,I,'M-1.2 -59 L1.2 -59 2.2 -23 -2.2 -23Z M-2 -1 L-3 -12 3 -12 2 -1Z')
  panel(c,Y,'M-3 -57 Q-7 -65 0 -65 Q4 -64 3 -58 L2 -55 -1 -55Z',1.4)
  dot(c,I,-.5,-62,1.6)
  dot(c,W,0,-62,.7)
  for(let i=0;i<4;i++)dot(c,W,i%2?-3:3,-59+i*1.35,1)
  cut(c,W,-4,-17,4,-17,3,-15,-3,-15)
  for(let s=-1;s<2;s+=2) {
    line(c,W,.37,s*.75,-57,s*1.6,-10)
    dot(c,I,s*6,-17,1,3.6,.26*s)
    dot(c,I,s*7,-20,1)
    dot(c,I,s*5,-14,1)
  }
  grip(c,skin,.2,-45+stop,2.8)
  for(let i=0;i<3;i++)line(c,skin[2],.65,-1.6,-46+stop+i,1,-45.5+stop+i)
  c.restore()
  sleeve(c,E,'#124658',T,-7,-46,-10,-29,10+pick,-31)
  grip(c,skin,10+pick,-31,.5)
  line(c,skin[2],.84,11+pick,-32,13,-29+pick)
}

function trumpet(c,skin,beat) {
  const air=sin(beat*Math.PI), finger=sin(beat*tau*2)
  c.save()
  c.translate(5.2,-53.8)
  c.rotate(-.1-air*.094)
  sleeve(c,Y,'#b1482d',W,0,9,11,15,15,2,true)
  grip(c,skin,15,2)
  panel(c,null,'M3 0 H18 C24 0 22 7 19 7 H7 C3 7 4 2 7 2 H23',3)
  panel(c,null,'M3 0 H18 C24 0 22 7 19 7 H7 C3 7 4 2 7 2 H23',1.6,Y)
  panel(c,Y,'M0 -.8 H3 V-.3 H17 Q25 -1 28 -6 L29 8 Q23 3 17 2 H3 V1 H0Z',.8)
  panel(c,P,'M2 0 L17 0 Q26 -2 28 -6 L28 -3 19 1Z')
  panel(c,null,'M22 2 L24 2.3 M25 3 L26 4 M20 1.4 L22 1.4 M24 .5 L26 .6',.35,'#aa452c')
  dot(c,I,28,1,3.6,7.6,-.1)
  dot(c,Y,28,1,3.1,7.25,-.1)
  dot(c,'#ae442e',28,1,2.25,6,-.1)
  dot(c,I,27.5,1.5,1.3,3.8,-.1)
  for(let i=0;i<3;i++){
    const x=9+i*2.4, y=-3+(i===1?finger:-finger)*.75
    line(c,I,1.8,x,y,x,5)
    line(c,W,.9,x,y,x,5)
    line(c,P,.95,x-.6,y,x+.6,y)
  }
  sleeve(c,Y,'#c45336',P,-12,8,-5,16,10,.7,true)
  grip(c,skin,10,.7,-.7)
  for(let i=0;i<3;i++){
    const x=9+i*2.4, y=-2.9+(i===1?finger:-finger)*.75
    line(c,skin[1],1.45,8+i*1.4,0,x-.6,y-.4)
    line(c,skin[2],.75,8+i*1.4,-.45,x-.6,y-.4)
    line(c,skin[2],.95,x-.6,y-.4,x+.3,y-.1)
  }
  c.restore()
}

function accordion(c,skin,beat) {
  const width=13+4.6*sin(beat*Math.PI*.5), left=9-width
  c.save()
  c.translate(0,-36)
  c.rotate(.08)
  const fingerY=3.8*cos(beat*Math.PI)
  sleeve(c,V,'#513761',L,5,-9,21,-4,15,fingerY)
  cut(c,I,left,-8,14,-8,14,9,left,9)
  for(let i=0;i<8;i++) {
    const x=left+i*width/8
    cut(c,i%2?'#c85160':'#fd9b65',x,-8,x+width/11,-7,x+width/11,8,x,9)
    line(c,W,.6,x,-7,x+.4,-5)
  }
  c.save()
  c.translate(left,0)
  panel(c,V,'M-7 -10 H0 V10 H-7Z',1.5)
  panel(c,L,'M-6 -9 H-1 L-1 -7 H-6Z M-6 9 V6 H-1 V9Z')
  panel(c,P,'M-5 -5 L-4 -6 -3 -5 -4 -4Z M-5 4 L-4 3 -3 4 -4 5Z')
  for(let i=-2;i<=2;i++)dot(c,P,-2,i*2,.7)
  c.restore()
  panel(c,'#663e74','M8 -10 H17 V10 H8Z',1.4)
  c.fillStyle=W
  c.fillRect(9,-9,5.7,17.8)
  for(let i=0;i<11;i++) {
    c.fillStyle=I
    c.fillRect(9,-8+i*1.58,i%4?3:5.7,i%4?.92:.32)
  }
  grip(c,skin,15,fingerY,2.8)
  for(let i=0;i<3;i++)line(c,skin[2],.65,15,fingerY+i-1,12,fingerY+i*1.55-1.8)
  sleeve(c,V,'#43325d',L,-8,-9,left-10,5,left-4,-.2)
  grip(c,skin,left-4,-.2,-.6)
  c.restore()
}
function tails(c,kind,stage,breeze) {
  if(stage) {
    cut(c,I,-9,-46,-26+breeze,-15,-18+breeze,-12,-10+breeze,-18,-7+breeze,-10,1,-16,2,-41)
    cut(c,'#9c2435',-8,-45,-25+breeze,-16,-18+breeze,-13,-7,-27,-7+breeze,-11,1,-18,1,-40)
    cut(c,R,-8,-44,-25+breeze,-16,-18+breeze,-19,-8,-30)
    cut(c,Y,-9,-43,-24+breeze,-16,-18+breeze,-14,-22+breeze,-17)
    crescent(c,-15+breeze,-21,.6,W)
  } else if(kind==='bass') {
    cut(c,I,-9,-46,-19+breeze,-17,-5,-19,4,-26,9,-17,11,-34,5,-49)
    cut(c,E,-8,-46,-18+breeze,-18,-6,-20,2,-30,5,-48)
    cut(c,T,-8,-44,-17+breeze,-18,-13+breeze,-21)
  } else if(kind==='brass') {
    cut(c,R,-3,-49,-19+breeze,-51,-27+breeze,-45,-22+breeze,-45,-24+breeze,-42,-12,-46)
    cut(c,Y,-7,-49,-19+breeze,-51,-26+breeze,-46,-17+breeze,-49)
  } else if(kind==='keys') {
    panel(c,V,'M-9 -42 L-15 -20 3 -22 12 -20 7 -44Z',1.2)
    for(let i=-3;i<3;i++)cut(c,'#532d61',i*2.4,-36,i*4,-21,i*4+2.6,-21)
  } else {
    cut(c,W,-4,-49,-18+breeze,-43,-24+breeze,-36,-19+breeze,-37,-18+breeze,-34,-12,-41)
    cut(c,Y,-4,-49,-18+breeze,-43,-24+breeze,-36,-15,-42)
  }
}

function coat(c,kind,skin,stage) {
  const base=kind==='drum'?R:kind==='bass'?E:kind==='brass'?Y:V
  const dark=kind==='drum'?'#ab2037':kind==='bass'?'#104159':kind==='brass'?'#b84732':'#53386f'
  panel(c,base,'M-11 -46 L-3 -51 5 -50 10 -43 7 -30 0 -28 -9 -30 -8 -39Z',2)
  panel(c,dark,'M-10 -44 L-3 -38 2 -39 -5 -34 4 -32 -9 -30 -7 -40Z')
  panel(c,skin[0],'M-4 -55 L3 -52 3 -48 0 -44 -5 -49Z',1)
  panel(c,W,'M-4 -51 L1 -47 4 -50 6 -49 1 -39 -6 -49Z')
  panel(c,I,'M-6 -49 L1 -44 5 -49 2 -42 -2 -43Z')
  panel(c,stage?P:Y,'M-8 -32 L5 -34 6 -32 -9 -30Z M-9 -46 L-6 -50 -4 -48Z')
  if(kind==='drum') {
    panel(c,'#762634','M-8 -48 L-5 -49 10 -37 6 -34Z',.7)
    panel(c,Y,'M-7 -48 L8 -37 7 -36Z')
    dot(c,W,-1,-42,1.1)
  }
}

const uniforms=[
  [E,T],[B,'#ee9658'],['#a56652',W],['#65629d',L],['#d58146',N],['#395d80',T],['#873955','#efa95a'],['#46877e',W]
]
function listener(c,id,beat,walk,phase,cheer,lean,bob,dx,dy) {
  const role=id%8, [coat,accent]=uniforms[role], skin=complexion[(id+Math.floor(id/8))%4]
  const tip=sin(phase)*walk, sway=sin(beat*Math.PI+id)
  for(let side=1;side>=-1;side-=2) {
    const step=2/Math.PI*Math.asin(cos(phase))*walk*side, lift=max(0,-side*tip)
    const x=side*(4.6-2*dx*walk)+15*step*dx, y=-2-side-5*lift+step*dy*6
    const knee=(x+side*3+lean)*.5+4*lift
    cut(c,I,x-2.7,y,x+3.2,y,knee+4,-13,side*3+lean+5,-28+bob,side*3+lean-5,-28+bob,knee-4,-12)
    cut(c,side===1?N:B,x-2,y-2,x+2.5,y-2,knee+3.3,-13,side*3+lean+4,-28+bob,side*3+lean-4,-28+bob,knee-3,-12)
    line(c,side===1?B:accent,2.6,x-1,y,x+5,y)
  }
  c.translate(lean,-28+bob)
  c.rotate(.04*sway)
  function arm(s) {
    const high=cheer && (s===-1||role%2===0)
    const x=high?s*(16+sway*4):s*(8-9*walk*cos(phase)), y=high?-34+sway*5:4+3*tip*s
    const ex=high?s*13:(s*10+x)*.55-2,ey=high?-22:-3
    line(c,I,6,s*6,-12,ex,ey)
    line(c,I,6,ex,ey,x,y)
    line(c,coat,4,s*6,-12,ex,ey)
    line(c,coat,4,ex,ey,x,y)
    dot(c,skin[1],x,y,2.6)
    if(high) line(c,W,1.6,x-s,y+1,x+s,y+1)
  }
  arm(1)
  if(role%3===0)panel(c,coat,'M-6 -8 L-12 13 10 11 4 -12Z',1.8)
  panel(c,coat,'M-9 -12 L-2 -17 6 -15 10 2 -8 3Z',1.6)
  panel(c,accent,'M-6 -15 L4 -16 8 -11 1 -13 -4 -5Z')
  if(role===2||role===7)panel(c,W,'M-4 -8 L5 -10 9 6 -5 7Z')
  if(role===5)windowRow(c,0,-8,2,5)
  if(role===1||role===6)dot(c,I,-7,-18,5,7)
  panel(c,skin[1],'M-6 -24 L5 -26 6 -21 8 -19 6 -18 4 -14 -3 -16 -6 -19Z',1.7)
  panel(c,skin[2],'M-1 -20 L4 -20 1 -18Z M4 -22 L8 -19 5 -19Z')
  dot(c,I,3,-21,.84)
  panel(c,role===7?'#d1bfad':I,'M-6 -18 Q-11 -28 0 -29 Q6 -29 7 -24 L1 -23 -4 -19Z')
  if(role===0||role===4) {
    panel(c,accent,'M-9 -22 Q-7 -35 3 -31 L6 -26 11 -24Z',1.4)
    line(c,Y,1,-7,-24,4,-26)
  } else if(role===1||role===5) {
    dot(c,accent,-2,-30,4)
    line(c,accent,2.8,-7,-23,5,-26)
  } else if(role===3||role===7) {
    panel(c,accent,'M-10 -24 L-8 -30 4 -32 7 -26 13 -26 9 -24 -12 -22Z',1.4)
  } else {
    dot(c,I,-4,-26,6)
    dot(c,accent,-4,-18,1.7)
  }
  arm(-1)
}

export function drawPerson(c,p) {
  const {x,y,kind,id=0,scale=1,skin='street',dx=0,dy=-1,reduced=false,playing=true,cheer=false}=p
  const fan=kind==='fan', stage=kind==='drum'&&skin==='stage'
  const walk=(p.walk||0)*(reduced?.4:1), phase=(p.stride||0)*tau
  const t=reduced?1:(p.t||0), beat=reduced?.16:(p.beat||0)
  const music=playing?beat:.12+.03*sin(t*2), pulse=sin(music*tau)
  const w=scale*(fan?.81+(id%3)*.025:1)
  c.save()
  c.translate(x,y)
  c.scale(dx<0?-w:w,w)
  c.lineCap='round'
  c.lineJoin='round'
  dot(c,'rgba(6,11,32,.43)',-2,-.5,fan?13:19,fan?4:5.5)
  const bob=walk*(cos(phase*2)-.45)*1.2+(playing?.75:.28)*cos(music*tau)+.35*sin(t*3)
  const lean=walk*(abs(dx)*2.6+cos(phase)*1.35)+sin(music*Math.PI)*.84
  if(fan) {
    listener(c,id,beat,walk,phase,cheer,lean,bob,abs(dx),dy)
    c.restore()
    return
  }
  const face=complexion[kind==='bass'?1:kind==='brass'?3:kind==='keys'?2:0]
  const breeze=walk*(2.7*sin(phase-.8)-2)+sin(t*4)
  for(const side of [1,-1])leg(c,side,phase,walk,abs(dx),dy,bob,lean,kind)
  c.translate(lean,-30+bob)
  // Four independent answers to a cheering room, anchored at the belt.
  const answer=cheer&&playing&&!reduced ? sin(beat*Math.PI*.5) : 0
  const flourish=kind==='bass'?.09:kind==='brass'?-.12:kind==='keys'?.085:-.06
  c.rotate(walk*abs(dx)*.075+.026*pulse+(kind==='bass'?-.055:kind==='brass'?-.045:0)+answer*flourish)
  c.translate(0,30)
  tails(c,kind,stage,breeze)
  coat(c,kind,face,stage)
  head(c,kind,face,.05*pulse+.075*dy,stage,breeze*.4+sin(music*tau-.55),t+id)
  if(kind==='drum')drum(c,face,stage,music,breeze)
  else if(kind==='bass')bass(c,face,music)
  else if(kind==='brass')trumpet(c,face,music)
  else accordion(c,face,music)
  c.restore()
}
