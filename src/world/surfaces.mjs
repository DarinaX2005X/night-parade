// The materials of the city. Walls and props share one, all windows and signs
// another, then paving, water and sky. Each runs through bendMaterial.
import * as T from '../three.mjs'
import {bendMaterial,uniforms,fieldFragment,bendVertex} from './bend.mjs'
import {districts as keys} from './palette.mjs'
import {districts} from '../districts.mjs'

// One texel per house, lamp and landmark: wakefulness, seconds since waking
// (-1 asleep), the flash of a passing ring, and a spare.
export const STATES=2048, LAMP0=1000, VENUE0=1900, ALWAYS=2047
export const stateData=new Float32Array(STATES*4)
for(let i=0;i<STATES;i++) stateData[i*4+1]=-1
stateData.set([1,60,0,0],ALWAYS*4)
export const stateMap=new T.DataTexture(stateData,64,STATES/64,T.RGBAFormat,T.FloatType)
stateMap.needsUpdate=true

const col=c=>new T.Color(c)
export const shared={
  uState:{value:stateMap}, uPulse:{value:0}, uQuiet:{value:0}, // pulse of the beat, reduced motion
  uCut:uniforms.uCut,
  uPlan:{value:null}, uPlanRect:{value:new T.Vector4(0,0,1,1)},
  uMirror:{value:null}, uMirrorOn:{value:0}, uScreen:{value:new T.Vector2(1280,800)},
  uSky0:{value:col(keys.moon.sky[0])}, uSky1:{value:col(keys.moon.sky[1])}, uSky2:{value:col(keys.moon.sky[2])},
  uMoonDisc:{value:new T.Vector3(-.4,.13,-.9).normalize()}, uMoonSize:{value:.142}, uMoonA:{value:col('#ffb444')}, uMoonB:{value:col('#e0452f')},
  uWater:{value:col(keys.moon.water)}, uRain:{value:0}, uSigns:{value:null},
  uPaveA:{value:districts.map(d=>col(keys[d.id].ground[0]))}, uPaveB:{value:districts.map(d=>col(keys[d.id].ground[1]))},
  uPulseRing:{value:0}
}

const stateGlsl=/* glsl */`
uniform sampler2D uState; uniform float uPulse, uQuiet;
vec4 npState(float i){ int k=int(i+.5); return texelFetch(uState,ivec2(k&63,k>>6),0); }
float npSwing(float t){ return t<=0.?0.:1.-exp(-t*4.6)*cos(t*10.5); }
`
const moves=/* glsl */`
attribute vec4 fx; attribute vec4 tint; attribute vec4 aux;
uniform float uTimeV, uBeatV;
varying vec4 vTint; varying vec3 vAux;
${stateGlsl}
void npMove(inout vec3 p, inout vec3 n){
  float kind=floor(fx.y), ph=fract(fx.y);
  vTint=tint; vAux=vec3(aux.x,aux.y*4.,0.);
  if(kind<.5) return;
  vec4 s=npState(fx.x);
  float open=npSwing((s.g-ph*.85+.05)*1.25)*smoothstep(0.,.4,s.r);
  if(kind<2.5){
    float sg=kind<1.5?-1.:1.;
    float a=sg*(open*2.72+(uPulse*.05*s.r+s.b*.22)*(1.-uQuiet));
    vec2 q=p.xz-fx.zw; float c=cos(a), e=sin(a);
    p.xz=fx.zw+vec2(c*q.x+e*q.y,-e*q.x+c*q.y);
    n.xz=vec2(c*n.x+e*n.z,-e*n.x+c*n.z);
  } else if(kind<3.5){
    float w=tint.a*(1.-uQuiet*.8);
    float g=sin(uTimeV*2.1+(p.x+p.z)*.045+ph*40.)+.5*sin(uTimeV*3.7+p.y*.06+ph*17.);
    p+=n*g*w*4.5*(1.+s.b*2.);
  } else if(kind<4.5){
    vAux.y*=s.r*(1.+uPulse*.12)+s.b*.4;
  } else if(kind<5.5){
    float o=mix(.1,1.,npSwing(s.g-ph*.6)*smoothstep(0.,.4,s.r));
    p.y=fx.z+(p.y-fx.z)*o;
    p+=n*sin(uTimeV*2.3+(p.x+p.z)*.06+ph*30.)*tint.a*4.*(1.-uQuiet*.8);
  } else if(kind<6.5){
    float o=npSwing(s.g-ph*.8-.35)*smoothstep(0.,.4,s.r);
    vec2 d=vec2(sin(fx.w),cos(fx.w));
    float b=(1.-uQuiet)*s.r;
    p.y-=(1.-o)*74.;
    p.xz+=d*(o*9.-9.+pow(abs(sin(uBeatV*3.14159)),.7)*3.*b);
    p.y+=abs(sin(uBeatV*3.14159))*2.6*b;
    p.xz+=vec2(d.y,-d.x)*sin(uBeatV*1.5708+ph*6.)*(p.y-fx.z)*.10*b;
    if(o<.02) p=vec3(p.x,-4000.,p.z);
  } else if(kind<7.5){
    float a=(sin(uTimeV*1.5+ph*20.)*.035+s.b*.22*sin(uTimeV*14.))*(1.-uQuiet);
    p.xz+=vec2(sin(fx.w),cos(fx.w))*(fx.z-p.y)*a;
  } else if(kind<8.5){
    float a=(sin(uTimeV*1.3+ph*30.+p.x*.02)+.4*sin(uTimeV*2.9+p.z*.05))*(1.-uQuiet*.7);
    p.xz+=vec2(a,a*.6)*tint.a*5.;
  } else if(kind<9.5){
    p.y+=(sin(uTimeV*1.1+ph*9.)*2.6)*(1.-uQuiet*.6);
    p.xz+=vec2(cos(uTimeV*.6+ph*9.),sin(uTimeV*.8+ph*5.))*(p.y+30.)*.02;
  } else {
    p.y+=abs(sin(uBeatV*3.14159))*3.*s.r*(1.-uQuiet)*tint.a;
  }
}
`
const extra={...shared,uTimeV:uniforms.uTime,uBeatV:uniforms.uBeat}

