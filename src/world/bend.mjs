// Everything that is drawn in Bellwater goes through bendMaterial(). It does
// four things so the street, the crowd and the props always agree:
//
//  1 rolls the world away over the horizon, in world space, after shadows and
//    lighting have been worked out on the flat city;
//  2 adds the light field: a top-down picture of every lamp, window and door
//    around the parade. A surface reads it a step along its own normal, so the
//    side of a coat that faces a window is the side that warms up;
//  3 adds the wake rings as light that travels over ground, walls and people;
//  4 fades distance into the same haze the sky is painted with.
//
// It works on MeshBasic, Lambert, Phong, Toon, Standard and Physical materials,
// on plain, instanced, batched and skinned meshes. Call it once per material
// before the first render. It chains an existing onBeforeCompile.
import * as T from '../three.mjs'
import {light} from './palette.mjs'

const blank=new T.DataTexture(new Uint8Array([0,0,0,0]),1,1)
blank.needsUpdate=true
export const RINGS=6

// One object, shared by reference with every compiled program.
export const uniforms={
  uTime:{value:0}, uBeat:{value:0},
  uFocus:{value:new T.Vector3()},       // where the ground is level: the lead
  uBend:{value:5.2e-5},                 // drop = uBend * distance squared
  uSign:{value:1},                      // -1 while the reflection is drawn
  uEye:{value:new T.Vector3(0,120,400)},
  uField:{value:blank},                 // rgb light on the ground, a wakefulness
  uFieldRect:{value:new T.Vector4(0,0,1/3000,0)}, // centre x, z, 1/size, strength
  uRing:{value:Array.from({length:RINGS},()=>new T.Vector4(0,0,-1e4,60))}, // x, z, radius, width
  uRingTint:{value:Array.from({length:RINGS},()=>new T.Vector4(0,0,0,0))}, // light, mark
  uMoon:{value:new T.Vector3(-.5,.42,-.76).normalize()}, // towards the moon
  uRim:{value:new T.Color(light.rim)},
  uHaze:{value:new T.Color('#5a3d96')}, // horizon away from the moon
  uGlow:{value:new T.Color('#f0784e')}, // horizon under the moon
  uCut:{value:new T.Vector4(0,60,0,0)}, // who must stay visible, w = on
  uFog:{value:new T.Vector4(1/2150,2.5,.94,0)} // density, power, most, low mist
}

export const bendVertex=/* glsl */`
uniform vec3 uFocus;
uniform float uBend, uSign;
vec3 npBend(vec3 p){ vec2 d=p.xz-uFocus.xz; p.y-=uSign*uBend*dot(d,d); return p; }
`
export const fieldFragment=/* glsl */`
uniform float uTime, uBeat;
uniform vec3 uEye, uMoon, uRim, uHaze, uGlow;
uniform vec4 uFog, uFieldRect, uCut;
float npDither(vec2 p){ vec2 q=floor(mod(p,4.)); float a=mod(q.x+q.y*2.,4.)*4.+mod(q.y*3.+q.x,4.); return (a+.5)/16.; }
uniform sampler2D uField;
uniform vec4 uRing[${RINGS}];
uniform vec4 uRingTint[${RINGS}];
vec4 npField(vec2 p){
  vec2 u=(p-uFieldRect.xy)*uFieldRect.z+.5;
  vec2 e=smoothstep(vec2(0.),vec2(.06),u)*smoothstep(vec2(0.),vec2(.06),1.-u);
  vec4 f=texture2D(uField,u)*(e.x*e.y*uFieldRect.w);
  f.rgb/=1.+max(f.r,max(f.g,f.b))*.30; // light piles up softly
  return f;
}
// Light a ring lays on a point. The crest is narrow, the wake behind it long.
vec3 npRings(vec3 p){
  vec3 sum=vec3(0.);
  for(int i=0;i<${RINGS};i++){
    vec4 r=uRing[i];
    if(r.z<-1e3) continue;
    vec2 q=p.xz-r.xy;
    float d=length(q)-r.z, w=r.w;
    float mark=uRingTint[i].w;
    if(mark>.5){
      float a=atan(q.y,q.x);
      float n=mark<1.5?10.:mark<2.5?16.:mark<3.5?5.:mark<4.5?24.:3.;
      float s=abs(sin(a*n*.5+r.z*.004));
      d+=w*(mark<2.5?.9*s:.6*sin(a*n+r.z*.02));
    }
    // a hard bright lip, a short glow behind it and nothing in front
    float lip=smoothstep(3.,-1.,d)*smoothstep(-9.-w*.06,-3.,d);
    float back=min(d,2.); // exp() of a far distance is infinite, and one such pixel blinds the mirror
    float wake=step(d,2.)*(exp(back/(w*.5))*.9+exp(back/(w*2.4))*.10);
    sum+=uRingTint[i].rgb*(lip*3.4+wake);
  }
  return sum*exp(-max(p.y,0.)/300.);
}
vec3 npHazeColor(vec3 dir){
  float m=max(dot(normalize(dir.xz+1e-5),normalize(uMoon.xz)),0.);
  return mix(uHaze,uGlow,m*m*m*m*.72);
}
float npHaze(vec3 p){
  vec3 d=p-uEye;
  float f=1.-exp(-pow(length(d.xz)*uFog.x,uFog.y));
  f=max(f,uFog.w*exp(-max(p.y,0.)/60.)*smoothstep(260.,1100.,length(d.xz)));
  return min(f,uFog.z);
}
`
const project=/* glsl */`
vec4 npWorld=vec4(transformed,1.);
#ifdef USE_BATCHING
npWorld=batchingMatrix*npWorld;
#endif
#ifdef USE_INSTANCING
npWorld=instanceMatrix*npWorld;
#endif
npWorld=modelMatrix*npWorld;
vNp=npWorld.xyz;
vec4 mvPosition=viewMatrix*vec4(npBend(npWorld.xyz),1.);
gl_Position=projectionMatrix*mvPosition;
`

