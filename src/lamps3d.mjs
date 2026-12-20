import * as T from './three.mjs'

const tau=Math.PI*2, {sin,cos}=Math
const iron=0x182641, petrol=0x136674, brass=0xf5ac46, copper=0xb55e30
const vec=(x,y,z)=>new T.Vector3(x,y,z)
const radial=(angle,r,y)=>vec(sin(angle)*r,y,cos(angle)*r)
const paints=new Map()

// Each foundry pattern or planting is one indexed, vertex-painted mesh.
// Only the shared instance transforms and the window lights change per frame.
function pattern() {
  const points=[],colors=[],tris=[]
  function row(n,previous,sample,loop=true) {
    const start=points.length/3
    for(let i=0;i<n;i++) {
      const [p,color,shade=1]=sample(i)
      points.push(p.x,p.y,p.z)
      let rgb=paints.get(color)
      if(!rgb) {
        rgb=new T.Color(color)
        paints.set(color,rgb)
      }
      colors.push(rgb.r*shade,rgb.g*shade,rgb.b*shade)
      if(previous && (loop || i<n-1)) {
        const a=start-n+i, b=start-n+(i+1)%n
        tris.push(a,b,a+n,b,b+n,a+n)
      }
    }
  }
  function turn(color,profile,n=20) {
    profile.forEach(([y,r,shade],j)=>{
      row(n,j,i=>[radial(tau*i/n,r,y),color,shade])
    })
  }
  function oval(color,center,w,h,d=w,n=10,m=6) {
    for(let j=0;j<=m;j++) {
      const b=(j/m-.5)*Math.PI
      row(n,j,i=>{
        const a=i*tau/n
        const offset=vec(w*sin(a)*cos(b),h*sin(b),d*cos(a)*cos(b))
        return [offset.add(center),color,.84+.16*sin(b)]
      })
    }
  }
  function curl(color,radius,line,steps,n=6) {
    // A few samples along a cast rib are enough. Transport its cross-section
    // directly along them, without an arc-length table per tiny stem.
    const curve=new T.CatmullRomCurve3(line)
    const spine=[]
    for(let j=0;j<=steps;j++) spine.push(curve.getPoint(j/steps))
    const tangent=vec(0,0,0),normal=vec(1,0,0),across=vec(0,0,0)
    for(let j=0;j<=steps;j++) {
      const t=j/steps,center=spine[j]
      tangent.subVectors(spine[Math.min(j+1,steps)],spine[Math.max(j-1,0)]).normalize()
      if(!j && Math.abs(tangent.x)>.9) normal.set(0,0,1)
      across.crossVectors(tangent,normal).normalize()
      normal.crossVectors(across,tangent)
      const r=typeof radius==='number' ? radius : radius(t)
      row(n,j,i=>{
        const a=i*tau/n
        const p=center.clone().addScaledVector(normal,r*cos(a))
        return [p.addScaledVector(across,r*sin(a)),color]
      })
    }
  }
  function finish() {
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(points,3))
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    g.setIndex(tris)
    g.computeVertexNormals()
    return g
  }
  return {row,turn,oval,curl,finish}
}