// Walls that come between the lens and the lead dissolve in a fine screen.
const cut=/* glsl */`
void npCutaway(vec3 p){
  if(uCut.w<.5) return;
  vec3 e=uEye, a=uCut.xyz-e; float L=length(a); a/=L;
  vec3 q=p-e; float t=dot(q,a), side=length(q-a*t);
  float k=smoothstep(70.,150.,length(q));
  if(t>0.&&t<L-52.) k=min(k,smoothstep(34.,78.,side));
  // With a wall at her back the fourth wall goes, as in a theatre.
  if(uCut.w>1.&&p.y>7.) k=min(k,mix(1.,smoothstep(-9.,0.,t-(L-46.)),uCut.w-1.));
  if(k<npDither(gl_FragCoord.xy)) discard;
}
`
export function cityMaterial({cutaway=true}={}) {
  const m=new T.MeshStandardMaterial({roughness:.6,metalness:0})
  m.onBeforeCompile=s=>{
    s.vertexShader=s.vertexShader.replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nvec3 npP=position; npMove(npP,objectNormal);')
      .replace('#include <begin_vertex>','vec3 transformed=npP;')
    s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(.92,.2,vAux.x);')
  }
  return bendMaterial(m,{name:'city'+cutaway,rim:.34,glow:.66,sleep:.72,extra,vhead:moves,
    head:'varying vec4 vTint; varying vec3 vAux; uniform vec3 uSky0,uSky1;\n'+(cutaway?cut:''),
    albedo:(cutaway?'npCutaway(vNp);':'')+`
      diffuseColor.rgb=pow(vTint.rgb*vTint.rgb,vec3(1.28))*mix(.46,1.,smoothstep(-6.,64.,vNp.y))*mix(.5,1.,smoothstep(-2.,11.,vNp.y));`,
    emit:'totalEmissiveRadiance+=diffuseColor.rgb*vAux.y;',
    after:`{
      vec3 npV=normalize(vViewPosition); vec3 npR=normalize((vec4(reflect(-npV,normal),0.)*viewMatrix).xyz);
      float npE=.05+.6*pow(1.-clamp(dot(normal,npV),0.,1.),4.);
      vec3 npS=mix(npHazeColor(npR)*1.25,uSky1,smoothstep(0.,.55,abs(npR.y)));
      npS+=npField(vNp.xz+npR.xz*120.).rgb*.55*step(0.,1.-abs(npR.y));
      outgoingLight+=npS*npE*vAux.x*vAux.x;
    }`})
}
export function cityDepth() {
  const m=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking})
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,extra)
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+moves)
      .replace('#include <begin_vertex>','vec3 transformed=position; vec3 npQ=vec3(0.,0.,1.); npMove(transformed,npQ);')
  }
  return m
}

