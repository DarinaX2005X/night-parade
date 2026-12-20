// Bellwater in relief. Cache painted material samples per rigid part, never per frame.
// Angles, hand positions, head yaw and step phases remain continuous during playback.
const {PI,sin,cos,abs,min,max,hypot,atan2,exp}=Math, TAU=PI*2
const ink='#11142b', cream='#fff2c3', mint='#8becd5', sun='#ffb537', red='#ff5239'
const gold=['#a45a23','#ffe89c','#ffb331','#b85326','#ffdc79']
const bone=['#ea9451','#fffadd','#ffefbb','#e5af75','#fff5c4']
const tones=[
  ['#94383a','#ff9670','#c15a42','#6e2635','#b75553'],
  ['#a44434','#ffc680','#eb864a','#853339','#e87758'],
  ['#c1603f','#ffdfa9','#ffa770','#b75246','#ff8a63'],
  ['#672039','#f68a53','#a44836','#481730','#93353a']
]
const fabric=[
  ['#ba263b','#ff684a',red,'#ba253a','#e53a44'],
  ['#19566b','#35b5a6','#158581','#164f5b','#209f90'],
  ['#cc4727','#ffc851',sun,'#dc6b27','#ff9036'],
  ['#62396f','#af80d0','#905bb7','#5f3a76','#995dc1'],
  ['#222d4d','#4c70ae','#364f8a','#1b2849','#334f88'],
  ['#242c45','#395079','#263758','#131d38','#303852'],
  ['#78293e','#b5574f','#863d50','#552438','#73334a'],
  ['#374550','#65b3a9','#41898c','#2b5264','#377b87']
]
const kinds=['drum','bass','brass','keys']
const heads=[0,1,3,2]
const uniforms=[1,4,6,3,2,5,6,7]
const accents=[mint,'#ffa866',cream,'#f1c0ff',ink,mint,'#ffb255',cream]
function stamp(canvas,x,y,w,h) {
  const a=document.createElement('canvas')
  a.width=w
  a.height=h
  if(canvas) {
    const c=a.getContext('2d',{willReadFrequently:true})
    c.imageSmoothingQuality='medium'
    c.drawImage(canvas,x,y,w,h)
  }
  return a
}
function paintAtlas(detail) {
  const k=4,size=1792
  const atlas=stamp(null,0,0,size,size), c=atlas.getContext('2d',{willReadFrequently:true})
  const tiles=Object.create(null)
  let col=0,row=0,next=0
  c.lineCap=c.lineJoin='round'
  function sprite(name,x,y,w,h,paint) {
    const u=w*k,v=h*k
    if(col+u>size){ col=0;row=next }
    if(row+v>size) throw Error('Bellwater atlas exhausted')
    const s={x,y,w,h,u:col,v:row}
    tiles[name]=s
    c.save()
    c.setTransform(k,0,0,k,col-x*k,row-y*k)
    c.beginPath();c.rect(x,y,w,h);c.clip()
    paint()
    c.restore()
    col+=u
    next=max(next,row+v)
  }
  function stroke(d,color,width=.7) {
    c.strokeStyle=color;c.lineWidth=width
    c.stroke(new Path2D(d))
  }
  function path(d,color,edge=0) {
    const p=new Path2D(d)
    if(edge){c.lineWidth=edge;c.strokeStyle=ink;c.stroke(p)}
    c.fillStyle=color;c.fill(p)
  }
  function oval(x,y,w,h,color,r=0) {
    c.beginPath();c.ellipse(x,y,w,h,r,0,TAU);c.fillStyle=color;c.fill()
  }
  function stops(g,cols) {
    cols.forEach((color,i)=>g.addColorStop(i/(cols.length-1),color))
    return g
  }
  function roll(cols,x,X,y=0,Y=y) {
    return stops(c.createLinearGradient(x,y,X,Y),cols)
  }
  function pool(cols,x,y,r) {
    return stops(c.createRadialGradient(x,y,.05,x,y,r),cols)
  }
  function moon(x,y,r,color) {
    c.save();c.translate(x,y);c.scale(r,r)
    path('M.38 -.98C-1 -.72 -.74 .84 .62 .82A1 1 0 1 1 .38 -.98',color)
    c.restore()
  }
  function diskShadow() {
    oval(0,0,13,13,pool(['#070922c7','#0c0b24ac','#0c0e2b5a','#080b2400'],0,0,13))
  }
  sprite('contact',-14,-14,28,28,diskShadow)
  sprite('stick',-4,-3,23,6,()=>{
    stroke('M-2.5 0L15 0',ink,1.95)
    stroke('M-2.5 0L15 0',roll([cream,sun,'#fff3ad'],0,0,-.7,.7),1.25)
    oval(15,0,1.6,1.52,pool([cream,red,'#8e2831'],14.6,-.6,2.3))
  })
  // Garment seams and sleeves sit in local shoulder space. The cuff is part of the lower sleeve.
  fabric.forEach((cloth,i)=>{
    const edge=i<4?[sun,mint,cream,'#dfa5ff'][i]:cloth[1]
    sprite('coat'+i,-14,-24,28,32,()=>{
      path('M-9 2C-8 -8 -14 -15 -9 -18Q-1 -23 8 -19C13 -16 8 -8 9 2Q3 5 -9 2',roll(cloth,-11,10,-14,-10),2.15)
      path('M-9 -15Q-3 -11 -5 -4Q-5 -10 -9 -11 M8 -14Q2 -10 4 -5L6 -4Q5 -11 8 -14','#26133250')
      path('M-9 -2Q1 -.2 9 -2L9 .6Q1 3 -9 .8Z',roll([cloth[3],edge,cloth[2]],-9,9))
      path('M-6 -20L.2 -11 7 -19 4 -21Q0 -19 -6 -20',roll(bone,-5,7),.6)
      path('M-4 -19Q.4 -12 5 -19L2 -13 -1 -13Z',ink)
      path('M-6 -19Q0 -24 7 -19Q2 -13 -6 -19','#150d2788')
      stroke('M-7 -17Q-2 -12 2 -10M2 -10L7 -16',edge,.72)
      if(i===0) {
        path('M-8 -17L-5 -19 8 -8 5 -5Z',roll(['#702533','#d77839','#6c1c33'],-6,-2,-18,-20),1.1)
        stroke('M-6 -17L6 -7',gold[1],.68)
      }
      oval(-1,-9,.85,.86,edge)
    })
    sprite('upper'+i,-6,-6,12,27,()=>{
      path('M-4.5 -.5C-4 -6.5 4.5 -5.8 4.6 -.2L3.5 15Q.7 21 -3.6 16Z',roll(cloth,-4.8,5),1.7)
      path('M-4 8Q-.8 12 3 9L1 12 -3 11Z','#200d282e')
      stroke('M-3.2 1Q-3 -3 -.8 -3',cloth[1],.68)
    })
    sprite('sleeve'+i,-8,-5,16,24,()=>{
      const bell=i===2
      path(bell?'M-3 0Q-2 -5 3.5 -1L6.5 14Q0 17 -6.5 14Z':'M-3.7 -.4Q0 -4.7 3.7 -.7L3.25 14.7Q0 16 -3.25 14.7Z',
        roll(cloth,bell?-6:-4,bell?6:4),1.6)
      path(bell?'M-5.8 10Q0 12 5.8 10L6.3 13Q2 15 -6.3 13Z':'M-3.5 10Q0 11 3.5 10L3.4 13Q1 14 -3.4 13Z',
        roll(i===0?gold:[cloth[0],edge,cloth[1],edge,cloth[0]],-4,4))
      stroke('M-3 8Q0 9 3 8',edge,.64)
      stroke('M-2 1Q-1 4 1 5M-2 3L-.7 5','#fff6dc48',.5)
      oval(-1,12,.62,.7,cream)
    })
    // Listeners use a separate, simpler joint and a rounded overshirt.
    sprite('rain'+i,-14,-22,28,38,()=>{
      path('M-12 9Q-8 3 -10 -13Q-10 -17 -3 -19Q8 -21 9 -14Q8 -1 11 9Q-2 14 -12 9',roll(cloth,-10,10),2)
      path('M-9 -15Q0 -21 9 -15Q6 -10 0 -11L-3 -6Z',roll([cloth[3],edge,cloth[1]],-8,7))
      stroke('M-5 8Q-3 3 -4 -3M-1 -7L-1 -4',cloth[1],1.2)
      path('M-8 1Q-3 3 5 0L8 1Q1 5 -8 3Z','#18153154')
    })
    sprite('arm'+i,-5,-5,10,25,()=>{
      path('M-3 -.1C-3 -5 3 -5 3 0L2.6 15H-2.6Z',roll(cloth,-3,3),1.8)
      stroke('M-2.4 12L2.4 12',edge,1.3)
      oval(0,15,2.4,2.7,'#e58e62')
    })
  })
  for(let i=0;i<3;i++){
    const cloth=fabric[i+4]
    sprite('thigh'+i,-7,-6,14,27,()=>{
      path('M-5 -2Q0 -5 5 -2L4 15C4 20 -4 20 -4 15Z',roll(cloth,-5,5),1.9)
      path('M-5 -2H5Q5 1 4 8Q0 4 -4 6Z',roll(['#100f29b5','#20163700'],0,0,-1,7))
      if(i!==1)stroke('M-3 -1Q-2.6 5 -3 14',sun,.65)
    })
    sprite('shin'+i,-6,-5,12,24,()=>{
      path('M-3.8 0Q0 -4 4 -1L3 15H-3Z',roll(cloth,-4,4),1.7)
      stroke('M-3 3Q0 1 3 1',cloth[3],1.4)
      path('M-3 12L3 11 3 14 -3 15Z',roll(i===1?fabric[4]:gold,-3,3))
    })
  }
  sprite('boot',-5,-6,15,10,()=>{
    path('M-3 -3H2Q2 -2 6 -2Q9 -1 8 1Q4 2 -3 1Z',roll(['#202748',ink,'#080f25'],-2,6),1.6)
    path('M2 -3Q7 -3 8 0H3Z',roll(bone,2,8))
    stroke('M-2 1Q1 1.5 8 .7',mint,.78)
  })
  sprite('tails',-17,-4,26,37,()=>{
    path('M-2 -2Q-5 10 -15 23L-9 25 0 17 3 30 7 24 6 -1Z',roll(fabric[0],-15,6),1.7)
    path('M-1 4Q-4 11 -11 21L0 14Z','#ff7c53')
    stroke('M-1 2Q-8 16 -14 23L-9 24',sun,1)
    moon(-6,17,2.7,cream)
  })
  sprite('pleats',-17,-4,33,26,()=>{
    path('M-9 -2L10 -2 13 18Q0 15 -15 19Z',roll(fabric[3],-15,13),1.8)
    for(let i=-3;i<3;i++)path('M'+(i*2.5)+' 1L'+(i*4)+' 17l2 -1Z','#412243bd')
  })
  sprite('scarf',-26,-6,29,18,()=>{
    path('M0 -2C-11 -7 -11 2 -24 4L-19 6 -21 10C-12 8 -8 1 0 2Z',roll(fabric[0],-21,0),1.55)
    stroke('M-18 5Q-11 2 -10 0L-6 -1',sun,1.15)
  })
  sprite('fringe',-7,-5,14,16,()=>{
    path('M-6 0Q0 -7 6 0Q5 5 -6 3Z',roll(gold,-6,6),1.1)
    for(let i=-4;i<=4;i+=2)stroke('M'+i+' 2l-1 6',i%4?cream:sun,1.4)
  })
  tones.forEach((skin,i)=>{
    sprite('hand'+i,-5,-4,10,8,()=>{
      oval(0,0,3,2.45,ink)
      oval(.1,-.1,2.65,2.12,pool([skin[1],skin[2],skin[3]],-.75,-1,4))
      oval(.7,-1.35,1.5,.72,skin[1],.1)
      stroke('M1 0L2.3 .1M.5 .8L1.8 1.2',skin[0],.5)
    })
    sprite('face'+i,-10,-10,20,21,()=>{
      oval(-6,1,2.1,2.5,skin[0]);oval(6,1,2.1,2.5,skin[2])
      path('M-6 -2Q-6 -9 1 -8C8 -7 8 2 4 6Q1 9 -3 6Q-6 4 -6 -2',
        pool([skin[1],skin[2],skin[0],skin[3]],2,1,9.8),1.45)
      path('M-5 -5Q.5 -9 6 -4Q7 -2 4 .2Q1 -1 -5 2Z',roll(['#201028be','#280c2838'],0,0,-5,1))
      oval(-3,1.3,1.9,1,skin[1],-.28)
      oval(4.1,.8,1.4,.86,skin[1],.25)
      if(i===0||i===3) {
        oval(-6,4.2,1.85,2.52,roll(gold,-8,-4))
        oval(-6,4.2,1.15,1.76,ink)
        oval(-6.5,2.6,.58,.61,cream)
      }
    })
    sprite('features'+i,-8,-5,16,15,()=>{
      if(i===2||i===1){
        if(i===2){
          path('M-6 1Q-4 5 0 3Q4 4 6 1Q6 8 0 9Q-5 8 -6 1',roll(bone,-6,6),.84)
          stroke('M-4 4Q-3 6 -1 6M-3 5L-2 4','#ae887e',.8)
        }else path('M-5 2Q0 8 6 2Q5 9 0 8Q-5 8 -5 2',ink)
        stroke('M-6 -1H6',ink,.92)
        for(const x of [-2.7,2.7]){
          oval(x,-.65,2.55,2.55,ink)
          oval(x,-.65,1.91,1.91,roll(i===2?['#676c9a','#291d49']:[mint,'#11485a'],x-1,x+1))
          stroke('M'+(x-1)+' -.5l1.6 -1.5',cream,.7)
        }
        path('M-4 4Q-1 1 0 2Q1 1 4 4Q1 5 0 4Q-2 5 -4 4',i===2?'#fff5d8':ink,.65)
        stroke('M-1 4.5L1 4.5',ink,1)
      }else{
        for(const x of [-2.6,2.65]){
          stroke('M'+(x-1.4)+' -2.4q1 -1 2.7 0',ink,.82)
          if(i===0) {
            oval(x,-.63,1.5,.81,cream)
            oval(x+.25,-.67,.76,.96,ink)
          }
          stroke('M'+(x-1.6)+' -1q1 .9 3.1 0',ink,i===3?.9:.53)
        }
        if(i===0){
          path('M-2.4 3.1Q0 3.8 2.8 2.6Q1 6.8 -2.4 3.1',cream,.88)
          stroke('M-.4 5.1Q1 5.2 2.1 4.4','#ff7463',.76)
        }else oval(.3,3,1.7,.92,'#891336')
      }
      path('M-.1 -.6L1.4 1.4 .1 2 -1.2 1.6Z',skin[1])
      stroke('M-.6 1.4L.4 1.9',skin[3],.64)
    })
  })
  sprite('curls',-16,-12,30,26,()=>{
    for(const [x,y,r] of [[-9,5,5],[-5,8,4],[-10,-1,4.7],[-6,-4,5],[1,-4,6],[5,-3,4]]){
      oval(x,y,r,r,pool(['#673058','#251a39','#0a1125'],x-r*.49,y-r*.52,1.47*r))
      stroke('M'+(x-r*.78)+' '+y+'q-.2 -2 2.2 -3.1','#bf5656',.73)
    }
  })
  sprite('plume',-25,-19,28,23,()=>{
    path('M0 1C-3 -6 -12 -8 -20 -6L-17 -10 -23 -9C-21 -15 -13 -19 -7 -14L-5 -10 -5 -13Q2 -9 0 1',
      roll(['#fffdf2','#fff0c0','#fcb661','#ffe59d'],-6,-9,-15,-5),1.55)
    stroke('M0 0Q-5 -12 -18 -11','#d99346',.85)
    stroke('M-20 -12Q-17 -16 -12 -15M-10 -11L-8 -13M-6 -9L-5 -10',cream,1.08)
  })
  sprite('fanplume',-27,-21,37,27,()=>{
    for(let i=0;i<4;i++){
      c.save();c.rotate(-1.24+i*.51)
      path('M0 2C-7 -6 -4 -14 1 -18Q8 -13 0 2',roll(bone,-5,5),1.4)
      stroke('M0 0Q-2 -6 1 -16',sun,.9)
      c.restore()
    }
    moon(-9,-8,6,ink)
  })
  sprite('peak',-10,-5,20,10,()=>{
    path('M-9 -.4Q.5 -3 9 -.4Q7 2 -1 2Q-7 2 -9 -.4',ink)
    stroke('M-8 .4Q-.4 3 8 .4',sun,.92)
  })
  for(let i=0;i<4;i++){
    sprite('hat'+i,-13,-15,27,19,()=>{
      if(i===0||i===1) {
        path('M-8 0Q-10 -3 -11 -8Q-4 -14 8 -11Q10 -8 8 -4Z',roll(i===1?fabric[5]:fabric[0],-11,8),1.64)
        stroke('M-10 -8Q-4 -12 7 -11',i===1?sun:'#ffa56b',.88)
        path('M-8 -2Q0 -4 8 -6L8 -4Q0 -2 -8 .1Z',roll(gold,-8,8))
        moon(3,-8,i===1?3.75:2.4,cream)
      } else if(i===2) {
        path('M-8 -1C-9 -16 5 -16 8 -4Z',roll(fabric[0],-8,8),1.8)
        path('M-9 -4L8 -6 9 -3 -9 .3Z',roll(fabric[0],-9,9),1.32)
        stroke('M-5 -6Q-4 -10 -1 -11M-4 -8L-3 -9','#ffd482',.6)
      } else {
        path('M-7 1Q-10 -9 -5 -9L-7 -12 -3 -10Q6 -14 8 -10Q10 -4 2 -4L-3 -1 -4 -3Z',
          roll(['#9e92a3','#fff8d2','#cac4cb','#ffe3a9'],-6,8),1.1)
        stroke('M-5 -7Q-1 -4 5 -9M-3 -9Q0 -8 2 -10','#fffaca',1)
      }
    })
  }
  sprite('headband',-12,-12,24,16,()=>{
    path('M-9 2C-13 -13 5 -12 9 -4Q0 -8 -9 2',roll(fabric[6],-8,9),1.24)
    path('M-10 -2Q-2 -10 8 -6L9 -4Q2 -8 -10 .6Z',roll(gold,-9,9))
    oval(-6,-3,1.63,1.55,mint)
  })
  for(let i=0;i<8;i++){
    const h=accents[i], skin=tones[heads[i%4]]
    sprite('local'+i,-13,-16,26,26,()=>{
      if(i===1||i===6)oval(-6,1,5.5,6,ink)
      oval(0,-1,7,8,ink)
      oval(0,0,6.1,6.3,pool([skin[1],skin[2],skin[3]],2.5,0,9))
      oval(2.4,-.2,1,.83,ink)
      oval(-1.5,.2,.88,.72,ink)
      oval(.8,1.7,1.37,.78,skin[1])
      stroke('M.2 3.5L2 3',cream,.61)
      path('M-7 1Q-9 -12 4 -8L8 -4 0 -3Z',ink)
      if(i%4===0)path('M-8 -2Q-4 -15 5 -10L7 -6 11 -5 3 -3Z',h,1.75)
      else if(i%4===1){
        oval(-3,-9,3.9,4,h)
        stroke('M-7 -3L5 -6',h,2.2)
      }else if(i%4===3)path('M-9 -5L-7 -10 4 -12 7 -6 11 -6 9 -4 -11 -2Z',h,1.85)
      else oval(-4,-8,5,5,roll(fabric[5],-8,1))
      stroke('M-5 -6Q-4 -8 -2 -8','#fff1b99c',1.24)
    })
  }
  for(let i=0;i<2;i++){
    sprite('drum'+i,-17,-8,34,32,()=>{
      path('M-13 0H13V13C13 19 -13 19 -13 13Z',roll(i?fabric[6]:fabric[1],-13,13),2.8)
      path('M-13 0H13V9Q0 5 -13 10Z',roll(['#100e247d','#24112a00'],0,0,3,10))
      path('M-13 11C-10 15 10 15 13 11V14C11 18 -10 18 -13 14Z',roll(gold,-13,13),1)
      stroke('M-12 12C-8 15 8 15 12 12',cream,.73)
      stroke('M-12 4L-9 13 -6 5 -4.5 13M8 4L10 13 12 3',sun,1.1)
      for(let j=0;j<4;j++){
        path('M'+(.2+j*1.7)+' 8h1.13v2.2h-1.13Z',cream)
      }
      moon(1.6,9,4.55,cream)
      oval(0,.24,13.9,5.14,ink)
      oval(0,.21,13.52,4.72,roll(gold,-13,13))
      oval(0,-.9,12.9,4.2,ink)
      oval(0,-.8,12.1,3.65,pool(['#fffef3','#ffedac','#e19b55'],3,-.65,15))
      stroke('M-7 -.4Q-5 .6 -3 -.2M-4 -1L-2 -1.3','#e7b468',.64)
      if(i)path('M-12 14L-8 19 -4 16 1 21 6 16 10 19 12 14Q0 18 -12 14',roll(gold,-12,12))
    })
  }
  sprite('bass',-17,-65,34,69,()=>{
    path('M-3 -40Q-14 -37 -9 -29Q-6 -24 -11 -20C-21 -9 -9 2 0 1C15 1 16 -12 10 -20Q6 -24 9 -30Q13 -38 3 -40Z',
      roll(['#713042','#ea6c32','#ffb741','#ca4a23','#692030','#ff9643'],-15,15),2.2)
    path('M-1 -39Q-11 -36 -7 -30Q-4 -25 -8 -20C-18 -7 -8 0 1 0C13 0 15 -11 9 -19Q4 -23 7 -30Q11 -36 2 -40Z',
      pool(['#ffb74b','#df632d','#ae392b','#8b3030'],-3,-22,21))
    stroke('M-9 -16Q-14 -5 -3 -2M-7 -33Q-7 -37 -2 -38M10 -16Q12 -11 10 -8','#ffce66',.98)
    path('M-1.5 -58H1.5L2 -23H-2ZM-1 -1L-3 -11H3L1 -1Z',roll(fabric[5],-2,2),1)
    path('M-3 -55Q-7 -63 0 -63Q5 -62 3 -57L1 -54Z',roll(gold,-4,3),1.25)
    oval(-.8,-60,1.54,1.9,ink)
    for(let j=0;j<4;j++)oval(j%2?3.2:-3.2,-57+j*1.46,1.13,1,cream)
    stroke('M-3 -16L3 -16',cream,2)
    for(const s of [-1,1]){
      stroke('M'+s+' -55L'+1.54*s+' -10','#ffe3a9',.47)
      c.save();c.scale(s,1)
      stroke('M7 -20C4 -19 9 -14 5 -13',ink,1.4)
      oval(7,-20,1.15,1.1,ink)
      c.restore()
    }
  })
  sprite('trumpet',-2,-9,34,19,()=>{
    stroke('M0 0H19C24 0 24 6 19 6H7Q2 4 7 1H24',ink,3.72)
    stroke('M0 0H19C24 0 24 6 19 6H7Q2 4 7 1H24',sun,2.24)
    path('M1 -1L17 -1Q25 -1 28 -7V7Q23 2 17 2L1 1Z',roll(gold,0,0,-3,4),1.03)
    stroke('M1 -.4H18Q24 -1 27 -4',cream,.83)
    for(let i=0;i<3;i++)stroke('M'+(10+2.5*i)+' -3v7',cream,1.62)
  })
  sprite('bell',-10,-10,20,20,()=>{
    oval(0,0,8.5,8.5,ink)
    oval(0,0,8,8,roll(gold,-7,8,-5,1))
    oval(0,0,6.51,6.51,pool([ink,'#631e23','#de5a19'],-1.4,.5,8))
    stroke('M-7 0Q-7 -5 -3 -6',cream,.72)
  })
  sprite('keys',-2,-13,14,26,()=>{
    path('M0 -10H10V10H0Z',roll(fabric[3],0,10),2)
    path('M1 -9H7V9H1Z',roll(bone,1,7))
    for(let i=0;i<10;i++)stroke('M1 '+(-8+i*1.62)+'h'+(i%4?3:6),ink,i%4?1.18:.52)
  })
  sprite('button',-9,-13,12,26,()=>{
    path('M-7 -10H0V10H-7Z',roll(fabric[3],-7,0),2)
    stroke('M-6 -8H-1M-6 8H-1',cream,1.13)
    for(let i=0;i<5;i++)oval(-2,-5+i*2.5,.8,.8,cream)
  })
  sprite('folds',-2,-12,25,24,()=>{
    path('M0 -8H20V8H0Z',ink,1)
    for(let i=0;i<8;i++){
      const x=i*2.5
      path('M'+x+' -9l2.5 1v16l-2.5 1Z',roll(['#fbc185','#ca4040','#562645'],x,x+2.5))
    }
  })
  // Reverse sides for the street lens. The old cells retain their positions and resolution.
  for(let i=0;i<8;i++){
    const cloth=fabric[i], trim=i===0?sun:i===1?mint:i===2?cream:'#e6c5ff'
    sprite('back'+i,-14,-24,28,32,()=>{
      path('M-9 2Q-8 -4 -10 -14Q-11 -19 -4 -20Q1 -21 7 -19C13 -17 8 -8 9 2Q2 5 -9 2',
        roll(cloth,-11,11,-13,-10),1.9)
      path('M-10 -16Q-8 -20 -5 -20L5 -20Q10 -18 10 -16Q1 -11 -10 -16',
        roll([cloth[3],cloth[1],cloth[2],cloth[3]],-10,10))
      stroke('M-9 -16Q0 -12 9 -16',trim,.84)
      path('M-6 -20Q-1 -21 6 -20L4 -17Q0 -15 -5 -17Z',ink)
      path('M-8 -16Q-4 -9 -5 -6L-7 -4Q-6 -8 -8 -16M8 -14Q4 -9 6 -4L8 -3Q6 -8 8 -14','#10162942')
      stroke('M-7 -13L-7 -8M-7 -6L-6.2 -5M7 -4L6.5 -2',cloth[1],.5)
      path('M-9 -1Q-2 .4 9 -1V2Q0 4 -9 2Z',roll(i===0?gold:[cloth[0],trim,cloth[3]],-9,9))
      if(i===0) {
        // Leather sling, brass buckle, two stitched panels.
        path('M-7 -18L-4 -17Q-1 -10 10 -4L9 -1Q0 -5 -7 -18',roll(['#431c35','#a64432','#5f2531'],-6,8),.9)
        stroke('M-5 -17Q-1 -9 9 -3',sun,.5)
        path('M5 -7L8 -5 6 -2.4 3 -4Z',gold[1],.5)
        stroke('M5 -5L6 -4.3',ink,.8)
        oval(-1,-8.5,6.2,6.4,'#9c2036')
        oval(-1,-8.5,5.66,5.9,'#17233e')
        moon(-1,-8.4,4.84,cream)
        for(let k=0;k<4;k++)path('M'+(-2+k*1.44)+' -10h.94v2.4h-.94Z',sun)
        path('M1 -13L1.6 -12 2.7 -11.6 1.6 -11.2 1 -10.4 .6 -11.2 -.6 -11.6 .6 -12Z',cream)
      }else if(i===1||i===3){
        stroke('M-7 -18Q-5 -10 9 -2M7 -18Q4 -9 -8 -1',ink,2.25)
        stroke('M-7 -18Q-5 -10 9 -2M7 -18Q4 -9 -8 -1',i===1?'#408285':'#aa6a72',.86)
        oval(0,-9,1.8,1.8,sun)
        oval(0,-9,1.07,1.08,ink)
      }else{
        path('M-3 -14L-2 -9 0 -11 2 -9 3 -14Z',cloth[3])
        stroke('M0 -10V-4',cloth[1],.72)
      }
    })
  }
  for(let i=0;i<2;i++){
    sprite('reverseHat'+i,-13,-15,26,19,()=>{
      path('M-9 -3Q-12 -11 -7 -12Q1 -14 9 -11Q11 -9 8 -3Q2 .2 -9 -3',
        roll(i===1?fabric[5]:fabric[0],-10,10),1.7)
      path('M-9 -9Q-3 -15 9 -10L9 -8Q0 -12 -9 -8Z',i?sun:'#ff9e63')
      path('M-9 -6Q-2 -3 9 -6L8 -3Q1 -.6 -9 -3Z',roll(gold,-9,9),.65)
      stroke('M-7 -5Q-1 -3 7 -5',cream,.54)
      path('M-2 -5L0 -7 2 -5 0 -2Z',ink)
      oval(0,-4.7,1.09,1.14,sun)
      stroke('M-6 -8L-5 -8M-4 -8L-3 -8M-2 -8L-1 -8',cream,.45)
    })
    sprite('hem'+i,-8,-4,19,28,()=>{
      path('M-6 -1Q-3 9 -3 21L6 17Q3 11 4 -2Z',roll(fabric[0],-6,6),1.34)
      path('M-6 -1Q-1 6 -2 20Q0 14 2 9L4 -2Z','#74182c70')
      stroke('M-3 19L5.2 15M-2.7 17L5 13',sun,.85)
      if(i)moon(1,11,2.73,cream)
      else stroke('M-3 -1L-.5 7',red,.95)
    })
  }
  sprite('ring',-4,-4,8,8,()=>{
    oval(0,0,1.98,2.62,roll(gold,-2,2))
    oval(0,0,1.15,1.9,ink)
    oval(-.72,-1.7,.67,.7,cream)
  })
  for(let i=0;i<4;i++) {
    const hair=i===2?['#fff6d1','#edceaf','#816d82']:['#824055','#391b37','#09142c']
    sprite('locks'+i,-14,-12,28,24,()=>{
      oval(0,-.5,7.86,8.56,pool(hair,-4,-5,13))
      if(i===0||i===3){
        for(const [x,y,r] of [[-6,3,4],[-1,5,4.6],[5,4,4.4],[-3,.9,4.4],[2,0,4.7],[7,-1,3.8],[-7,-1,3.8]]){
          oval(x,y,r,r,pool(hair,x-r*.5,y-r*.55,1.42*r))
          stroke('M'+(x-r*.77)+' '+y+'q-.1 -2 2.4 -3.1','#ca5b52',.69)
          stroke('M'+(x+r*.61)+' '+(y+.24)+'q-.2 1.7 -2 1.7','#502243',.6)
        }
      }else{
        stroke('M-6 -2Q-5 3 -2 4M-3 1L0 4M1 5Q5 4 6 1',hair[0],1.1)
        stroke('M4 0L1 4M-5 -3L-2 1',hair[2],.68)
      }
    })
  }
  sprite('heel',-6,-8,12,14,()=>{
    path('M-3 -5Q.2 -8 3 -5L4 0Q0 4 -4 0Z',roll(fabric[5],-4,4),1.2)
    path('M-1 -5H1L1 -2H-1Z',sun)
    path('M-4 -1Q0 .5 4 -1L3 1Q0 3 -3 1Z',roll(bone,-4,4))
    stroke('M-3 1Q0 3 3 1',mint,.61)
  })
  sprite('bellEnd',-10,-10,20,20,()=>{
    oval(0,0,8,8,ink)
    oval(0,0,7.5,7.5,pool(['#8c3518','#ffb626','#fff0ab','#de6a22'],-2,2,10))
    oval(0,0,4.9,4.9,pool(['#84341f','#d47825','#ffae37'],1,-2,6))
    stroke('M-6 .5Q-6 -5 -1 -6',cream,1)
  })
  sprite('wrap',-17,-7,34,23,()=>{
    path('M-12 -2Q-3 0 10 -5L13 -1Q7 4 1 3Q8 7 14 6L8 13Q2 10 -3 5L-10 11 -12 6 -6 2Z',
      roll(fabric[2],-10,13),1.1)
    stroke('M-9 6L-1 2Q5 3 10 0',cream,1.27)
    oval(-1,2,2.55,2.2,red)
  })
  for(let i=0;i<4;i++){
    sprite('neck'+i,-6,-4,12,15,()=>{
      const skin=tones[heads[i]]
      path('M-3 -1H3L4 8H-4Z',roll([skin[3],skin[0],skin[2]],0,0,1,7),1.6)
      path('M-4 4Q-.5 6 4 4V8H-4Z',roll(i===2?gold:fabric[i],-5,4))
    })
  }
  // One broad pass downsamples each material ahead of time. No frame-by-frame blur filters.
  const factor=detail?1:min(1,(window.devicePixelRatio||1)*.5)
  const sheet=factor<1?stamp(atlas,0,0,Math.round(size*factor),Math.round(size*factor)):atlas
  const density=k*sheet.width/size
  for(const s of Object.values(tiles)){
    s.u*=density/k;s.v*=density/k;s.dw=s.w*density;s.dh=s.h*density
  }
  return {tiles,sheet}
}
let stock,closeup
export function createVolume({detail=false}={}) {
  const cast=new Map()
  let tiles,sheet,c
  function warm(){
    if(detail)closeup??=paintAtlas(true)
    else stock??=paintAtlas(false)
    const art=detail?closeup:stock
    tiles=art.tiles;sheet=art.sheet
  }
  function clear(){cast.clear()}
  function put(name,x,y,r=0,sx=1,sy=1) {
    const s=tiles[name]
    if(!r) {
      c.drawImage(sheet,s.u,s.v,s.dw,s.dh,x+sx*s.x,y+sy*s.y,s.w*sx,s.h*sy)
      return
    }
    c.save(); c.translate(x,y); c.rotate(r)
    c.drawImage(sheet,s.u,s.v,s.dw,s.dh,s.x*sx,s.y*sy,s.w*sx,s.h*sy)
    c.restore()
  }
  function limb(name,x,y,u,v,width=1) {
    put(name,x,y,atan2(x-u,v-y),width,max(.17,hypot(u-x,v-y)/15))
  }
  function arm(i,x,y,j,k,u,v) {
    limb('upper'+i,x,y,j,k)
    limb('sleeve'+i,j,k,u,v)
  }
  function stick(x,y,u,v) {
    put('stick',x,y,atan2(v-y,u-x),hypot(x-u,y-v)/15)
  }
  function leg(fan,i,s,phase,walk,dx,dy,hipX,hipY) {
    // Linear travel on the supporting sole, a rounded recovery over the other foot.
    const step=cos(phase)*s
    const lift=max(0,-s*sin(phase))
    const reach=(2/PI*Math.asin(step)*.68+step*.32)*walk
    const width=(fan?3.8:4.8)-2.5*walk*abs(dx)
    const x=s*width+reach*dx*(fan?14.8:16.75)
    const y=-1.5-s*.75+reach*dy*7-6*lift*walk
    const hip=hipX+s*3
    const knee=(x+hip)/2+dx*lift*walk*4, mid=(hipY+y)/2
    const tone=i===2?2:s===1||fan?1:0
    if(!fan)put('contact',x+.8,y+1+lift*walk*6,0,.66-.4*lift*walk,.15-.08*lift*walk)
    limb('thigh'+tone,hip,hipY,knee,mid,fan?.79:1)
    limb('shin'+tone,knee,mid,x,y-2,fan?.8:1)
    put('boot',x-2+1.75*dx,y,.34*dx*walk*lift,.82+.13*abs(dx))
  }
  function listener(p,s,phase,beat,x,bob) {
    const id=p.id||0, role=id%8, cloth=uniforms[role]
    const swing=s.walk*cos(phase), wave=sin(beat*PI+id)
    c.save();c.translate(x,-25+bob)
    c.rotate(.033*wave+.084*s.dx*s.walk)
    for(const side of [1,-1]) {
      const cheer=side===-1||!(role%2)?s.cheer:0
      const u=side*(9-7*swing*s.dx)*(1-cheer)+side*(15+wave*3)*cheer
      const v=5-37*cheer+wave*cheer*4-abs(swing*4)
      const j=side*(11+3*cheer)-2*swing*s.dx,k=-5-15*cheer
      limb('upper'+cloth,side*6,-13,j,k,.79)
      limb('arm'+cloth,j,k,u,v)
      if(side===1){
        put((role%3===0?'rain':'coat')+cloth,0,0,0,.94+.04*(id%3),1)
        put('local'+role,s.yaw*2.3,-23+.32*wave,.07*s.yaw)
      }
    }
    c.restore()
  }
  function portrait(i,s,bob,stage,t,phase,beat) {
    const skin=heads[i], yaw=s.look, x=2.7*yaw
    const nod=.035*sin(beat*TAU)+.039*s.dy
    c.save();c.translate(x,-27+bob)
    c.rotate(nod+.035*yaw+s.tilt)
    if(i===0||i===2)put('curls',4.6-5*yaw,0,0,i===2?.88:1,1)
    put('face'+skin,0,0)
    put('features'+skin,yaw*2.2,0,0,1-.14*abs(yaw))
    if(i===0) {
      const flutter=.11*s.walk*sin(phase-1.35)+.047*sin(beat*TAU-.8)+.04*sin(t*3)
      put(stage?'fanplume':'plume',-4*yaw,-7,(stage?.55:1.13)*(1-yaw)+flutter*.74)
      put(stage?'hat1':'hat0',yaw*1.1,-1.5,.18-.045*yaw)
      put('peak',4.65*yaw,-4,-.14*yaw,.89)
    } else put(i===1?'hat2':i===2?'headband':'hat3',yaw,-.4,.05*yaw)
    c.restore()
  }
  function percussion(s,beat,stage) {
    const x=9*s.yaw,y=-6+sin(beat*TAU-.32)*.5
    const up=(.5-.5*cos(beat*TAU))*(1-.78*s.shun)+.39*s.cue
    const other=(.5+.5*cos(beat*TAU))*(1-.78*s.shun)+.39*s.cue
    const u=x+10,v=y-3-4*other
    arm(0,6,-16,14+5*s.yaw,-9,u,v)
    put('contact',x,-1,.09,.95,.68)
    put('drum'+Number(stage),x,y,-.056*s.yaw)
    stick(u,v,x+3,y-.4-11*other)
    put('hand0',u,v,-.4)
    const a=x-12,b=y+.8-6*up
    arm(0,-7,-16,-15+4*s.yaw,-3+2*up,a,b)
    stick(a,b,x-3,y-11*up)
    put('hand0',a,b,.1)
    if(stage)put('fringe',-9.1,-17,-.28,.87,.86)
  }
  function upright(s,beat) {
    const pluck=sin(beat*TAU), press=sin(beat*PI*.5)
    const x=9+2.6*s.yaw, y=24+.7*s.drop, a=.072+.037*s.yaw+.033*pluck+.08*s.cue
    const ex=x+sin(a)*(45-press*3),ey=y-cos(a)*(45-press*3)
    arm(1,6,-16,19+2*s.yaw,-13,ex,ey)
    put('contact',x,0,0,1.22,1.5)
    put('bass',x,y,a)
    put('hand1',ex,ey,-.2)
    const u=x+25*sin(a)+pluck, v=y-25
    arm(1,-8,-16,-11,-1,u,v)
    put('hand1',u,v,.46)
  }
  function brass(s,beat,nod) {
    // Changing projection shortens the tube as the bell faces the camera.
    const fx=4.5*s.look, fy=-24+nod
    const yaw=s.yaw, lift=-3.2-2.7*sin(beat*PI)+14*s.shun-4*s.cue
    const length=28*yaw, rise=lift+(1-abs(yaw))*10
    const u=fx+length*.46,v=fy+rise*.46
    arm(2,6,-15,14,-7,u+3,v+1)
    put('hand3',u+3,v+1)
    c.save()
    c.transform(yaw,rise/28,0,1,fx,fy)
    put('trumpet',0,0)
    c.restore()
    arm(2,-7,-15,-7+6*yaw,-6,u-2,v)
    put('hand3',u-2,v+.38*sin(beat*TAU*2),-.5)
    put('bell',fx+length,fy+rise,-.1*yaw,1-.58*abs(yaw),1)
  }
  function accordion(s,beat) {
    const x=6+2*s.yaw,y=-6,v=3.7*sin(beat*PI)
    const w=15+(4.9+1.9*s.cue)*sin(beat*PI*.5)*(1-.8*s.shun)
    arm(3,7,-16,20,-9,x+8,y+v)
    put('contact',0,0,0,1,1.12)
    put('folds',x-w,y,0,w/20)
    put('button',x-w,y);put('keys',x,y)
    put('hand2',x+7,y+v,.1)
    arm(3,-8,-16,x-w-10,-1,x-w-4,y)
    put('hand2',x-w-4,y,-.5)
  }
  // A turn has two angles. The eyes arrive before the sling has finished swinging.
  // Screen right = lateral * cos(yaw) + forward * sin(yaw).
  function steer(s,dx,dy,tick) {
    const target=atan2(dx,dy)
    if(s.heading==null) s.heading=s.glance=target
    const delta=target-s.heading
    const eye=target-s.glance
    s.heading+=atan2(sin(delta),cos(delta))*(1-exp(-tick*14))
    s.glance+=atan2(sin(eye),cos(eye))*(1-exp(-tick*22))
    s.side=sin(s.heading)
    s.depth=cos(s.heading)
  }
  function soften(t){
    t=min(1,max(0,t))
    return t*t*(3-2*t)
  }
  function acting(s,expression,tick,t) {
    const w=1-exp(-tick*11)
    s.tip+=((expression==='listen'?-.19:expression==='answer'?.105:expression==='wait'?.1:0)-s.tip)*w
    s.drop+=((expression==='wait'?1.7:expression==='refuse'?1.35:expression==='cheer'?-1.9:0)-s.drop)*w
    s.shake+=((expression==='refuse'?1:0)-s.shake)*w
    s.cue+=((expression==='lead'?1:expression==='answer'?.7:expression==='cheer'?.8:0)-s.cue)*w
    s.shun+=((expression==='listen'?.61:expression==='wait'?.9:expression==='refuse'?1:0)-s.shun)*w
    s.tilt=s.tip+.15*s.shake*sin(10*t)-.063*s.cue
  }
  function streetFoot(fan,i,s,part,phase,x,y) {
    const dx=s.side,dy=s.depth
    const swing=cos(phase)*part, lift=max(0,-part*sin(phase))*s.walk
    const step=(.7*2/PI*Math.asin(swing)+.3*swing)*s.walk
    const width=fan?3.9:4.3
    const foot=part*width*dy+step*dx*(fan?14:16)
    const hip=x+part*3*dy
    const ground=-1.25+3.7*step*dy-1.2*part*dx
    const heel=ground-lift*6.1
    const knee=(foot+hip)*.5+dx*(.8+lift*4.3)
    const bend=(y+heel)*.5-lift*1.25
    const tone=i===2?2:part*dx>.5||fan?1:0
    if(!fan)put('contact',foot,ground+.5,0,.57-lift*.28,.16-lift*.08)
    limb('thigh'+tone,hip,y,knee,bend,fan?.79:1)
    limb('shin'+tone,knee,bend,foot,heel-2,fan?.8:1)
    const heelView=soften((-.19-dy)*3.85)
    if(heelView<1){
      c.save();c.translate(foot,heel);c.scale(dx<0?-1:1,1)
      put('boot',-1.4+1.1*abs(dx),0,.3*lift,.72+.24*abs(dx)-.35*heelView)
      c.restore()
    }
    layer(heelView,'heel',foot,heel,.25*dx*lift,.87,.93+.45*lift)
  }
  function layer(alpha,name,x,y,r=0,w=1,h=1) {
    if(alpha<=0)return
    if(alpha>=1){put(name,x,y,r,w,h);return}
    const saved=c.globalAlpha
    c.globalAlpha*=alpha
    put(name,x,y,r,w,h)
    c.globalAlpha=saved
  }
  function streetFace(i,s,phase,beat,t,stage,nod) {
    const yaw=sin(s.glance), front=cos(s.glance)
    const back=soften((.24-front)/.66), edge=abs(yaw)
    const skin=heads[i], curls=i===0||i===2
    const x=1.95*yaw+s.shake*1.7*sin(10*t)
    const bob=-27+nod+.45*s.drop
    c.save();c.translate(x,bob);c.rotate(s.tilt+.025*yaw+.034*sin(beat*TAU))
    // Project the cheek past the locks at profile. The hair occludes the eyes
    // progressively instead of swapping a whole face when the gaze crosses a seam.
    if(curls&&back<1)put('curls',4.3-4.7*yaw,0,0,.86,.94)
    if(back<1) {
      put('face'+skin,.75*yaw,0)
      layer(1-back,'features'+skin,4.45*yaw,0,0,1-.38*edge)
    }
    const locks=soften((.58-front)/1.04)
    if(locks>0) {
      put('locks'+skin,-yaw*(6-3.6*locks),-.2,0,.85*locks+.13,.84+.09*locks)
      if(curls){
        layer(locks,'ring',-8.1-yaw*1.3,4,.2)
        layer(locks,'ring',8-yaw*1.3,4,-.17)
      }
    }
    if(i===0){
      const flutter=.1*s.walk*sin(phase-1.36)+.042*sin(beat*TAU-.86)+.052*sin(t*3.1)
      const angle=.93*(1-yaw)-.85*back
      const root=-3.1*yaw-3.2*back
      if(back>.5)layer(soften((edge-.48)*2),'peak',5.2*yaw,-4,-.14*yaw,.9)
      put(stage?'fanplume':'plume',root,-7,(stage?.48:1)*angle+flutter*.82)
      if(back<1)put(stage?'hat1':'hat0',yaw*1.1,-1.5,.18-.045*yaw)
      if(back>0){
        c.save()
        c.beginPath();c.rect((yaw>0?-14:14-28*back),-16,28*back,22);c.clip()
        put(stage?'reverseHat1':'reverseHat0',.85*yaw,-.6,-.065*yaw)
        c.restore()
      }
      if(back<=.5)put('peak',5.2*yaw,-4,-.14*yaw,.9)
    }else put(i===1?'hat2':i===2?'headband':'hat3',yaw,-.45,.055*yaw)
    c.restore()
  }
  function streetListener(p,s,phase,beat,x,bob) {
    const id=p.id||0,role=id%8,cloth=uniforms[role]
    const swing=s.walk*cos(phase),wave=sin(beat*PI+id),d=s.depth,q=s.side
    const rear=soften((.14-d)*2)
    c.save();c.translate(x,-25+bob)
    c.rotate(.033*wave+.084*q*s.walk)
    const start=q>=0?1:-1
    // When travelling straight both shoulders are in front of the coat.
    // At a turn the far arm slips behind, leaving the wrist visible.
    function sleeve(side) {
      const arm=side*d
      const cheer=side===-1||!(role%2)?s.cheer:0
      const u=(arm*9-7*swing*q*side)*(1-cheer)+arm*(15+wave*3)*cheer
      const v=5-37*cheer+wave*cheer*4-abs(swing*4)
      const ex=arm*(11+3*cheer)-2*q-2*swing*q*side,ey=-5-15*cheer
      limb('upper'+cloth,arm*6,-13,ex,ey,.79)
      limb('arm'+cloth,ex,ey,u,v)
    }
    const overlap=soften((abs(q)-.08)*3.5)
    if(overlap>0)sleeve(start)
    const w=(.94+.04*(id%3))*(1-.17*q*q)
    if(role%3===0||rear<1)put((role%3===0?'rain':'coat')+cloth,0,0,0,w,1)
    layer(rear,'back'+cloth,0,0,0,w,1)
    put('local'+role,q*2,-23+.32*wave,.08*q)
    layer(rear,'locks'+(role===7?2:1),q,-21.3+.32*wave,.08*q,.86,.58)
    if(overlap<1){
      if(overlap>0)c.save()
      if(overlap>0)c.globalAlpha*=1-overlap
      sleeve(start)
      if(overlap>0)c.restore()
    }
    sleeve(-start)
    c.restore()
  }
  function streetCoat(i,s,phase,beat,t,stage,nod,wind) {
    const q=s.side,d=s.depth
    const rear=soften((.17-d)/.54)
    const width=1-.22*q*q
    put('neck'+i,1.1*sin(s.glance),-25+nod*.5,s.tilt*.7)
    if(i===0) {
      if(!stage){
        c.save();c.translate(-3*q,-18)
        const flow=q+.66*rear
        c.scale(flow,1)
        put('scarf',0,0,.18+.85*wind)
        c.restore()
      }
      if(stage||rear>0) {
        const fan=stage?1:.52
        const flare=.085*s.walk*sin(phase)
        const drag=.34*q+.18*s.walk*q
        put('hem1',-4-2*q,-.4,wind+.18+drag+flare,1,fan)
        put('hem0',4-2*q,-.4,wind-.17+drag-flare,1,fan*.95)
      }
    }else if(i===1)put('rain1',0,-2,.05+wind,1.1*width,1.15)
    else if(i===3)put('pleats',0,-6,wind*.6,width,1)
    if(i===2){
      c.save();c.translate(-3*q,-18)
      c.scale(q-.53*rear,1)
      put('scarf',0,0,.17+wind)
      c.restore()
    }
    if(rear<1)put('coat'+i,0,0,0,width)
    if(rear>0){
      c.save()
      c.beginPath();c.rect((q>0?-12:12-24*rear),-24,24*rear,32);c.clip()
      put('back'+i,0,0,0,width)
      c.restore()
    }
    if(i===2)layer(rear,'wrap',0,-17,.05+wind,.81,.82)
    streetFace(i,s,phase,beat,t,stage,nod)
  }
  // Instrument coordinates are in shoulder space. The sling runs across Mara's
  // left hip. Her drum remains visible beyond the jacket on the approach to the quay.
  function streetInstrument(i,s,beat,stage,nod,near) {
    const q=s.side,d=s.depth,back=max(0,-d),lead=s.cue,rest=s.shun
    if(i===0){
      const x=13.8*q-12.95*d+6*max(0,d)
      const y=-5.65+.5*sin(beat*TAU-.32)-1.6*lead+2.3*rest
      const reach=.5-.5*cos(beat*TAU)
      if(!near) {
        put('contact',x,-1,.09,.95,.62)
        put('drum'+Number(stage),x,y,-.069*q+.026*sin(beat*PI))
      }
      for(let side=-1;side<=1;side+=2){
        const rise=(side<0?reach:1-reach)*(1-rest*.83)
        const wrist=x+side*(10+1.4*d*d)
        const wristY=y-2-5*rise-lead*2.2
        const elbow=side*(13-2*abs(q))+.23*x
        const elbowY=-3.2-rise*2+rest*1.7-lead*2
        const shoulder=side*(8-3.9*q*q)
        if(near) {
          if(side*q<.58)limb('upper0',shoulder,-16,elbow,elbowY)
          if(side*q<-.4) {
            // Reveal the forearm around the outside of the coat. Cut the
            // occlusion at the silhouette instead of making skin translucent.
            const edge=-13+24*soften((abs(q)-.4)/.56)
            c.save()
            c.beginPath();c.rect(q>0?edge-45:-edge,-36,45,47);c.clip()
            limb('sleeve0',elbow,elbowY,wrist,wristY)
            stick(wrist,wristY,x+4*side,y-12*rise-6*lead)
            put('hand0',wrist,wristY,side*-.28)
            c.restore()
          }
          if(stage)put('fringe',shoulder,-17,.19*side,.84,.79)
        }else{
          arm(0,shoulder,-16,elbow,elbowY,wrist,wristY)
          stick(wrist,wristY,x+4*side,y-12*rise-6*lead)
          put('hand0',wrist,wristY,side*-.28)
        }
      }
    }else if(i===1){
      const pick=sin(beat*TAU)*(1-.78*rest),press=sin(beat*PI*.5)
      const x=12*q+11*d,y=23+rest
      const a=.11*q+.115*d+.029*pick
      const ex=x+sin(a)*(45-press*3),ey=y-cos(a)*(45-press*3)
      const u=x+25*sin(a)+pick,v=y-25
      const side=Math.tanh(x*.35)
      if(near){
        limb('upper1',-7*side,-16,-13*side,-1)
        return
      }
      arm(1,6*side,-16,side*18,-13,ex,ey)
      put('bass',x,y,a)
      put('hand1',ex,ey,-.2)
      arm(1,-7*side,-16,-13*side,-1,u,v)
      put('hand1',u,v,.46)
    }else if(i===2){
      const fx=4.6*sin(s.glance),fy=-24+nod+.45*s.drop
      const length=28*q-11*back
      const rise=-2.6-2.7*sin(beat*PI)-lead*5+14*rest+6*d
      const u=fx+length*.46,v=fy+rise*.46
      if(near){
        limb('upper2',-7,-15,-12+4*q,-7+4*rest)
        limb('upper2',7,-15,12+4*q,-7+4*rest)
        return
      }
      arm(2,7,-15,12+4*q,-7+4*rest,u+3,v+1)
      put('hand3',u+3,v+1)
      if(d<0)put('bellEnd',fx+length,fy+rise,-.1*q,.14+.84*back)
      c.save()
      c.transform(length/28,rise/28,0,1,fx,fy)
      put('trumpet',0,0)
      c.restore()
      arm(2,-7,-15,-12+4*q,-7+4*rest,u-2,v)
      put('hand3',u-2,v+.38*sin(beat*TAU*2),-.5)
      if(d>=0)put('bell',fx+length,fy+rise,-.1*q,.14+.84*d)
    }else{
      const x=7+11*q,y=-6-1.25*lead+1.7*rest,v=3.7*sin(beat*PI)*(1-rest*.6)
      const w=15+(4.9+lead*1.5)*sin(beat*PI*.5)*(1-rest*.78)
      const left=max(-21,(x-w-12)*.6-1)
      const right=min(21,15+7*q)
      if(near){
        limb('upper3',-8,-16,left,-4)
        limb('upper3',7,-16,right,-6)
        return
      }
      arm(3,7,-16,right,-6,x+8,y+v)
      put('folds',x-w,y,0,w/20)
      put('button',x-w,y);put('keys',x,y)
      put('hand2',x+7,y+v,.1)
      arm(3,-8,-16,left,-4,x-w-4,y)
      put('hand2',x-w-4,y,-.5)
    }
  }
  function streetFigure(p,i,s,fan,stage,phase,beat,time,x,bob) {
    const side=s.side,depth=s.depth
    const first=side>=0?1:-1
    const tilt=.074*side*s.walk+.026*sin(beat*TAU)+s.cheer*sin(beat*PI*.5)*(i===2?-.11:.07)+.4*s.tilt
    const wind=.14*s.walk*sin(phase-.96)+.041*sin(time*4)
    const nod=.5*sin(beat*TAU-.4)+.4*s.drop
    const behind=depth<.25
    if(!fan&&behind){
      c.save()
      c.translate(x,-30+bob)
      c.rotate(tilt)
      streetInstrument(i,s,beat,stage,nod,false)
      c.restore()
    }
    streetFoot(fan,i,s,first,phase,x,bob-(fan?24:30))
    streetFoot(fan,i,s,-first,phase,x,bob-(fan?24:30))
    if(fan){streetListener(p,s,phase,beat,x,bob);return}
    c.translate(x,-30+bob)
    c.rotate(tilt)
    streetCoat(i,s,phase,beat,time,stage,nod,wind)
    streetInstrument(i,s,beat,stage,nod,behind)
    // Near profile the moving depth boundary sweeps across the torso. Keep
    // the whole instrument opaque as the forearm emerges on the other side.
    if(behind&&depth>-.22){
      const seam=20-40*soften((depth+.22)/.47)
      c.save()
      c.beginPath();c.rect(side<0?-seam-72:seam,-50,72,93);c.clip()
      streetInstrument(i,s,beat,stage,nod,false)
      c.restore()
    }
  }
  function draw(ctx,p) {
    if(!sheet)warm()
    c=ctx
    const {dx=0,dy=-1,id=0,dt=1/60,reduced=false,playing=true}=p
    const fan=p.kind==='fan',i=fan?-1:kinds.indexOf(p.kind)
    const stage=!i&&p.skin==='stage'
    const phase=TAU*(p.stride||0),time=reduced?0:p.t||0
    const beat=reduced?.11:playing||fan?p.beat||0:.13+.028*sin(time*3)
    const walk=min(1,p.walk||0)*(reduced?.4:1)
    const cheer=(p.cheer||p.expression==='cheer')&&!reduced?1:0
    const key=id*5+i+1
    let s=cast.get(key)
    if(!s||p.t<s.t-.1){
      s={dx,dy,walk,cheer,yaw:dx<-.23?-.85:.85,look:dx<-.23?-.85:.85,sign:dx<-.23?-1:1,
        tip:0,drop:0,tilt:0,shake:0,cue:0,shun:0}
      cast.set(key,s)
    }
    s.t=p.t
    const tick=min(.1,max(0,dt))
    if(p.street)steer(s,dx,dy,tick)
    acting(s,p.expression,tick,time)
    const k=1-exp(-tick*16)
    s.dx+=(dx-s.dx)*k
    s.dy+=(dy-s.dy)*k
    s.walk+=(walk-s.walk)*k
    s.cheer+=(cheer-s.cheer)*(1-exp(-tick*8))
    if(abs(s.dx)>.29)s.sign=Math.sign(s.dx)
    s.look+=(s.sign*(.85+.15*abs(s.dx))-s.look)*(1-exp(-tick*18))
    s.yaw+=(s.sign*(.82+.18*abs(s.dx))-s.yaw)*(1-exp(-tick*11))
    const size=(p.scale||1)*(fan?.83+.022*(id%3):1)
    c.save()
    c.translate(p.x,p.y);c.scale(size,size)
    put('contact',-4,-1,0,fan?1.41:1.94,fan?.47:.67)
    const pulse=sin(beat*TAU)
    const bob=s.walk*(cos(phase*2)-.45)*1.17+.61*pulse+.3*sin(time*3)+s.drop
    const x=s.walk*(s.dx*2.5+cos(phase)*1.16)+sin(beat*PI)*.68
    if(p.street){
      streetFigure(p,i,s,fan,stage,phase,beat,time,x,bob)
      c.restore()
      return
    }
    leg(fan,i,1,phase,s.walk,s.dx,s.dy,x,bob-(fan?24:30))
    leg(fan,i,-1,phase,s.walk,s.dx,s.dy,x,bob-(fan?24:30))
    if(fan)listener(p,s,phase,beat,x,bob)
    else {
      c.translate(x,-30+bob)
      c.rotate(.079*s.dx*s.walk+.024*pulse+s.cheer*sin(beat*PI*.5)*(i===2?-.11:.07)+.4*s.tilt)
      const wind=.13*s.walk*sin(phase-.9)+.041*sin(time*4)
      if(stage)put('tails',-3,-5,.14+wind)
      if(i===1)put('rain1',0,-2,.05+wind,1.1,1.15)
      if(i===3)put('pleats',0,-6,wind*.6)
      if((!i&&!stage)||i===2){
        c.save()
        c.translate(-4*s.yaw,-18)
        c.scale(s.yaw,1)
        put('scarf',0,0,.2*abs(s.dx)+wind)
        c.restore()
      }
      put('coat'+i,0,0)
      const nod=.51*sin(beat*TAU-.4)
      portrait(i,s,nod,stage,time,phase,beat)
      if(i===0)percussion(s,beat,stage)
      if(i===1)upright(s,beat)
      if(i===2)brass(s,beat,nod)
      if(i===3)accordion(s,beat)
    }
    c.restore()
  }
  return {warm,draw,clear}
}
