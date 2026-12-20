// The last stage: bloom taken only from things brighter than paper, a curve
// that keeps colours saturated as they get bright, and a little print grain.
import * as T from '../three.mjs'

const tri=new T.BufferGeometry()
tri.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3))
const vs='varying vec2 uv; void main(){ uv=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }'.replaceAll('uv','vUv')
const pass=(fs,uniforms,extra={})=>new T.ShaderMaterial({vertexShader:vs,fragmentShader:'varying vec2 vUv;'+fs,uniforms,depthTest:false,depthWrite:false,...extra})
const half={type:T.HalfFloatType,depthBuffer:false}

export function createPost(renderer) {
  const scene=new T.Scene(), cam=new T.Camera(), mesh=new T.Mesh(tri); mesh.frustumCulled=false; scene.add(mesh)
  let main=null, chain=[], samples=4, levels=5, W=0,H=0, vw=0,vh=0, format='half'
  const part={value:new T.Vector2(1,1)}, edge={value:new T.Vector2(1,1)} // how much of the buffer is in use, and its last whole pixel
  const bright=pass('uniform sampler2D t; uniform vec2 p,part,edge; void main(){ vec3 c=vec3(0.); for(int i=0;i<4;i++){ vec2 o=vec2(float(i&1)*2.-1.,float(i>>1)*2.-1.)*p; vec3 s=min(texture2D(t,min(vUv*part+o,edge)).rgb,vec3(9.)); float l=max(s.r,max(s.g,s.b)); c+=s*smoothstep(.95,1.9,l)/(1.+l*.22); } gl_FragColor=vec4(c*.25,1.); }',{t:{value:null},p:{value:new T.Vector2()},part,edge})
  const down=pass('uniform sampler2D t; uniform vec2 p; void main(){ vec3 c=texture2D(t,vUv).rgb*4.; c+=texture2D(t,vUv+p).rgb+texture2D(t,vUv-p).rgb+texture2D(t,vUv+vec2(p.x,-p.y)).rgb+texture2D(t,vUv-vec2(p.x,-p.y)).rgb; gl_FragColor=vec4(c/8.,1.); }',{t:{value:null},p:{value:new T.Vector2()}})
  const up=pass('uniform sampler2D t; uniform vec2 p; uniform float k; void main(){ vec3 c=(texture2D(t,vUv+vec2(p.x,0.)).rgb+texture2D(t,vUv-vec2(p.x,0.)).rgb+texture2D(t,vUv+vec2(0.,p.y)).rgb+texture2D(t,vUv-vec2(0.,p.y)).rgb)*.25; gl_FragColor=vec4(c*k,1.); }',{t:{value:null},p:{value:new T.Vector2()},k:{value:1}},{transparent:true,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,blendEquation:T.AddEquation})
  const final=pass(`uniform sampler2D t,b; uniform float bloom,time,lift,dim,iris,crisp; uniform vec2 size,part,edge,p; uniform vec3 tint;
    float h(vec2 p){ vec3 a=fract(vec3(p.xyx)*.1031); a+=dot(a,a.yzx+33.33); return fract((a.x+a.y)*a.z); }
    vec3 curve(vec3 c){ // shoulder on the brightest channel, hue kept, whites only for real light
      float m=max(c.r,max(c.g,c.b)); float s=m<.62?m:.62+.38*(1.-exp(-(m-.62)/.55)); c*=s/max(m,1e-4);
      float w=smoothstep(1.5,7.,m); return mix(c,vec3(s),w*.5); }
    void main(){
      vec2 u=vUv*part; vec3 c=texture2D(t,min(u,edge)).rgb;
      // A smaller picture is stretched to the window. This gives its edges back, never beyond its neighbours.
      vec3 n=texture2D(t,min(u+vec2(0.,p.y),edge)).rgb, s=texture2D(t,max(u-vec2(0.,p.y),0.)).rgb, e=texture2D(t,min(u+vec2(p.x,0.),edge)).rgb, w=texture2D(t,max(u-vec2(p.x,0.),0.)).rgb;
      vec3 lo=min(min(n,s),min(e,min(w,c))), hi=max(max(n,s),max(e,max(w,c)));
      c=clamp(c+(c-(n+s+e+w)*.25)*crisp,lo,hi)+texture2D(b,vUv).rgb*bloom;
      vec2 q=(vUv-.5)*vec2(size.x/size.y,1.); float v=dot(q,q);
      c*=1.-.34*smoothstep(.18,1.15,v); c*=lift;
      c=curve(c);
      float l=dot(c,vec3(.25,.6,.15));
      c=mix(vec3(l),c,1.20); c+=vec3(.010,.006,.028)*(1.-l)*(1.-l); c=mix(c,c*tint,.5);
      c*=dim;
      if(iris<1.){ float d=length(q); c*=smoothstep(iris*1.2+.012,iris*1.2,d); }
      c=mix(c*12.92,1.055*pow(max(c,0.),vec3(1./2.4))-.055,step(.0031308,c));
      c+=(h(vUv*size+fract(time)*61.)-.5)*.018;
      gl_FragColor=vec4(c,1.); }`,{t:{value:null},b:{value:null},bloom:{value:.62},time:{value:0},lift:{value:1.12},dim:{value:1},iris:{value:1.5},size:{value:new T.Vector2()},part,edge,p:{value:new T.Vector2()},crisp:{value:.55},tint:{value:new T.Color(1,1,1)}})
  const draw=(m,to)=>{ mesh.material=m; renderer.setRenderTarget(to); renderer.render(scene,cam) }
  return {
    final:final.uniforms,
    // Buffers are made once for a window. use() then draws in a part of them,
    // so a change of sharpness costs nothing.
    resize(w,h,s=samples,n=levels,kind=format) {
      if(w===W&&h===H&&s===samples&&n===levels&&kind===format&&main) return
      W=w;H=h;samples=s;levels=n;format=kind; main?.dispose(); chain.forEach(c=>c.dispose())
      main=new T.WebGLRenderTarget(w,h,{...(kind==='small'?{type:T.UnsignedInt101111Type,format:T.RGBFormat}:{type:T.HalfFloatType}),samples:s}); chain=[]
      main.scissorTest=true
      let a=w>>1,b=h>>1; for(let i=0;i<n;i++) { chain.push(new T.WebGLRenderTarget(Math.max(2,a),Math.max(2,b),half)); a>>=1;b>>=1 }
      final.uniforms.size.value.set(w,h); final.uniforms.p.value.set(1/w,1/h); this.use(w,h)
    },
    use(w,h) { vw=w; vh=h; main.viewport.set(0,0,w,h); main.scissor.set(0,0,w,h); part.value.set(w/W,h/H); edge.value.set((w-.5)/W,(h-.5)/H) },
    // Every pass as something that can be compiled ahead of time.
    get passes() { return [bright,down,up,final] },
    get target() { return main },
    finish(to=null) {
      const t=main.texture
      bright.uniforms.t.value=t; bright.uniforms.p.value.set(1/W,1/H); draw(bright,chain[0])
      for(let i=1;i<chain.length;i++) { const s=chain[i-1]; down.uniforms.t.value=s.texture; down.uniforms.p.value.set(1/s.width,1/s.height); draw(down,chain[i]) }
      for(let i=chain.length-1;i>0;i--) { const s=chain[i]; up.uniforms.t.value=s.texture; up.uniforms.p.value.set(1/s.width,1/s.height); up.uniforms.k.value=.9; const keep=renderer.autoClear; renderer.autoClear=false; draw(up,chain[i-1]); renderer.autoClear=keep }
      final.uniforms.t.value=t; final.uniforms.b.value=chain[0].texture; draw(final,to)
    }
  }
}
