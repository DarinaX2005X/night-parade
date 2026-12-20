// One material and one bone texture for everybody. A musician is a single
// draw, a look shared by twenty townspeople is a single draw too.
import * as T from '../three.mjs'

import {BONES} from './rig.mjs'
const WIDE = BONES * 3

const vertexPars = `
attribute vec4 finish; attribute vec2 cloth; attribute vec4 boneA; attribute vec4 boneW;
attribute float row; attribute vec3 dye; attribute float lit;
uniform sampler2D boneTex;
varying vec4 vFinish; varying vec3 vCloth; varying vec3 vDye;
mat4 castBone(float b){
  ivec2 at=ivec2(int(b+.5)*3,int(row+.5));
  vec4 x=texelFetch(boneTex,at,0),y=texelFetch(boneTex,at+ivec2(1,0),0),z=texelFetch(boneTex,at+ivec2(2,0),0);
  return mat4(x.x,y.x,z.x,0.,x.y,y.y,z.y,0.,x.z,y.z,z.z,0.,x.w,y.w,z.w,1.);
}
`
const depthPars = `
attribute vec4 boneA; attribute vec4 boneW; attribute float row;
uniform sampler2D boneTex;
mat4 castBone(float b){
  ivec2 at=ivec2(int(b+.5)*3,int(row+.5));
  vec4 x=texelFetch(boneTex,at,0),y=texelFetch(boneTex,at+ivec2(1,0),0),z=texelFetch(boneTex,at+ivec2(2,0),0);
  return mat4(x.x,y.x,z.x,0.,x.y,y.y,z.y,0.,x.z,y.z,z.z,0.,x.w,y.w,z.w,1.);
}
`
const matrix = `mat4 castSkin=castBone(boneA.x)*boneW.x;
if(boneW.y>0.)castSkin+=castBone(boneA.y)*boneW.y;
if(boneW.z>0.)castSkin+=castBone(boneA.z)*boneW.z;
if(boneW.w>0.)castSkin+=castBone(boneA.w)*boneW.w;
`
function vertex(shader, depth) {
  let v = shader.vertexShader
  v = v.replace('#include <common>', '#include <common>\n' + (depth ? depthPars : vertexPars))
  if (v.includes('#include <skinbase_vertex>')) v = v.replace('#include <skinbase_vertex>', matrix)
  else v = v.replace('#include <begin_vertex>', matrix + '#include <begin_vertex>')
  v = v.replace('#include <skinnormal_vertex>', 'objectNormal=normalize(mat3(castSkin)*objectNormal);')
  v = v.replace('#include <skinning_vertex>', 'transformed=(castSkin*vec4(transformed,1.)).xyz;' +
    (depth ? '' : 'vFinish=finish;vCloth=vec3(cloth,lit);vDye=dye;'))
  shader.vertexShader = v
}

