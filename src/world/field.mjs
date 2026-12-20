// Two pictures of the city seen from straight above.
//
// The plan is drawn once: distance to the kerb, shade beside walls, water and
// district. The field is drawn every frame: all the light lying on the ground
// near the parade, from lamps, windows, stages and beams. Any number of lights
// costs one small draw, and every material can read the result.
import * as T from '../three.mjs'
import {roads} from '../map.mjs'
import {bounds,districts} from '../districts.mjs'
import {waters,decks,houses,backs,lamps,dressing,rails} from './layout.mjs'
import {uniforms} from './bend.mjs'
import {shared} from './surfaces.mjs'

const quad=new T.BufferGeometry()
quad.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3)); quad.setIndex([0,1,2,0,2,3])

const minus=(a,b)=>{ // a rectangle with a bite taken out, as up to four others
  if(a[0]>=b[2]||a[2]<=b[0]||a[1]>=b[3]||a[3]<=b[1]) return [a]
  const t=Math.max(a[1],b[1]),u=Math.min(a[3],b[3]),o=[]
  if(a[1]<b[1]) o.push([a[0],a[1],a[2],b[1]])
  if(a[3]>b[3]) o.push([a[0],b[3],a[2],a[3]])
  if(a[0]<b[0]) o.push([a[0],t,b[0],u])
  if(a[2]>b[2]) o.push([b[2],t,a[2],u])
  return o
}
const inBounds=r=>[Math.max(r[0],bounds[0]-900),Math.max(r[1],bounds[1]-900),Math.min(r[2],bounds[2]+900),Math.min(r[3],bounds[3]+900)]
export function openWater() {
  let free=waters.map(w=>inBounds(w.rect))
  for(const d of decks) if(d.name!=='copper') free=free.flatMap(r=>minus(r,d.rect))
  return free
}