function ironwork() {
  const {turn,oval,curl,finish}=pattern()
  // Cast foot, fluted plinth, stem and gallery.
  turn(iron,[[0,8.3],[1.6,8.6],[2.6,8],[3,7],[4,6.7],[6,6.7],
    [7,6.3],[9,5.6],[19,4.72],[21,4.96],[22,5.47],[24,5.47],[25,4.45],
    [28,3.3],[31,3.06],[92,2.33],[96,3],[99,3.53],[101,6.6],[104,8.3],
    [106,8.64],[107,8],[107,.02]])
  for(let j=0;j<8;j++) {
    const a=j*tau/8
    curl(petrol,.52,[radial(a,5.61,9),radial(a,5.15,13),radial(a,4.62,21)],4)
    oval(brass,radial(a,6.58,5.16),.68,.68,.68,6,4)
  }
  turn(brass,[[6.61,6.46],[6.92,6.97],[7.68,6.92],[8.08,5.8]])
  turn(brass,[[21.34,4.94],[21.95,5.73],[24,5.68],[24.43,4.82]])
  turn(petrol,[[28,3.29],[30,3.28],[31,3.11],[85,2.62],[90,2.52]])
  turn(brass,[[30,3.19],[30.43,3.6],[31.69,3.58],[32.1,3.04],
    [82.3,2.42],[82.7,3.2],[84.4,3.19],[84.85,2.54]])

  // Scrolls return under the lamp bowl like small waves.
  for(let j=0;j<4;j++) {
    const side=j*tau/4
    const line=[[1.9,84],[4.2,88.5],[9.8,92.8],[12,96.6],[10.6,99.4],
      [7.8,99.6],[6.4,97.6],[7.35,95.8],[9.07,96.15]]
    curl(iron,1.07,line.map(([r,y])=>radial(side,r,y)),18)
    oval(brass,radial(side,9.07,96.15),1.48,1.48,1.48,8,5)
  }
  turn(brass,[[101.28,6.37],[102.48,8.7],[104.05,8.81],[104.86,8.13]])
  turn(iron,[[104.6,8.5],[105.12,9.6],[106.93,9.42],[107.4,7.35]])
  // Eight stiles expose four windows from any street approach.
  for(let j=0;j<8;j++) {
    const a=tau*(j+.5)/8
    curl(iron,.82,[radial(a,7.3,106),radial(a,9.54,115),radial(a,11.84,130)],7)
    oval(copper,radial(a,10.78,125),1.17,1.21,1.17,7,4)
  }
  turn(copper,[[123.76,10.62],[124.14,11.16],[125.24,11.32],[125.65,10.88]])
  turn(brass,[[128.4,11.63],[128.88,13.82],[130.54,14.26],[131.05,13.94]])
  turn(iron,[[130.63,13.96],[131.2,14.96],[132.97,14.76],[133.5,12.42]])
  turn(petrol,[[132.8,13.9],[134,12.8],[136,8.92],[138.3,6.2],[140.32,4.6],[141,3.44]])
  turn(brass,[[139.69,4.93],[140.18,5.26],[141.92,4.96],[142.18,1.7]])
  oval(iron,vec(0,143.48,0),2.72,2.82,2.72,14,8)
  turn(brass,[[145,1.17],[146,1.91],[148,1.18],[150,.02]],12)
  return finish()
}

function glass(index) {
  const {row,finish}=pattern()
  const slices=[[106.7,7.42,0xff9133],[109,8.04,0xffbe4a],[117,9.69,0xffefaa],
    [123,10.51,0xffdd74],[129.81,11.62,0xffb539]]
  for(const offset of [0,Math.PI]) {
    slices.forEach(([y,r,color],j)=>{
      row(5,j,i=>{
        const a=(index-.5+i*.25)*tau/8+offset
        return [radial(a,r,y),color,i===0||i===4?.73:1]
      },false)
    })
  }
  return finish()
}

function ceramic(blue) {
  const {turn,oval,curl,finish}=pattern()
  const body=blue?0x128b94:0xd4533c
  const lip=blue?0x44cfae:0xff9961
  turn(body,[[0,8,.42],[.4,8.54,.6],[1.9,8.86,.84],[2.91,8.48,.77],
    [4.56,9.7,.94],[9.5,11.33],[14.6,11.85],[16.83,11.71,.54],[17.64,11.49,.46]],24)
  turn(lip,[[15.41,11.7,.65],[15.96,12.77],[17.08,13.2],[19.78,13.15],
    [20.49,12.55],[20.59,11.35],[20.15,10.85],[18.09,10.54,.6]],24)
  turn(0x4b2434,[[18.16,10.84],[18.72,8.01],[18.87,.02]],24)
  turn(brass,[[3.04,8.63],[3.76,9.53],[4.69,9.86],[4.98,9.64]],24)
  turn(brass,[[14.21,11.71],[14.54,12.08],[15.22,12.13],[15.4,11.76]],24)
  for(let i=0;i<8;i++) {
    const angle=i*tau/8
    curl(blue?0x0c5973:0x9c3442,.43,[radial(angle,10.25,6.28),
      radial(angle,11.32,9.64),radial(angle,11.65,12.82)],4)
    oval(lip,radial(angle,11.69,12.57),.91,.93,.91,7,5)
  }
  return finish()
}