// Windows. Behind each pane is a room worked out from the viewing angle, with
// its own wallpaper, lamp and furniture. Signs and back windows share the
// program so a block needs a single draw for all of them.
export class Panes {
  constructor() { this.p=[]; this.n=[]; this.q=[]; this.w=[]; this.i=[] }
  // centre x, bottom y, z in the facade's frame given by a Forge
  add(forge,x,y,z,w,h,{state=ALWAYS,seed=0,kind=0,arg=0,phase=0}={}) {
    const o=this.p.length/3
    for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]) {
      this.p.push(...forge.world(x+(u-.5)*w,y+v*h,z)); this.q.push(u,v,w,h)
      const m=forge.m,l=Math.hypot(m[2],m[6],m[10]); this.n.push(m[2]/l,m[6]/l,m[10]/l); this.w.push(state,seed%1,kind+Math.min(.99,phase),arg)
    }
    this.i.push(o,o+1,o+2,o,o+2,o+3)
  }
  geometry() {
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(this.p,3)); g.setAttribute('normal',new T.Float32BufferAttribute(this.n,3))
    g.setAttribute('pane',new T.Float32BufferAttribute(this.q,4)); g.setAttribute('who',new T.Float32BufferAttribute(this.w,4))
    g.setIndex(this.i); return g
  }
}
export const PANE={room:0,shop:1,sign:2,leaf:3,far:4,arch:5,rose:6,bill:7}
export function glassMaterial() {
  const m=new T.MeshBasicMaterial({color:'#ffffff'})
  return bendMaterial(m,{name:'glass',extra,
    vhead:`attribute vec4 pane,who; varying vec4 vPane,vWho; varying vec3 vNorm; varying vec3 vOn; ${stateGlsl}`,
    vertex:`vPane=pane; vWho=who; vNorm=normal; { vec4 s=npState(who.x); float ph=fract(who.z);
      float t=s.g-ph*.85; float on=smoothstep(0.,.10,t)*(1.+1.1*exp(-max(t-.05,0.)*4.5))*smoothstep(0.,.4,s.r);
      vOn=vec3(on*(1.+uPulse*.07*(1.-uQuiet)),s.b,smoothstep(0.,1.1,t)); }`,
    head:`varying vec4 vPane,vWho; varying vec3 vNorm; varying vec3 vOn; uniform sampler2D uSigns; uniform vec3 uSky1,uSky2,uMoonDisc; ${cut}
      float h1(float n){ return fract(sin(n*91.7)*4375.5); }
      float blob(vec2 p,vec2 c,vec2 r){ return smoothstep(1.08,.92,length((p-c)/r)); }
      float plate(vec2 p,vec2 c,vec2 r){ vec2 d=abs(p-c)-r; return smoothstep(.8,-.8,max(d.x,d.y)); }`,
    albedo:`npCutaway(vNp);
      vec2 uv=vPane.xy, sz=vPane.zw, p=uv*sz; float seed=vWho.y, kind=floor(vWho.z+.002);
      vec3 V=normalize(vNp-uEye), N=normalize(vNorm), R=vec3(N.z,0.,-N.x);
      vec3 d=vec3(dot(V,R),V.y,max(.06,dot(V,-N)));
      vec3 refl=reflect(V,N);
      float fres=.10+.8*pow(1.-clamp(d.z,0.,1.),3.);
      vec3 sky=mix(npHazeColor(refl),uSky1,smoothstep(0.,.5,refl.y));
      sky+=vec3(1.,.62,.38)*pow(max(dot(refl,uMoonDisc),0.),40.)*2.;
      float slash=smoothstep(.02,0.,abs(fract((uv.x+uv.y*.55+seed)*.9)-.5)-.07);
      vec3 cold=vec3(.018,.02,.075)+sky*fres*.8+vec3(.05,.07,.16)*slash;
      vec3 c=cold; float on=vOn.x;
      vec3 warm=seed<.60?vec3(1.,.55,.17):seed<.74?vec3(1.,.36,.2):seed<.86?vec3(1.,.72,.36):seed<.94?vec3(.36,.95,.72):vec3(.75,.5,1.);
      if(kind<.5||(kind>4.5&&kind<6.5)){ // a room
        float D=58., wide=sz.x*1.5, tall=sz.y*1.35;
        vec2 o=p+vec2((wide-sz.x)*.5,(tall-sz.y)*.35);
        float tb=D/d.z, tx=((d.x>0.?wide:0.)-o.x)/(abs(d.x)<1e-4?1e-4:d.x), ty=((d.y>0.?tall:0.)-o.y)/(abs(d.y)<1e-4?1e-4:d.y);
        float t=min(tb,min(tx,ty)); vec3 q=vec3(o+d.xy*t,d.z*t);
        vec3 wall=mix(warm,vec3(1.,.9,.7),.18)*(.62+.38*h1(seed*7.));
        vec3 room;
        if(t==tb){ room=wall*(.75+.25*step(.5,fract(q.x*.09+seed)));
          float f=h1(seed*31.);
          float dark=f<.3?max(plate(q.xy,vec2(wide*.25,tall*.3),vec2(11.,tall*.3)),plate(q.xy,vec2(wide*.72,tall*.62),vec2(9.,7.)))
            :f<.6?max(blob(q.xy,vec2(wide*.74,tall*.5),vec2(13.,17.)),plate(q.xy,vec2(wide*.74,tall*.16),vec2(7.,tall*.16)))
            :max(plate(q.xy,vec2(wide*.5,tall*.17),vec2(wide*.4,tall*.17)),blob(q.xy,vec2(wide*.3,tall*.44),vec2(8.,11.)));
          room=mix(room,wall*vec3(.34,.16,.22),dark*.85);
        } else if(t==tx) room=wall*vec3(.66,.5,.56); else room=d.y>0.?wall*1.08:wall*vec3(.42,.24,.26);
        vec2 lp=o+d.xy*(30./d.z)-vec2(wide*(.35+.3*h1(seed*3.)),tall*.76);
        float ld=length(lp*vec2(1.,1.25));
        room*=.62+1.5*exp(-ld*ld/700.); room+=vec3(1.,.85,.55)*smoothstep(8.5,6.5,ld)*1.6;
        float side=min(uv.x,1.-uv.x)*sz.x, drape=(5.+5.*h1(seed*13.))*(1.+.5*smoothstep(1.,0.,uv.y));
        float fold=.7+.3*sin(side*1.7);
        vec3 cloth=h1(seed*17.)<.35?vec3(.9,.2,.2):h1(seed*17.)<.65?vec3(.16,.55,.5):vec3(1.,.8,.52);
        room=mix(room,cloth*fold*(.45+.5*warm),smoothstep(drape+1.2,drape-1.2,side));
        float blind=mix(1.,.06+.24*h1(seed*23.),vOn.z);
        if(1.-uv.y<blind) room=mix(room,vec3(1.,.82,.55)*(.55+.2*step(.5,fract(p.y*.16)))*warm,.9);
        c=mix(cold,room*1.75+sky*fres*.18,clamp(on,0.,1.))*max(1.,mix(1.,on,.6));
        float night=step(.93,h1(seed*53.))*(1.-clamp(on,0.,1.));
        c+=vec3(.16,.13,.42)*night*exp(-length(uv-vec2(.5,.3))*2.4);
        if(kind>4.5&&kind<5.5){ vec2 a=vec2((uv.x-.5)*sz.x,p.y-(sz.y-sz.x*.5)); if(a.y>0.&&length(a)>sz.x*.5) discard; }
        if(kind>5.5){ if(length((uv-.5)*2.)>1.) discard; }
      } else if(kind<1.5){ // a shop: shelves of goods
        vec2 o=p+d.xy*(26./d.z); float row=floor(o.y/21.), k=floor(o.x/13.+h1(row+seed*9.)*3.);
        float g=h1(k*3.1+row*17.+seed*50.);
        vec2 cellp=vec2(fract(o.x/13.+h1(row+seed*9.)*3.)*13.-6.5,mod(o.y,21.));
        float item=blob(cellp,vec2(0.,6.+3.*g),vec2(3.4+2.2*g,6.+4.*g));
        vec3 good=g<.25?vec3(1.,.3,.2):g<.5?vec3(.2,.75,.65):g<.75?vec3(1.,.72,.25):vec3(.8,.75,1.);
        vec3 room=mix(vec3(1.,.66,.3),warm,.4)*(.55+.45*smoothstep(0.,sz.y,o.y));
        room=mix(room,vec3(.36,.15,.16),step(cellp.y,2.2));
        room=mix(room,good*.9,item*step(g,.86));
        float top=exp(-pow((sz.y-p.y)/22.,2.)); room+=vec3(1.,.75,.4)*top*.8;
        c=mix(cold,room*1.55+sky*fres*.2,clamp(on,0.,1.))*max(1.,mix(1.,on,.5));
      } else if(kind<2.5){ // a painted sign
        float sid=floor(vWho.w+.5); vec2 cell=vec2(mod(sid,4.),floor(sid/4.)); vec4 s=texture2D(uSigns,vec2((cell.x+uv.x)/4.,1.-(cell.y+1.-uv.y)/32.));
        float lum=dot(s.rgb,vec3(.3,.5,.2));
        c=s.rgb*(npField(vNp.xz+N.xz*30.).rgb*.30+vec3(.12,.13,.30))+s.rgb*(.18+lum*lum*1.5)*on*.95+npRings(vNp)*s.rgb*.25;
      } else if(kind<3.5){ // a glasshouse
        vec2 o=p+d.xy*(20./d.z); float a=0.;
        for(int i=0;i<4;i++){ float f=float(i); vec2 ce=vec2((h1(seed*9.+f)*1.1)*sz.x,h1(seed*5.+f*3.)*sz.y*.55);
          vec2 e=o-ce; float an=atan(e.y,e.x); float r=(15.+14.*h1(f+seed))*(.5+.5*abs(sin(an*2.5+f))); a=max(a,smoothstep(1.5,-1.5,length(e)-r)); }
        vec3 room=mix(vec3(.75,1.,.62),vec3(.2,.85,.62),uv.y)*(.6+.5*smoothstep(0.,1.,1.-abs(uv.x-.5)*1.4));
        room=mix(room,vec3(.03,.30,.22),a*.88);
        c=mix(cold+vec3(.0,.05,.05),room*1.35+sky*fres*.3,clamp(on,0.,1.))*max(1.,mix(1.,on,.5));
      } else if(kind<4.5) { c=mix(cold*.8,warm*1.1,clamp(on,0.,1.)); }
      else { // a paper bill pasted on the wall
        vec2 cell=vec2(mod(floor(vWho.w+.5),8.),floor(floor(vWho.w+.5)/8.)); vec4 s=texture2D(uSigns,vec2((cell.x+uv.x)/8.,.5-(cell.y+1.-uv.y)/4.));
        float curl=1.-.35*smoothstep(.16,0.,uv.x*uv.y*3.)-.12*step(.5,fract(uv.y*2.02+seed));
        c=s.rgb*curl*(npField(vNp.xz+N.xz*34.).rgb*exp(-max(vNp.y-105.,0.)/105.)+vec3(.10,.13,.34)+npRings(vNp)*.5); }
      c+=npRings(vNp)*.28*(1.-fres)+vOn.y*warm*.25;
      diffuseColor.rgb=c;`})
}