export function createFlock({bendMaterial, rows = 128} = {}) {
  const data = new Float32Array(WIDE * rows * 4)
  const texture = new T.DataTexture(data, WIDE, rows, T.RGBAFormat, T.FloatType)
  texture.needsUpdate = true
  const uniforms = {
    boneTex: {value: texture},
    envSky: {value: new T.Color(0x2b3a8c)}, envWarm: {value: new T.Color(0xffa04a)},
    envFloor: {value: new T.Color(0x141a3c)}, envMoon: {value: new T.Color(0xfff0c8)},
    moonDir: {value: new T.Vector3(-.5, .75, .45).normalize()}, sheen: {value: 1}
  }
  const material = new T.MeshStandardMaterial({vertexColors: true, roughness: 1, metalness: 1})
  const inject = shader => {
    if (shader.vertexShader.includes('castBone')) return
    Object.assign(shader.uniforms, uniforms)
    vertex(shader, false)
    let f = shader.fragmentShader
    f = f.replace('#include <common>', `#include <common>
varying vec4 vFinish; varying vec3 vCloth; varying vec3 vDye;
uniform vec3 envSky,envWarm,envFloor,envMoon,moonDir; uniform float sheen;
vec3 castEnv(vec3 r,float rough){
  float w=mix(.10,.5,rough);
  vec3 c=mix(envFloor,envSky,smoothstep(-.35,.55,r.y));
  c+=envWarm*exp(-pow((r.y-.02)/w,2.))*(.55+.45*sin(atan(r.x,r.z)*3.+.8));
  float m=max(dot(r,moonDir),0.);
  return c+envMoon*(pow(m,mix(90.,5.,rough))*mix(3.2,.7,rough));
}`)
    f = f.replace('#include <color_fragment>', `#include <color_fragment>
diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vDye,vCloth.x);
diffuseColor.rgb=mix(diffuseColor.rgb*diffuseColor.rgb*.9,diffuseColor.rgb,clamp(vFinish.w*1.15,0.,1.));`)
    f = f.replace('#include <roughnessmap_fragment>', 'float roughnessFactor=vFinish.x;')
    f = f.replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vFinish.y;')
    f = f.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
totalEmissiveRadiance+=diffuseColor.rgb*vFinish.z*2.6*vCloth.z;`)
    f = f.replace('#include <aomap_fragment>', `
{
  float ao=vFinish.w;
  reflectedLight.indirectDiffuse*=ao;
  reflectedLight.directDiffuse*=mix(.45,1.,ao);
  reflectedLight.directSpecular*=ao;
  float edge=1.-saturate(dot(normal,normalize(vViewPosition)));
  vec3 r=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
  float gloss=1.-roughnessFactor;
  vec3 f0=mix(vec3(.045),diffuseColor.rgb,metalnessFactor);
  vec3 mirror=castEnv(r,roughnessFactor)*(f0+(1.-f0)*pow(edge,5.)*gloss*.6);
  reflectedLight.indirectSpecular+=mirror*ao*mix(gloss*gloss,.85,metalnessFactor)*sheen;
  // Skin and cloth catch a little light at the turning edge.
  float turn=edge*edge*edge;
  vec3 base=diffuseColor.rgb;
  reflectedLight.indirectDiffuse+=(1.-metalnessFactor)*ao*sheen*(
    mix(base*.55+vec3(.015,.02,.05),vec3(.55,.16,.07)*(base+.12),vCloth.y)*turn);
}`)
    shader.fragmentShader = f
  }
  const chain = (m, mine, key) => {
    m.onBeforeCompile = mine
    if (bendMaterial) bendMaterial(m)
    const theirs = m.onBeforeCompile
    const name = m.customProgramCacheKey?.() ?? ''
    if (theirs !== mine) m.onBeforeCompile = (s, r) => { mine(s, r); theirs.call(m, s, r) }
    m.customProgramCacheKey = () => key + name
  }
  chain(material, inject, 'cast')
  const depth = new T.MeshDepthMaterial({depthPacking: T.RGBADepthPacking})
  depth.onBeforeCompile = s => { s.uniforms.boneTex = uniforms.boneTex; vertex(s, true) }
  depth.customProgramCacheKey = () => 'castDepth'

  const free = Array.from({length: rows}, (_, i) => rows - 1 - i)
  const herds = new Set(), tally = {draws: 0, triangles: 0, people: 0}

  // All figures sharing a geometry. Slots are handed out per frame.
  // `plain` herds stand further off: they only leave the soft shadow at their feet.
  // In a puddle just the band is seen.
  function herd(geometry, max = 1, plain = false) {
    const g = geometry.clone()
    for (const k in geometry.attributes) g.setAttribute(k, geometry.attributes[k])
    g.setIndex(geometry.index)
    const row = new T.InstancedBufferAttribute(new Float32Array(max), 1)
    const dye = new T.InstancedBufferAttribute(new Float32Array(max * 3).fill(1), 3)
    const lit = new T.InstancedBufferAttribute(new Float32Array(max).fill(1), 1)
    for (const a of [row, dye, lit]) a.setUsage(T.DynamicDrawUsage)
    g.setAttribute('row', row); g.setAttribute('dye', dye); g.setAttribute('lit', lit)
    const mesh = new T.InstancedMesh(g, material, max)
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.customDepthMaterial = depth
    mesh.castShadow = !plain; mesh.receiveShadow = true
    mesh.frustumCulled = false; mesh.renderOrder = -1      // nearest to the lens, so drawn first
    mesh.count = 0; mesh.visible = false
    const {start, count} = geometry.userData, whole = () => g.setDrawRange(0, start), rough = () => g.setDrawRange(start, count)
    mesh.onBeforeShadow = rough; mesh.onAfterShadow = whole
    mesh.onBeforeRender = (_r, _s, camera) => { if (camera.userData.mirror) max > 2 ? g.setDrawRange(0, 0) : rough() }
    mesh.onAfterRender = whole
    const h = {mesh, max, n: 0,
      add(body, matrix, tint, glow = 1) {
        if (h.n >= max) return
        const i = h.n++
        row.array[i] = body.row
        matrix.toArray ? matrix.toArray(mesh.instanceMatrix.array, i * 16) : mesh.instanceMatrix.array.set(matrix, i * 16)
        if (tint) dye.array.set(tint, i * 3); else dye.array.fill(1, i * 3, i * 3 + 3)
        lit.array[i] = glow
      },
      dispose() { mesh.removeFromParent(); g.dispose(); mesh.dispose(); herds.delete(h) }
    }
    herds.add(h)
    return h
  }
  return {
    material, depth, uniforms, herd, data, rows,
    take() { if (!free.length) throw new Error('No bone rows left'); return free.pop() },
    give(row) { if (row != null) free.push(row) },
    begin() { for (const h of herds) h.n = 0 },
    end() {
      for (const h of herds) {
        const g = h.mesh.geometry.attributes
        h.mesh.count = h.n; h.mesh.visible = h.n > 0
        if (h.n) { h.mesh.instanceMatrix.needsUpdate = g.row.needsUpdate = g.dye.needsUpdate = g.lit.needsUpdate = true }
      }
      texture.needsUpdate = true
    },
    stats() { let draws = 0, triangles = 0, people = 0; for (const h of herds) if (h.n) { draws++; people += h.n; triangles += h.n * h.mesh.geometry.userData.start / 3 } tally.draws = draws; tally.triangles = triangles; tally.people = people; return tally }
  }
}