function planting(type) {
  const {row,curl,oval,finish}=pattern()
  const jade=[0x0e8075,0x13ae80,0x51d095,0x1a9e96,0x238973,0x77da88]
  const tree=type===2
  // Arched leaves with a central rib. The tip, edge and underside have
  // distinct normals, so the leaf still reads when seen from behind.
  function leaf(base,angle,reach,rise,bend,width,color) {
    const side=radial(angle+Math.PI/2,1,0)
    for(let j=0;j<=6;j++) {
      const t=j/6
      const p=radial(angle,reach*t**1.27,rise*t+bend*sin(Math.PI*t)).add(base)
      const tangent=radial(angle,1.27*reach*t**.27,rise+Math.PI*bend*cos(Math.PI*t))
      const across=side.clone().cross(tangent).normalize()
      const w=.04+width*sin(Math.PI*t)**.77
      row(8,j,i=>{
        const a=tau*i/8
        const v=p.clone().addScaledVector(side,w*sin(a))
        const rib=(i===4 ? -.11 : 0)+.25*cos(a)
        v.addScaledVector(across,w*rib)
        return [v,color,(.53+.56*t)*(i===4?1.37:i===0?.69:1)]
      })
    }
  }
  function flower(center,a,tilt,size,color) {
    const normal=radial(a,cos(tilt),sin(tilt))
    const side=radial(a+Math.PI/2,1,0)
    const vertical=normal.clone().cross(side)
    // A rolled edge and a deep petal throat surround the pollen bead.
    const rings=[[.15,-.46,.5],[.7,-.2,.71],[1,.24,.96],[.91,.53,1.16],
      [.59,.41,1.04],[.22,.09,.67]]
    rings.forEach(([r,h,light],j)=>{
      row(20,j,i=>{
        const b=tau*i/20
        const petal=.87+.19*cos(5*b)
        const p=center.clone().addScaledVector(normal,size*(h+.17*cos(5*b)))
        p.addScaledVector(side,r*size*petal*cos(b))
        p.addScaledVector(vertical,r*size*petal*sin(b))
        return [p,color,light]
      })
    })
    oval(0xffd251,center.clone().addScaledVector(normal,.48*size),
      .34*size,.34*size,.34*size,8,4)
  }
  // Outer tier hangs over the lip, inner tier spreads above the blossoms.
  for(let i=0;i<13;i++) {
    const a=i*tau/13
    leaf(radial(a,5.3,18.6),a,12.5+2*cos(i*4),1+5*sin(i*1.87),8+sin(i*3),
      3.21+.88*sin(i*4),jade[(i+1)%5])
  }
  for(let i=0;i<9;i++) {
    const a=i*tau/9+.56
    const h=tree?12+4*sin(i):type===0?29+8*cos(i*2):22+7*sin(i*2.36)
    leaf(radial(a,2,18.64),a,10+4*sin(i*2.1),h,7,3.6+.63*cos(i),jade[(i+2)%6])
  }
  for(let i=0;i<8;i++) {
    const a=i*tau/8+.14
    const tip=radial(a,13.4+1.5*cos(3*i),tree?27+2*sin(i):31+3.21*sin(2*i))
    curl(0x115a54,.61,[radial(a,3,18.4),radial(a,7.45,tip.y-2.81),tip],4,5)
    const peach=tree ? i%3===0 : i%2===0
    flower(tip,a,.41+.32*cos(2*i),3.83+.48*sin(i*2),peach?0xff9664:0xff3538)
  }
  if(tree) {
    // The florist's taller pots carry a branching standard with new growth.
    const bark=0x874634
    curl(bark,t=>2.1-1.15*t,[vec(0,17,0),vec(-2,30,1),vec(.8,42,-1),vec(1,58,0)],12,8)
    for(let i=0;i<5;i++) {
      const a=i*tau/5
      const crown=radial(a,10.74,46.5+4.32*cos(i*2.37))
      curl(bark,t=>1.17-.57*t,[vec(-.84,34,0),radial(a,6,39),crown],6)
      for(let j=0;j<6;j++) {
        const b=a+j*tau/6
        leaf(crown,b,8+1.52*sin(3*i+j),2.21+6.7*cos(3*j+i),4.7,3.4,jade[(j+i)%6])
      }
      flower(crown.clone().add(radial(a,6.48,4)),a,.45,4.61,i%2?0xff8a63:0xfa3741)
    }
    for(let i=0;i<7;i++) {
      const a=i*tau/7
      leaf(vec(.9,54,0),a,9+cos(i*3),4+5*sin(i*3.8),4.2,3.32,jade[i%6])
    }
    flower(vec(1.2,61,-.23),.8,1.38,4.8,0xff866e)
  } else {
    for(let i=0;i<5;i++) {
      const a=i*tau/5
      leaf(vec(0,19,0),a,5+sin(i),type===0 ? 39+sin(i*2)*4 : 29+sin(i*3)*6,
        4,3.8,jade[(i+1)%6])
    }
  }
  return finish()
}

