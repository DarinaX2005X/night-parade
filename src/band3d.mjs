// One orthographic composition pass over the perspective street. Keep the
// same projected sole contacts on the canvas and in the live depth buffer.
import {makeLaunch} from './launch3d.mjs'
import {makeFixtures} from './lamps3d.mjs'
import {makeWick} from './wick3d.mjs'
import {makeAudience} from './audience3d.mjs'
import * as T from './three.mjs'
import {makeHead} from './head3d.mjs'
import {makeBody} from './body3d.mjs'
import {makeInstrument} from './players3d.mjs'

const pi=Math.PI
const materials=new Map()

// Weld immobile trim within each animated joint. Preserve indexed data,
// vertex-painted surfaces, decals, arbitrary changing meshes and group pivots.
function bake(root){
 const groups=[]
 root.traverse(o=>{if(o.isGroup)groups.push(o)})
 for(const group of groups){
   const batches=new Map()
   for(const mesh of group.children){
     const m=mesh.material
     if(!mesh.isMesh||mesh.userData.dynamic||mesh.isSkinnedMesh||!mesh.visible||
       !m?.color||m.transparent||m.map||m.vertexColors||m.emissive?.getHex()||
       !mesh.geometry.attributes.normal||mesh.scale.x*mesh.scale.y*mesh.scale.z<=0)continue
     const key=[m.side,m.isMeshBasicMaterial?'flat':m.metalness>.1?'metal':'cloth'].join(':')
     if(!batches.has(key))batches.set(key,[])
     batches.get(key).push(mesh)
   }
   for(const [key,meshes] of batches){
     if(meshes.length<2)continue
     const count=meshes.reduce((n,m)=>n+m.geometry.attributes.position.count,0)
     const xyz=new Float32Array(3*count),rgb=new Float32Array(3*count),normal=new Float32Array(3*count)
     const indices=[]
     let base=0
     for(const mesh of meshes){
       mesh.updateMatrix()
       const geo=mesh.geometry, c=mesh.material.color
       const mat=new T.Matrix3().getNormalMatrix(mesh.matrix)
       const point=new T.Vector3(),n=geo.attributes.position.count
       for(let i=0;i<n;i++){
         const off=(base+i)*3
         point.fromBufferAttribute(geo.attributes.position,i).applyMatrix4(mesh.matrix).toArray(xyz,off)
         point.fromBufferAttribute(geo.attributes.normal,i).applyNormalMatrix(mat).toArray(normal,off)
         c.toArray(rgb,off)
       }
       const len=geo.index?.count??n
       for(let i=0;i<len;i++)indices.push(base+(geo.index?geo.index.getX(i):i))
       base+=n
       group.remove(mesh)
     }
     const geom=new T.BufferGeometry()
     geom.setAttribute('position',new T.BufferAttribute(xyz,3))
     geom.setAttribute('color',new T.BufferAttribute(rgb,3))
     geom.setAttribute('normal',new T.BufferAttribute(normal,3))
     geom.setIndex(indices)
     if(!materials.has(key)){
       const opts={side:meshes[0].material.side,vertexColors:true}
       const metal=key.endsWith('metal')
       materials.set(key,key.endsWith('flat')?new T.MeshBasicMaterial(opts):
          new T.MeshStandardMaterial({...opts,metalness:metal?.23:0,roughness:metal?.45:.77}))
     }
     group.add(new T.Mesh(geom,materials.get(key)))
   }
 }
}

function performer(kind,stage){
 const head=makeHead(kind,stage), body=makeBody(kind,stage), prop=makeInstrument(kind,stage)
 const root=new T.Group(),rig=new T.Group(),pivot=new T.Group(),chest=new T.Group()
 root.add(rig);rig.add(body.root,pivot);pivot.add(chest)
 chest.add(body.upper,head.root,prop.root)
 chest.position.y=-30
 bake(root)
 let angle
 function pose(p){
   const desired=Math.atan2(p.dx,p.dy)
   if(angle==null||p.reset||p.reduced)angle=desired
   const step=desired-angle
   angle+=Math.atan2(Math.sin(step),Math.cos(step))*(1-Math.exp(-p.dt*16))
   const phase=p.stride*2*pi, drumming=Math.sin(p.beat*2*pi)
   const bob=p.reduced?0:(Math.cos(phase*2)-.38)*1.12*p.walk+drumming*.39
   const weight=Math.sin(phase)*p.walk
   const flourish=p.expression==='lead'||p.expression==='answer'
   const hop=p.reduced?0:(p.cheer||flourish?Math.pow(Math.max(0,drumming),2)*2.6:0)
   rig.rotation.y=angle
   rig.position.y=hop
   pivot.position.set(.63*weight,30+bob,0)
   pivot.rotation.z=weight*.052+(p.reduced?0:drumming*.022)
   pivot.rotation.x=p.walk*.065+(p.expression==='listen'?.11:0)
   const motion={...p,bob}
   body.animate(motion);head.animate(motion);prop.animate(motion)
 }
 return {root,pose}
}

