// The city beyond the walkable city. Two paper-thin rows of roofs that travel
// with the player, sitting on the horizon. Their windows light up as more of
// Bellwater wakes.
import * as T from '../three.mjs'
import {Forge} from './forge.mjs'
import {uniforms,fieldFragment} from './bend.mjs'
import {shared} from './surfaces.mjs'
import {random} from './layout.mjs'

export function createSkyline() {
  const f=new Forge(), r=random(77), pi=Math.PI, win=[]
  for(const [R,n,lo,hi,layer] of [[5200,76,160,520,1],[3700,58,40,330,0]]) for(let i=0;i<n;i++) {
    const a=(i+r()*.6)/n*pi*2, w=R*2*pi/n*(.7+r()*.6), h=lo+Math.pow(r(),1.7)*(hi-lo), kind=r()
    f.save().turn(a).move(0,-820,-R); f.weight=layer; f.ink('#ffffff',0)
    f.brick(0,0,0,w,820+h,40)
    if(kind<.16) f.lathe(0,820+h,0,[[w*.34,0],[w*.36,30],[w*.26,w*.3],[0,w*.42]],10).post(0,820+h+w*.4,0,5,90,5)
    else if(kind<.34) f.lathe(0,820+h,0,[[w*.2,0],[w*.18,60],[0,250+r()*160]],6)
    else if(kind<.5) f.roof(0,820+h,0,w,40,90)
    else if(kind<.58) { f.post(-w*.2,820+h,0,14,200,6,10).post(w*.1,820+h,0,14,260,6,10) }
    else if(kind<.66) { f.rod([[0,820+h,0],[0,820+h+260,0]],9,5).rod([[-170,820+h+170,0],[0,820+h+260,0],[260,820+h+230,0]],8,5).rod([[-170,820+h+175,0],[260,820+h+232,0]],8,5) }
    else if(kind<.74) f.lathe(0,820+h,0,[[w*.28,0],[w*.28,130],[w*.28,130],[w*.3,134],[0,170]],10)
    for(let y=840;y<820+h-20;y+=44) for(let x=-w/2+24;x<w/2-16;x+=40) if(r()<.3) { const q=f.world(x,y,24); win.push([q,f.world(x+15,y,24),f.world(x+15,y+22,24),f.world(x,y+22,24),r(),layer]) }
    f.back()
  }
  const g=f.geometry(), vs=`attribute vec4 tint; varying vec3 vP; varying float vL,vH; uniform vec3 uFocus; void main(){ vec3 p=position; vL=tint.a; vH=p.y; vec3 w=p+vec3(cameraPosition.x,0.,cameraPosition.z); vP=w; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); gl_Position.z=gl_Position.w*(.9999-.00002*(1.-vL)); }`
  const u={...uniforms,...shared,uCity:{value:0}}
  const m=new T.ShaderMaterial({uniforms:u,vertexShader:vs,fragmentShader:`varying vec3 vP; varying float vL,vH; ${fieldFragment} uniform vec3 uSky0,uSky1,uSky2;
    void main(){ vec3 h=npHazeColor(vP-uEye); vec3 c=mix(mix(uSky1,uSky0,.35),h,vL>.5?.62:.40); c=mix(h,c,smoothstep(-420.,160.,vH)*.95+.0); gl_FragColor=vec4(c,1.); }`})
  const city=new T.Mesh(g,m); city.frustumCulled=false; city.renderOrder=8
  const wg=new T.BufferGeometry(), P=[],S=[],I=[]
  win.forEach(([a,b,c,d,s,l],i)=>{ P.push(...a,...b,...c,...d); for(let k=0;k<4;k++) S.push(s,l); I.push(i*4,i*4+1,i*4+2,i*4,i*4+2,i*4+3) })
  wg.setAttribute('position',new T.Float32BufferAttribute(P,3)); wg.setAttribute('s',new T.Float32BufferAttribute(S,2)); wg.setIndex(I)
  const wm=new T.ShaderMaterial({side:T.DoubleSide,uniforms:u,vertexShader:`attribute vec2 s; varying vec2 vS; varying vec3 vP; void main(){ vS=s; vec3 w=position+vec3(cameraPosition.x,0.,cameraPosition.z); vP=w; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); gl_Position.z=gl_Position.w*(.99985-.00002*(1.-s.y)); }`,
    fragmentShader:`varying vec2 vS; varying vec3 vP; uniform float uCity; ${fieldFragment} void main(){ float on=step(vS.x,.10+uCity*.9); if(on<.5) discard; gl_FragColor=vec4(mix(vec3(1.,.62,.28)*(vS.y>.5?.75:1.1),npHazeColor(vP-uEye),vS.y>.5?.35:.12),1.); }`})
  const lights=new T.Mesh(wg,wm); lights.frustumCulled=false; lights.renderOrder=8
  const group=new T.Group(); group.add(city,lights); group.userData.city=u.uCity
  return group
}