function feather(color,stops) {
  // Straight alpha also works on the transparent layer above the painted road.
  const n=64, data=new Uint8Array(n*n*4)
  for(let j=0;j<n;j++) {
    for(let i=0;i<n;i++) {
      const r=Math.min(1,Math.hypot(2*i+1-n,2*j+1-n)/n)
      let k=1
      while(r>stops[k][0]) k++
      const [a,from]=stops[k-1], [b,to]=stops[k]
      const t=(r-a)/(b-a)
      const p=4*(j*n+i)
      data[p]=data[p+1]=data[p+2]=255
      data[p+3]=Math.round(255*(from+(to-from)*t))
    }
  }
  const texture=new T.DataTexture(data,n,n)
  texture.magFilter=texture.minFilter=T.LinearFilter
  texture.needsUpdate=true
  return new T.MeshBasicMaterial({color,map:texture,transparent:true,depthWrite:false})
}

export function makeFixtures(scene) {
  const solids=new T.MeshStandardMaterial({vertexColors:true,roughness:.71})
  const enamel=new T.MeshStandardMaterial({vertexColors:true,roughness:.57,metalness:.18})
  const batches=[]
  const transform=new T.Matrix4()
  const scale=new T.Vector3()
  function batch(geometry,material,order=0) {
    const group=new T.InstancedMesh(geometry,material,128)
    group.name='Wick Lane fixtures'
    group.count=0
    // The street renderer has already rejected off-camera and occluded anchors.
    group.frustumCulled=false
    group.renderOrder=order
    group.instanceMatrix.setUsage(T.DynamicDrawUsage)
    scene.add(group)
    batches.push(group)
    return group
  }
  const post=batch(ironwork(),enamel)
  const panes=[0,1,2,3].map(j=>batch(glass(j),new T.MeshBasicMaterial({vertexColors:true})))
  const pots=[batch(ceramic(true),solids),batch(ceramic(false),solids)]
  const plants=[0,1,2].map(i=>batch(planting(i),solids))
  const ground=new T.PlaneGeometry(2,2).rotateX(-Math.PI/2)
  const shade=batch(ground,feather(0x090a22,[[0,.93],[.41,.78],[.61,.33],[.87,.06],[1,0]]),2)
  const pool=batch(ground,feather(0xffb652,[[0,.37],[.38,.17],[.78,.05],[1,0]]),1)
  const glow=batch(new T.PlaneGeometry(2,2),
    feather(0xffbb54,[[0,.21],[.22,.24],[.35,.18],[.53,.09],[.81,.026],[1,0]]),3)

  function place(group,x,y,z,size,angle=0) {
    if(group.count>=group.instanceMatrix.count) return
    transform.makeRotationY(angle)
    transform.scale(scale.setScalar(size))
    transform.setPosition(x,y,z)
    group.setMatrixAt(group.count++,transform)
  }
  function update(lens,env,lights,planters) {
    for(const group of batches) group.count=0
    const beat=env.reduced ? 0 : env.beat||0
    const wave=env.reduced ? 0 : Math.cos(tau*beat)
    for(let i=0;i<4;i++) {
      // Follow the same four-count as the ferry, with a soft handoff.
      const pulse=(.5+.5*cos((beat-i)*Math.PI/2))**5
      panes[i].material.color.setRGB(1.4,.68+.89*pulse,.36+1.48*pulse)
    }
    glow.material.opacity=.92+.08*wave
    for(const {x,y} of lights) {
      place(post,x,0,y,1)
      for(const pane of panes) place(pane,x,0,y,1)
      place(shade,x,.1,y,19)
      place(pool,x,.03,y,85)
      const dx=lens.x-x, dz=lens.y-y
      const front=13/Math.max(1,Math.hypot(dx,dz))
      place(glow,x+dx*front,118+(lens.height-118)*front,y+dz*front,46,-lens.yaw)
    }
    for(const {x,y,size} of planters) {
      const type=size<.87 ? 0 : size>1.2 ? 2 : 1
      const angle=(x*.123+y*.193)%tau
      place(pots[type===0?0:1],x,0,y,size,angle)
      place(plants[type],x,0,y,size,angle)
      place(shade,x,.1,y,22*size)
    }
    for(const group of batches) {
      group.visible=group.count>0
      if(group.visible) group.instanceMatrix.needsUpdate=true
    }
  }
  return {update}
}