export function bakePlan(renderer) {
  const u=8, x0=bounds[0]-400, y0=bounds[1]-400, w=bounds[2]-bounds[0]+800, h=bounds[3]-bounds[1]+800
  const rt=new T.WebGLRenderTarget(Math.ceil(w/u),Math.ceil(h/u),{depthBuffer:false,format:T.RGBAFormat,type:T.UnsignedByteType})
  const list=[]
  const add=(r,pad,kind)=>list.push([(r[0]+r[2])/2,(r[1]+r[3])/2,(r[2]-r[0])/2,(r[3]-r[1])/2,pad,kind])
  list.push([x0+w/2,y0+h/2,w/2,h/2,0,3])
  roads.forEach(r=>add(r,64,0))
  houses.forEach(o=>{ const s=Math.abs(Math.sin(o.side))>.5, nx=Math.sin(o.side),ny=Math.cos(o.side),cx=o.x-nx*o.d/2,cy=o.y-ny*o.d/2,a=s?o.d/2:o.w/2,b=s?o.w/2:o.d/2; add([cx-a,cy-b,cx+a,cy+b],46,1) })
  backs.forEach(b=>add([b.x-b.w/2,b.y-b.d/2,b.x+b.w/2,b.y+b.d/2],46,1))
  lamps.forEach(l=>add([l.x-6,l.y-6,l.x+6,l.y+6],17,1))
  dressing.forEach(o=>{ if(!o.water) add([o.x-13,o.y-11,o.x+13,o.y+11],22,1) })
  rails.forEach(o=>{ const a=o.axis==='x'?o.length/2:5,b=o.axis==='x'?5:o.length/2,nx=Math.sin(o.side),ny=Math.cos(o.side); add([o.x-nx*(o.kind==='rail'?4:14)-a,o.y-ny*(o.kind==='rail'?4:14)-b,o.x-nx*(o.kind==='rail'?4:14)+a,o.y-ny*(o.kind==='rail'?4:14)+b],20,1) })
  openWater().forEach(r=>add(r,16,2))
  const g=new T.InstancedBufferGeometry(); g.index=quad.index; g.setAttribute('position',quad.attributes.position)
  g.setAttribute('a',new T.InstancedBufferAttribute(new Float32Array(list.flatMap(v=>v.slice(0,4))),4))
  g.setAttribute('b',new T.InstancedBufferAttribute(new Float32Array(list.flatMap(v=>v.slice(4))),2))
  const m=new T.ShaderMaterial({depthTest:false,depthWrite:false,transparent:true,blending:T.CustomBlending,blendEquation:T.MaxEquation,blendSrc:T.OneFactor,blendDst:T.OneFactor,
    uniforms:{o:{value:new T.Vector4(x0,y0,w,h)},c:{value:districts.map(d=>new T.Vector2(d.x,d.y))}},
    vertexShader:'attribute vec4 a; attribute vec2 b; uniform vec4 o; varying vec2 p; varying vec2 s; varying vec2 k; void main(){ s=a.zw; k=b; p=position.xy*(a.zw+b.x); vec2 q=(a.xy+p-o.xy)/o.zw*2.-1.; gl_Position=vec4(q,0.,1.); p=position.xy*(a.zw+b.x); }',
    fragmentShader:`varying vec2 p; varying vec2 s; varying vec2 k; uniform vec4 o; uniform vec2 c[7];
      void main(){ vec2 d=abs(p)-s; float dist=length(max(d,0.))+min(max(d.x,d.y),0.);
        if(k.y<.5) gl_FragColor=vec4(clamp(.5-dist/128.,0.,1.),0.,0.,0.);
        else if(k.y<1.5) gl_FragColor=vec4(0.,pow(clamp(1.-dist/k.x,0.,1.),1.8),0.,0.);
        else if(k.y<2.5) gl_FragColor=vec4(0.,0.,clamp(.53-dist/32.,0.,1.),0.);
        else { vec2 w=o.xy+o.zw*.5+p; float best=1e12,id=0.; for(int i=0;i<7;i++){ vec2 e=w-c[i]; float t=dot(e,e); if(t<best){best=t;id=float(i);} } gl_FragColor=vec4(0.,0.,0.,(id+.5)/8.); } }`})
  const scene=new T.Scene(), mesh=new T.Mesh(g,m); mesh.frustumCulled=false; scene.add(mesh)
  const keep=renderer.getRenderTarget(), clear=renderer.getClearColor(new T.Color()), alpha=renderer.getClearAlpha()
  renderer.setRenderTarget(rt); renderer.setClearColor(0,0); renderer.clear(); renderer.render(scene,new T.Camera())
  renderer.setRenderTarget(keep); renderer.setClearColor(clear,alpha)
  shared.uPlan.value=rt.texture; shared.uPlanRect.value.set(x0,y0,1/w,1/h)
  m.dispose(); g.dispose()
  return rt
}