// Paving. The plan texture says how far a point is from the kerb, what stands
// near it, whether it is water and whose district it is.
export function groundMaterial() {
  const m=new T.MeshStandardMaterial({roughness:.7})
  m.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(.72,.2,npWet);')
      .replace('#include <normal_fragment_maps>','normal=normalize((viewMatrix*vec4(npNorm,0.)).xyz);')
  }
  return bendMaterial(m,{name:'ground',rim:0,glow:.9,sleep:.45,extra,
    head:`uniform sampler2D uPlan,uMirror; uniform vec4 uPlanRect; uniform float uMirrorOn,uRain; uniform vec2 uScreen; uniform vec3 uPaveA[7],uPaveB[7],uSky1;
      float npWet; vec3 npNorm;
      float h2(vec2 p){ vec3 a=fract(vec3(p.xyx)*.1031); a+=dot(a,a.yzx+33.33); return fract((a.x+a.y)*a.z); }
      float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }`,
    albedo:`
      vec2 g=vNp.xz; vec4 plan=texture2D(uPlan,(g-uPlanRect.xy)*uPlanRect.zw);
      if(plan.b>.5) discard;
      ivec2 pt=ivec2((g-uPlanRect.xy)*uPlanRect.zw*vec2(textureSize(uPlan,0)));
      int id=int(texelFetch(uPlan,pt,0).a*8.);
      float edge=(plan.r-.5)*128.; // inside the street is positive
      vec2 size=id==0?vec2(33.,21.):id==1?vec2(22.,22.):id==2?vec2(27.,13.):id==3?vec2(120.,14.):id==4?vec2(46.,38.):id==5?vec2(17.,15.):vec2(48.,29.);
      float round_=id==3?1.1:id==5?4.:id==4?6.:2.8;
      bool verge=edge<0.;
      vec2 q=g;
      if(id==2||id==3){ if(plan.g>2.) q=g.yx; }
      if(verge){ size=vec2(15.,15.); round_=1.8; }
      float row=floor(q.y/size.y); q.x+=size.x*(.5*mod(row,2.)+.35*h2(vec2(row,3.)));
      vec2 cell=vec2(floor(q.x/size.x),row), f=(fract(q/size)-.5)*size;
      float r1=h2(cell+float(id)*19.), r2=h2(cell.yx+7.);
      vec2 b=abs(f)-size*.5+round_+.75; float sd=length(max(b,0.))+min(max(b.x,b.y),0.)-round_;
      float stone=smoothstep(.5,-.6,sd), lip=smoothstep(-3.4,0.,sd)*stone;
      vec2 dir=normalize(max(b,0.)+1e-4)*sign(f);
      float n1=noise(g*.011+float(id)*4.), n2=noise(g*.06);
      npWet=smoothstep(.50-uRain*.34,.72-uRain*.2,n1*.78+n2*.22)*(id==4?.6:1.);
      npWet=max(npWet,.30+.2*r2)*(verge?.5:1.);
      vec3 base=mix(uPaveA[id],uPaveB[id],r1*.62+n2*.38);
      base*=.80+.42*r2*r1; if(r1>.94) base=mix(base,vec3(.55,.28,.32),.35);
      base=mix(base,uPaveA[id]*.22,1.-stone);
      if(id==1) base=mix(base,vec3(.05,.22,.14),(1.-stone)*.7);
      // A cream inlay follows every kerb, with a coral bead on the beat side.
      float line=smoothstep(1.4,.4,abs(edge-15.)-2.2)+.6*smoothstep(1.2,.3,abs(edge-21.5)-.7);
      if(!verge) base=mix(base,mix(uPaveB[id],vec3(.95,.74,.5),.55),clamp(line,0.,1.)*stone*.62);
      if(verge){ base*=.82; float yard=smoothstep(-32.,-40.,edge); base=mix(base,mix(vec3(.025,.035,.08),uPaveA[id]*.3,n2),yard); npWet*=1.-yard; }
      base*=.72*(1.-.80*plan.g);
      if(npWet>.6) base*=mix(1.,.62,(npWet-.6)/.4);
      diffuseColor.rgb=base;
      npNorm=normalize(vec3(dir.x*lip*.42+(r1-.5)*.07,1.,dir.y*lip*.42+(r2-.5)*.07));
      npNorm=normalize(mix(npNorm,vec3(0.,1.,0.),npWet*npWet*.85));`,
    after:`{
      vec3 V=normalize(uEye-vNp); float fr=pow(1.-max(V.y,0.),3.);
      vec3 sky=mix(npHazeColor(-V),uSky1,.35)*.5;
      if(uMirrorOn>.5){
        vec2 u=gl_FragCoord.xy/uScreen; u.x=1.-u.x; vec2 w=npNorm.xz*vec2(.035,.12);
        float k=mix(3.,.8,npWet);
        vec3 a=textureLod(uMirror,u+w,k).rgb*.4+textureLod(uMirror,u+w+vec2(0.,-.012),k+.6).rgb*.3+textureLod(uMirror,u+w+vec2(0.,-.032),k+1.4).rgb*.2+textureLod(uMirror,u+w+vec2(.004,.02),k+1.).rgb*.1;
        sky=min(a,vec3(3.2)); sky*=1.+1.1*smoothstep(.7,1.8,max(sky.r,sky.g)); // lamps and windows run down the wet stone
      }
      outgoingLight+=sky*(.075+.95*fr)*mix(.26,1.,npWet)*(.35+.65*stone)*(1.-.6*plan.g);
      vec3 npQ=npRings(vNp); outgoingLight+=npQ*(.05+.13*stone+.12*npQ);
      vec3 npG=npField(g).rgb; npG*=npG; outgoingLight+=npG*vec3(.062,.034,.014)*(.3+.7*stone)*(.6+.8*r1)*(1.-.75*plan.g);
      if(uRain>.01){ vec2 c=floor(g/26.), l=fract(g/26.)-.5; float t=fract(uTime*1.3+h2(c)*7.); vec2 o=(vec2(h2(c+3.),h2(c+9.))-.5)*.5; float d=length(l-o)*26.; outgoingLight+=vec3(.5,.55,.8)*smoothstep(1.2,0.,abs(d-t*9.))*(1.-t)*.35*uRain*npWet; }
    }`})
}

