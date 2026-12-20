// Everything loose in the air: dust and paper off the ring, petals, paper
// boats, stars and lanterns of a serenade, confetti, rain and drifting salt.
// A particle is written once when it is born; the shader knows its whole path.
import * as T from '../three.mjs'
import {bendMaterial,uniforms,fieldFragment,bendVertex} from './bend.mjs'
export const MOTE={dust:0,paper:1,petal:2,boat:3,star:4,lantern:5,confetti:6,spark:7,note:8}

export function createMotes(max=1600) {
  const q=new T.InstancedBufferGeometry()
  q.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3)); q.setIndex([0,1,2,0,2,3])
  const at={}; for(const [k,n] of [['a',4],['b',4],['c',4]]) { at[k]=new T.InstancedBufferAttribute(new Float32Array(max*n),n); at[k].setUsage(T.DynamicDrawUsage); q.setAttribute(k,at[k]) }
  at.a.array.fill(-1e3); let next=0, dirty=false
  const m=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,blendEquation:T.AddEquation,
    uniforms:{...uniforms},
    // a: x y z birth · b: velocity, life · c: colour as a packed number, kind, size, seed
    vertexShader:`attribute vec4 a,b,c; varying vec2 p; varying vec4 k; varying vec3 vNp; varying float life,face; uniform float uTime; ${bendVertex}
      void main(){ p=position.xy; float t=uTime-a.w, L=b.w; life=t/L; k=vec4(floor(c.x/65536.),mod(floor(c.x/256.),256.),mod(c.x,256.),c.y*256.)/256.;
        if(t<0.||life>1.){ gl_Position=vec4(2.,2.,2.,1.); return; }
        float kind=c.y, s=c.w*6.28; vec3 o=a.xyz; float drag=kind<.5?2.2:kind<1.5?1.5:kind>6.5&&kind<7.5?2.4:.7, g=kind<.5?4.:kind<1.5?34.:kind<2.5?16.:kind<3.5?9.:kind<4.5?10.:kind<5.5?-9.:kind<6.5?30.:50.;
        float e=(1.-exp(-t*drag))/drag; o+=b.xyz*e; o.y-=g*(t-e)/drag*1.4;
        float fl=kind<.5?0.:kind<6.5?1.:0.; o.x+=fl*sin(t*2.3+s)*9.; o.z+=fl*cos(t*1.9+s*1.7)*9.; o.y=max(o.y,1.5+c.w);
        vNp=o; float size=c.z*(kind<.5?.6+life*2.2:kind>6.5&&kind<7.5?1.-life*.6:min(1.,t*6.));
        vec3 R=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),U=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);
        float spin=s+t*(kind<.5||kind>6.5?0.:1.6+c.w*2.), tip=kind>.5&&kind<3.5||kind>5.5&&kind<6.5?cos(t*(3.+c.w*3.)+s):1.; face=tip;
        if(kind>3.5&&kind<5.5||kind>7.5){ spin=sin(t*1.4+s)*.25; }
        vec2 r=vec2(cos(spin)*p.x-sin(spin)*p.y*tip,sin(spin)*p.x+cos(spin)*p.y*tip)*size;
        gl_Position=projectionMatrix*viewMatrix*vec4(npBend(o)+R*r.x+U*r.y,1.); }`,
    fragmentShader:`varying vec2 p; varying vec4 k; varying vec3 vNp; varying float life,face; ${fieldFragment}
      void main(){ float kind=floor(k.w+.5), d=length(p), a=0.; vec3 c=k.rgb*k.rgb; vec3 lit=npField(vNp.xz).rgb*.55+vec3(.16,.17,.32)+npRings(vNp)*.5; float fade=smoothstep(0.,.06,life)*smoothstep(1.,.72,life);
        if(kind<.5){ a=pow(max(0.,1.-d*d),2.)*.20*(1.-life); c*=lit*1.4; }
        else if(kind<1.5){ a=step(max(abs(p.x)*1.35,abs(p.y)),.96); c*=lit*(face>0.?1.5:.8); c*=1.-.35*step(.5,fract(p.y*2.6))*step(abs(p.x),.5); }
        else if(kind<2.5){ float y=p.y*.5+.5; a=smoothstep(.03,-.03,abs(p.x)-.55*sin(3.14*pow(y,.7))); c*=lit*(1.1+.5*y)*(face>0.?1.25:.75); }
        else if(kind<3.5){ a=max(step(abs(p.y+.35),.25)*step(abs(p.x),.95-(.1-p.y)*.9+.0),step(-.12,p.y)*step(abs(p.x)*1.5+p.y,.72)); c*=lit*(p.x*.3+p.y>.1?1.6:1.05); }
        else if(kind<4.5){ float s=abs(p.x*p.y)*9.+max(abs(p.x),abs(p.y)); a=smoothstep(1.,.8,s); c*=2.4; }
        else if(kind<5.5){ vec2 e=p*vec2(1.25,1.); a=smoothstep(1.,.94,length(e*vec2(1.+.25*p.y,1.))); c*=1.1+1.5*exp(-dot(p+vec2(0.,.35),p+vec2(0.,.35))*3.); }
        else if(kind<6.5){ a=step(max(abs(p.x)*2.2,abs(p.y)),.9); c*=lit*(face>0.?1.9:.9); }
        else if(kind<7.5){ a=pow(max(0.,1.-d),1.6); c*=3.2; }
        else { float h=step(length((p-vec2(-.25,-.55))*vec2(.8,1.1)),.34)+step(abs(p.x-.06),.07)*step(-.55,p.y)*step(p.y,.8)+step(abs(p.x-.28),.26)*step(abs(p.y-.72+p.x*.3),.12); a=min(h,1.); c*=2.; }
        a*=fade; if(a<.004) discard; float z=npHaze(vNp); gl_FragColor=vec4(mix(c,npHazeColor(vNp-uEye),z)*a,a*(kind>6.5&&kind<7.5?.1:1.)); }`})
  const mesh=new T.Mesh(q,m); mesh.frustumCulled=false; mesh.renderOrder=20
  const col=new T.Color()
  return {
    mesh,
    add(kind,x,y,z,vx,vy,vz,life,size,colour,birth) {
      const i=next*4; next=(next+1)%max; col.set(colour).convertLinearToSRGB()
      at.a.array.set([x,z,y,birth],i); at.b.array.set([vx,vz,vy,life],i)
      at.c.array.set([Math.round(col.r*255)*65536+Math.round(col.g*255)*256+Math.round(col.b*255),kind,size,Math.random()],i); dirty=true
    },
    flush() { if(dirty) for(const k in at) at[k].needsUpdate=true; dirty=false }
  }
}