// Shapes of light: 0 a pool, 1 a row of windows thrown on the street,
// 2 a lantern beam, 3 wakefulness only, 4 a hard-edged stage spot.
export const LIGHT={pool:0,windows:1,beam:2,awake:3,spot:4}
export class LightField {
  constructor(size=768,span=2700,max=640) {
    this.span=span; this.max=max; this.n=0; this.size=size
    this.rt=new T.WebGLRenderTarget(size,size,{depthBuffer:false,type:T.HalfFloatType,format:T.RGBAFormat})
    this.a=new Float32Array(max*4); this.b=new Float32Array(max*4); this.c=new Float32Array(max*4)
    const g=this.g=new T.InstancedBufferGeometry(); g.index=quad.index; g.setAttribute('position',quad.attributes.position)
    for(const k of ['a','b','c']) { const at=new T.InstancedBufferAttribute(this[k],4); at.setUsage(T.DynamicDrawUsage); g.setAttribute(k,at) }
    this.rect=new T.Vector4()
    const m=new T.ShaderMaterial({depthTest:false,depthWrite:false,transparent:true,blending:T.CustomBlending,blendEquation:T.AddEquation,blendSrc:T.OneFactor,blendDst:T.OneFactor,
      blendEquationAlpha:T.MaxEquation,blendSrcAlpha:T.OneFactor,blendDstAlpha:T.OneFactor,uniforms:{r:{value:this.rect}},
      vertexShader:`attribute vec4 a,b,c; uniform vec4 r; varying vec2 p; varying vec4 k; varying vec2 z; void main(){ p=position.xy; k=c; z=vec2(b.y,a.z/a.w);
        vec2 q=p*a.zw; float s=sin(b.x),e=cos(b.x); q=vec2(e*q.x+s*q.y,-s*q.x+e*q.y); gl_Position=vec4((a.xy+q-r.xy)*r.z*2.,0.,1.); }`,
      fragmentShader:`varying vec2 p; varying vec4 k; varying vec2 z; void main(){ float t=z.x, v=0., d=length(p);
        if(t<.5) { v=pow(max(0.,1.-d*d),2.2); v+=.7*exp(-d*d*14.); }
        else if(t<1.5) { float y=p.y*.5+.5; float w=1.+y*.22; float x=p.x*w; float n=max(1.,floor(z.y*2.4+.5)); float f=abs(fract((x*.5+.5)*n)-.5);
          float bar=smoothstep(.40,.31,f)*(1.-.45*smoothstep(.035,.0,f)); float rows=smoothstep(.02,.07,y)*smoothstep(.62,.48,y)*(1.-.5*smoothstep(.025,0.,abs(y-.27)));
          v=bar*rows*1.25*(1.-y*.8)+.34*pow(1.-y,2.)*smoothstep(1.,.55,abs(p.x))*smoothstep(0.,.05,y); v*=step(abs(x),1.); }
        else if(t<2.5) { float y=p.y*.5+.5; v=smoothstep(1.,.55,abs(p.x)/max(.02,y*.92+.05))*(1.-smoothstep(.55,1.,y))*(.45+.8*exp(-y*3.)); v+=smoothstep(.16,.0,abs(abs(p.x)/max(.02,y*.92+.05)-.82))*.25*(1.-smoothstep(.5,.9,y)); }
        else if(t>3.5) v=smoothstep(1.,.93,d)*(.8+.2*d);
        float aw=t>2.5&&t<3.5?smoothstep(1.,.45,d):t<.5?smoothstep(1.,.3,d):v*.5;
        gl_FragColor=vec4(k.rgb*v*step(t,2.9)+k.rgb*v*step(3.5,t),aw*k.a); }`})
    this.scene=new T.Scene(); const mesh=new T.Mesh(g,m); mesh.frustumCulled=false; this.scene.add(mesh); this.cam=new T.Camera()
  }
  begin(x,y) {
    const s=this.span/this.size; this.n=0
    this.rect.set(Math.round(x/s)*s,Math.round(y/s)*s,1/this.span,1)
  }
  // x, y centre; w, h half sizes; angle as everywhere; rgb light; awake 0..1
  add(type,x,y,w,h,angle,r,g,b,awake=0) {
    if(this.n>=this.max) return
    const q=this.rect,s=this.span/2+Math.max(w,h)
    if(Math.abs(x-q.x)>s||Math.abs(y-q.y)>s) return
    const i=this.n++*4
    this.a[i]=x;this.a[i+1]=y;this.a[i+2]=w;this.a[i+3]=h;this.b[i]=angle;this.b[i+1]=type
    this.c[i]=r;this.c[i+1]=g;this.c[i+2]=b;this.c[i+3]=awake
  }
  draw(renderer) {
    for(const k of ['a','b','c']) { const at=this.g.attributes[k]; at.clearUpdateRanges(); at.addUpdateRange(0,this.n*4); at.needsUpdate=true }
    this.g.instanceCount=this.n
    renderer.setRenderTarget(this.rt); renderer.setClearColor(0,0); renderer.clear(); renderer.render(this.scene,this.cam); renderer.setRenderTarget(null)
    uniforms.uField.value=this.rt.texture; uniforms.uFieldRect.value.copy(this.rect)
  }
}