export function waterMaterial() {
  const m=new T.MeshBasicMaterial({color:'#fff'})
  return bendMaterial(m,{name:'water',extra,
    head:`uniform sampler2D uPlan,uMirror; uniform vec4 uPlanRect; uniform float uMirrorOn; uniform vec2 uScreen; uniform vec3 uWater,uSky1,uMoonDisc;
      float h2(vec2 p){ vec3 a=fract(vec3(p.xyx)*.1031); a+=dot(a,a.yzx+33.33); return fract((a.x+a.y)*a.z); }
      float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
      float swell(vec2 p){ return noise(p*vec2(.013,.030)+vec2(uTime*.10,uTime*.16))*.62+noise(p*vec2(.031,.066)+vec2(-uTime*.21,uTime*.11))*.38; }`,
    albedo:`
      vec2 g=vNp.xz; vec4 plan=texture2D(uPlan,(g-uPlanRect.xy)*uPlanRect.zw);
      float e=2.5, s0=swell(g), sx=swell(g+vec2(e,0.)), sy=swell(g+vec2(0.,e));
      vec3 N=normalize(vec3((s0-sx)*2.1,.4,(s0-sy)*2.1));
      vec3 V=normalize(uEye-vNp); float fr=.16+.84*pow(1.-max(dot(N,V),0.),3.);
      vec3 r=reflect(-V,N);
      vec3 sky=mix(npHazeColor(r),uSky1,smoothstep(0.,.6,r.y));
      if(uMirrorOn>.5){ vec2 u=gl_FragCoord.xy/uScreen; u.x=1.-u.x; vec2 w=N.xz*vec2(.055,.15); sky=mix(sky,min(textureLod(uMirror,u+w,1.2).rgb,vec3(4.)),.88); }
      vec4 F=npField(g);
      vec3 c=uWater*(.55+.5*s0)+uWater*F.rgb*.35+F.rgb*.05;
      c=mix(c,sky*1.12,clamp(fr*.95,0.,.95));
      // Cut-paper crescents ride the swell and carry the moon.
      float cr=smoothstep(.012,.0,abs(fract(s0*5.)-.5)-.035*(.4+sx))*smoothstep(.45,.7,noise(g*.011+uTime*.05));
      float m=pow(max(dot(normalize(r.xz),normalize(uMoonDisc.xz)),0.),9.);
      c+=cr*(uWater*1.4+vec3(1.,.55,.3)*m*1.5+F.rgb*.4)*.75;
      c+=npRings(vNp)*(.10+.6*cr)*uWater*3.;
      diffuseColor.rgb=c;`})
}