export function createBand(){
 const canvas=document.createElement('canvas')
 canvas.className='livePlayers';canvas.setAttribute('aria-hidden','true')
 const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'high-performance',premultipliedAlpha:true})
 if(!gl)return null
 const renderer=new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true})
 renderer.setClearColor(0,0)
 renderer.outputColorSpace=T.SRGBColorSpace
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,6000)
 camera.position.z=2200
 const dawn=new T.HemisphereLight(0xfff4db,0xc6b5eb,1.85)
 const key=new T.DirectionalLight(0xfff0cc,2.05)
 key.position.set(-5,8,6)
 const edge=new T.DirectionalLight(0x8adaff,2.2)
 edge.position.set(3,4,-4)
 const foot=new T.DirectionalLight(0xff8668,.45)
 foot.position.set(1,-1,2)
 scene.add(dawn,key,edge,foot)
 const audience=makeAudience(scene)
 const streetCamera=new T.PerspectiveCamera()
 const district=new T.Group()
 scene.add(district)
 let lamps,wick,ferry,street=false
 function town(lens,env,visible){
   if(!lamps){
     lamps=makeFixtures(district)
     wick=makeWick(district)
     ferry=makeLaunch(district)
   }
   district.visible=true;street=true
   const {x,y,height,w,h,horizon,focal,near,far,yaw}=lens
   streetCamera.position.set(x,height,y)
   streetCamera.rotation.y=-yaw
   const u=near/focal
   streetCamera.projectionMatrix.makePerspective(-w*u/2,w*u/2,horizon*u,(horizon-h)*u,near,far)
   streetCamera.projectionMatrixInverse.copy(streetCamera.projectionMatrix).invert()
   lamps.update(lens,env,visible.lights,visible.planters)
   wick.update(lens,env,visible.houses)
   ferry.update(lens,env)
   if(Math.abs(env.lead.x)>1080||env.lead.y< -420||env.lead.y>1700)ferry.root.visible=false
 }
 const parts=new Map()
 let w=0,h=0,pixel=0,tick=0,used=0,reset=true
 function begin(anchor,width,height){
   if(!width||!height||gl.isContextLost()){canvas.hidden=true;return false}
   if(canvas.previousElementSibling!==anchor||canvas.hidden){anchor.after(canvas);reset=true}
   const r=Math.min(window.devicePixelRatio||1,1.75,2200/Math.max(width,height))
   if(w!==width||h!==height||r!==pixel){
     w=width;h=height;pixel=r
     renderer.setPixelRatio(r);renderer.setSize(w,h,false)
     camera.left=-w/2;camera.right=w/2;camera.top=h/2;camera.bottom=-h/2;camera.updateProjectionMatrix()
   }
   canvas.hidden=false
   for(const {root} of parts.values())root.visible=false
   street=false;district.visible=false
   audience.begin()
   tick++;used=0
   return true
 }
 function add(p){
   if(p.kind==='fan'){
     audience.add(street?{...p,reset}:{...p,x:p.x-w/2,y:h/2-p.y,z:380-(p.distance||0),reset})
     used++
     return
   }
   const k=p.kind+(p.skin==='stage'?'.gala':'.street')
   if(!parts.has(k)){
     const actor=performer(p.kind,p.skin==='stage')
     parts.set(k,actor);scene.add(actor.root)
   }
   const actor=parts.get(k)
   actor.root.visible=true
   if(street)actor.root.position.set(p.x,p.y,p.z)
   else actor.root.position.set(p.x-w/2,h/2-p.y,380-(p.distance||0))
   actor.root.scale.setScalar(p.scale)
   actor.root.rotation.set(p.pitch??.14,0,-(p.roll||0),'ZXY')
   actor.pose({...p,reset:reset||actor.last!==tick-1})
   actor.last=tick;used++
 }
 function end(){
   audience.end()
   if(!used)return hide()
   reset=false
   renderer.render(scene,street?streetCamera:camera)
 }
 function hide(){canvas.hidden=true}
 function prepare(kind){
   const key=kind+'.street'
   if(parts.has(key))return
   const actor=performer(kind,false)
   actor.root.visible=false
   parts.set(key,actor);scene.add(actor.root)
 }
 return {begin,add,end,hide,town,shops:true,prepare}
}