/**
 * @param material any built-in three.js surface material
 * @param options
 *   rim    strength of the moon edge, 1 for figures (default), less for walls
 *   sleep  0..1 how far the colour drains while the place around it is asleep
 *   glow   multiplies the light field, 1 by default
 *   haze   false keeps the object out of the distance haze (moon, close-ups)
 *   vertex, fragment, head  extra GLSL for the world's own materials
 */
export function bendMaterial(material,options={}) {
  if(material.userData.np) return material
  const {rim=1,sleep=0,glow=rim===1?.62:1,haze=true,clear=rim===1,head='',vhead='',vertex='',albedo='',emit='',after='',extra={}}=options
  const before=material.onBeforeCompile, key=material.customProgramCacheKey?.bind(material)
  material.userData.np=true
  material.onBeforeCompile=function(shader,renderer) {
    before?.call(this,shader,renderer)
    Object.assign(shader.uniforms,uniforms,extra)
    const lit=shader.fragmentShader.includes('#include <lights_fragment_end>')
    shader.vertexShader=shader.vertexShader
      .replace('#include <common>','#include <common>\nvarying vec3 vNp;\n'+bendVertex+vhead)
      .replace('#include <project_vertex>',project)
    if(vertex) shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+vertex)
    let f=shader.fragmentShader
      .replace('#include <common>','#include <common>\nvarying vec3 vNp;\n'+fieldFragment+head)
    // Anyone who walks right past the lens thins out instead of filling it.
    f=f.replace('#include <color_fragment>','#include <color_fragment>\n'+(clear?'if(uCut.w>.5&&smoothstep(62.,120.,length(vNp-uEye))<npDither(gl_FragCoord.xy)) discard;\n':'')+albedo)
    if(emit) f=f.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n'+emit)
    if(lit) f=f.replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
      vec3 npN=normalize((vec4(normal,0.)*viewMatrix).xyz);
      vec4 npF=npField(vNp.xz+npN.xz*38.);
      float npLift=exp(-max(vNp.y-105.,0.)/105.)*(npN.y<0.?mix(1.,.12,min(1.,-npN.y*1.3)):1.);
      ${rim<1?'npF.rgb*=mix(1.,clamp(.16+.62*max(npF.r,npF.g),0.,1.),length(npN.xz)); // walls keep a cool side away from the lamp':''}
      vec3 npWarm=npF.rgb*npLift*${glow.toFixed(3)}+npRings(vNp)*(.55+.45*npN.y);
      reflectedLight.indirectDiffuse+=npWarm*diffuseColor.rgb;
    `)
    f=f.replace('#include <opaque_fragment>',`
      ${lit?`{
        vec3 npV=normalize(vViewPosition);
        float npE=pow(1.-clamp(dot(normal,npV),0.,1.),3.);
        float npM=smoothstep(-.25,.85,dot(npN,uMoon));
        outgoingLight+=(uRim*npM*1.15+uHaze*(1.-npM)*.35)*npE*${rim.toFixed(3)};
      }`:''}
      ${sleep?`{
        float npA=clamp(npField(vNp.xz).a,0.,1.);
        float npL=dot(outgoingLight,vec3(.3,.55,.15));
        vec3 npS=mix(outgoingLight,npL*vec3(.50,.74,1.75)+vec3(.0,.002,.012),.74);
        outgoingLight=mix(outgoingLight,npS,(1.-npA)*${sleep.toFixed(3)});
      }`:''}
      ${after}
      ${haze?'outgoingLight=mix(outgoingLight,npHazeColor(vNp-uEye),npHaze(vNp));':''}
      #include <opaque_fragment>`)
    shader.fragmentShader=f
  }
  material.customProgramCacheKey=function() {
    return (key?key():'')+'|np'+rim+'|'+sleep+'|'+glow+'|'+haze+clear+'|'+(options.name??head.length+'.'+albedo.length+'.'+emit.length+'.'+vertex.length+'.'+after.length)
  }
  return material
}

// The same roll in plain numbers, for labels and camera work.
export function bendPoint(x,y,z,out=new T.Vector3()) {
  const f=uniforms.uFocus.value, dx=x-f.x, dz=z-f.z
  return out.set(x,y-uniforms.uBend.value*(dx*dx+dz*dz),z)
}
export default bendMaterial