// The night itself. Flat facets of lighter colour cross it like cut paper, the
// moon is banded, and the larger stars are four-pointed as on the poster.
export function skyMaterial() {
  return new T.ShaderMaterial({side:T.BackSide,depthWrite:false,depthTest:true,fog:false,
    uniforms:{...uniforms,...shared},
    vertexShader:`varying vec3 vDir; void main(){ vDir=position; vec4 p=viewMatrix*vec4(position*8000.+cameraPosition,1.); gl_Position=projectionMatrix*p; gl_Position.z=gl_Position.w*.99999; }`,
    fragmentShader:`varying vec3 vDir; ${fieldFragment}
      uniform vec3 uSky0,uSky1,uSky2,uMoonDisc,uMoonA,uMoonB; uniform float uMoonSize,uPulse,uQuiet,uRain;
      float h2(vec2 p){ vec3 a=fract(vec3(p.xyx)*.1031); a+=dot(a,a.yzx+33.33); return fract((a.x+a.y)*a.z); }
      float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
      float wedge(vec2 p,vec2 a,float ang,float open){ vec2 d=p-a; float t=atan(d.y,d.x)-ang; t=mod(t+3.14159,6.28318)-3.14159; return smoothstep(.006,-.006,abs(t)-open)*smoothstep(0.,.3,length(d)); }
      void main(){
        vec3 d=normalize(vDir); float y=d.y;
        vec3 M=normalize(uMoonDisc), R=normalize(cross(vec3(0.,1.,0.),M)), U=cross(M,R);
        vec2 q=vec2(dot(d,R),dot(d,U))/max(.12,dot(d,M)); float front=step(.0,dot(d,M));
        vec3 c=mix(uSky2,uSky1,smoothstep(-.02,.26,y)); c=mix(c,uSky0,smoothstep(.2,.85,y));
        c=mix(npHazeColor(d),c,smoothstep(-.16,.15,y));
        float f=0.;
        f+=wedge(q,vec2(-.02,.0),.62,.085)*.55+wedge(q,vec2(.0,.02),1.18,.05)*.42+wedge(q,vec2(.02,0.),2.35,.075)*.5+wedge(q,vec2(0.,.0),2.95,.045)*.4+wedge(q,vec2(.05,.0),.22,.03)*.35;
        c+=f*front*mix(uSky2,uGlow,.25)*.20*smoothstep(-.05,.12,y);
        float r=length(q), s=uMoonSize;
        c+=front*uGlow*(exp(-max(r-s,0.)*5.2)*.34+exp(-max(r-s,0.)*24.)*.22);
        float ring=smoothstep(.0022,.0006,abs(r-s*1.34))*.5+smoothstep(.0018,.0005,abs(r-s*1.62))*.28*step(0.,sin(atan(q.y,q.x)*1.+.6));
        c+=front*ring*vec3(1.,.66,.4);
        // moon
        vec2 m=q/s; float lit=smoothstep(1.012,.988,length(m))*front;
        vec3 disc=mix(uMoonB,uMoonA,smoothstep(-1.1,1.15,m.y*.95-m.x*.25));
        float sphere=sqrt(max(0.,1.-dot(m,m))); disc*=.80+.34*sphere;
        float bar=smoothstep(.035,.0,abs(m.y+.30+.05*m.x)-.045*(1.-smoothstep(.2,1.,abs(m.x+.2))))+smoothstep(.03,.0,abs(m.y-.06-.04*m.x)-.03*(1.-smoothstep(.1,.8,abs(m.x-.35))))+smoothstep(.03,0.,abs(m.y+.58)-.05*(1.-smoothstep(.1,.75,abs(m.x-.1))));
        disc=mix(disc,vec3(1.,.78,.36),clamp(bar,0.,1.)*.42);
        float cr=length(m-vec2(.32,.36))<.17&&length(m-vec2(.39,.41))>.17?1.:0.; cr+=length(m-vec2(-.42,.14))<.11&&length(m-vec2(-.375,.17))>.11?1.:0.;
        disc=mix(disc,uMoonB*.82,cr*.6);
        c=mix(c,disc*1.12,lit);
        // clouds: long flat bands with one lit edge
        float cl=noise(vec2(atan(d.x,-d.z)*5.+uTime*.004,y*26.)), cut=smoothstep(.60-.25*uRain,.63-.2*uRain,cl)*smoothstep(-.02,.05,y)*smoothstep(.42,.16,y);
        c=mix(c,mix(uSky2,npHazeColor(d),.6)*(.75+.5*exp(-r*3.)*front),cut*.62*(1.-lit*.35));
        // stars
        vec2 g=vec2(atan(d.x,-d.z)*13.,asin(y)*15.); vec2 i=floor(g), l=fract(g)-.5; float h=h2(i);
        if(h>.45&&y>.03){ vec2 o=(vec2(h2(i+5.),h2(i+11.))-.5)*.7, e=abs(l-o); float big=step(.93,h);
          float st=big>.5?smoothstep(.0,.045,.032*(.9+.35*uPulse*(1.-uQuiet)+.2*sin(uTime*2.+h*50.))-e.x*e.y*26.-max(e.x,e.y)*.14):smoothstep(.028,.0,length(l-o)/(.5+h));
          c+=st*vec3(1.,.88,.7)*(big>.5?1.5:.8)*(1.-lit)*(1.-cut)*smoothstep(.03,.2,y)*(1.-uRain*.8); }
        gl_FragColor=vec4(c,1.);
      }`})
}
