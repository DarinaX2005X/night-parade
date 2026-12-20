// A small modelling bench. Everything in the city is built from these shapes
// and baked into one buffer per block, so a whole street is a single draw.
//
// Attributes: position, normal, tint (colour as a square root, weight in a),
// aux (gloss, glow, sleepless, spare) and fx (state index, kind + phase, two
// numbers for that kind). `fine` geometry is indexed last and is left out at
// a distance.
import * as T from '../three.mjs'

const cache=new Map()
export function rgb(c) {
  if(Array.isArray(c)) return c
  let v=cache.get(c)
  if(!v) { const k=new T.Color(c); v=[k.r,k.g,k.b]; cache.set(c,v) }
  return v
}
export const mix=(a,b,t)=>{ a=rgb(a); b=rgb(b); return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t] }
export const shade=(c,k)=>rgb(c).map(v=>Math.min(1,v*k))

// What fx.y means. Phase is the fraction, 0 to .99.
export const FX={still:0,shutterL:1,shutterR:2,cloth:3,lamp:4,unfurl:5,sleeper:6,sign:7,leaf:8,float:9,beat:10}

export class Forge {
  constructor() {
    this.n=0; this.cap=4096
    this.pos=new Float32Array(this.cap*3); this.nor=new Int8Array(this.cap*4)
    this.tint=new Uint8Array(this.cap*4); this.aux=new Uint8Array(this.cap*4); this.fxa=new Float32Array(this.cap*4)
    this.base=[]; this.finer=[]; this.index=this.base
    this.m=[1,0,0,0, 0,1,0,0, 0,0,1,0]; this.stack=[]
    this.c=[1,1,1]; this.gloss=.35; this.glow=0; this.up=0; this.weight=0
    this.fx=[0,0,0,0]
  }
  grow() {
    this.cap*=2
    for(const k of ['pos','nor','tint','aux','fxa']) { const a=new this[k].constructor(this[k].length*2); a.set(this[k]); this[k]=a }
  }
  // --- state
  ink(c,gloss=.35,glow=0) { this.c=rgb(c); this.gloss=gloss; this.glow=glow; return this }
  act(state=0,kind=0,phase=0,a=0,b=0) { this.fx=[state,kind+Math.min(.99,phase),a,b]; return this }
  still() { this.fx=[0,0,0,0]; this.weight=0; return this }
  fine(on=true) { this.index=on?this.finer:this.base; return this }
  save() { this.stack.push(this.m.slice()); return this }
  back() { this.m=this.stack.pop(); return this }
  mul(b) {
    const a=this.m,o=new Array(12)
    for(let r=0;r<3;r++) for(let c=0;c<4;c++) o[r*4+c]=a[r*4]*b[c]+a[r*4+1]*b[4+c]+a[r*4+2]*b[8+c]+(c===3?a[r*4+3]:0)
    this.m=o; return this
  }
  move(x,y,z) { return this.mul([1,0,0,x, 0,1,0,y, 0,0,1,z]) }
  turn(a) { const c=Math.cos(a),s=Math.sin(a); return this.mul([c,0,s,0, 0,1,0,0, -s,0,c,0]) }
  tilt(a) { const c=Math.cos(a),s=Math.sin(a); return this.mul([1,0,0,0, 0,c,-s,0, 0,s,c,0]) }
  roll(a) { const c=Math.cos(a),s=Math.sin(a); return this.mul([c,-s,0,0, s,c,0,0, 0,0,1,0]) }
  scale(x,y=x,z=x) { return this.mul([x,0,0,0, 0,y,0,0, 0,0,z,0]) }
  world(x,y,z) { const m=this.m; return [m[0]*x+m[1]*y+m[2]*z+m[3],m[4]*x+m[5]*y+m[6]*z+m[7],m[8]*x+m[9]*y+m[10]*z+m[11]] }
  // --- vertices
  v(x,y,z,nx,ny,nz,w=this.weight) {
    if(this.n>=this.cap) this.grow()
    const i=this.n++,m=this.m,p=i*3,q=i*4
    this.pos[p]=m[0]*x+m[1]*y+m[2]*z+m[3]; this.pos[p+1]=m[4]*x+m[5]*y+m[6]*z+m[7]; this.pos[p+2]=m[8]*x+m[9]*y+m[10]*z+m[11]
    let a=m[0]*nx+m[1]*ny+m[2]*nz,b=m[4]*nx+m[5]*ny+m[6]*nz,c=m[8]*nx+m[9]*ny+m[10]*nz
    const l=127/(Math.hypot(a,b,c)||1)
    this.nor[q]=a*l; this.nor[q+1]=b*l; this.nor[q+2]=c*l
    const k=this.c
    this.tint[q]=Math.sqrt(k[0])*255; this.tint[q+1]=Math.sqrt(k[1])*255; this.tint[q+2]=Math.sqrt(k[2])*255; this.tint[q+3]=w*255
    this.aux[q]=this.gloss*255; this.aux[q+1]=Math.min(255,this.glow*64); this.aux[q+2]=this.up*255
    this.fxa.set(this.fx,q)
    return i
  }
  tri(a,b,c) { this.index.push(a,b,c); return this }
  quadI(a,b,c,d) { this.index.push(a,b,c,a,c,d); return this }
  flat(...p) { // a convex face, counter-clockwise seen from outside
    const [a,b,c]=p, u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]]
    const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]]
    const i=p.map(q=>this.v(q[0],q[1],q[2],...n,q[3]??this.weight))
    for(let k=2;k<i.length;k++) this.tri(i[0],i[k-1],i[k])
    return this
  }
  // A block standing on y, centred on x and z. The single chamfer shares the
  // normals of its neighbours, so it shades as a round edge.
  box(x,y,z,w,h,d,r=1.6) {
    const a=w/2,b=h/2,c=d/2; r=Math.min(r,a*.8,b*.8,c*.8); y+=b
    const id=[] // [corner][axis]
    for(let i=0;i<8;i++) {
      const sx=i&1?1:-1,sy=i&2?1:-1,sz=i&4?1:-1
      id.push([this.v(x+sx*a,y+sy*(b-r),z+sz*(c-r),sx,0,0),this.v(x+sx*(a-r),y+sy*b,z+sz*(c-r),0,sy,0),this.v(x+sx*(a-r),y+sy*(b-r),z+sz*c,0,0,sz)])
      const s=sx*sy*sz>0
      s?this.tri(...id[i]):this.tri(id[i][0],id[i][2],id[i][1])
    }
    const f=(k,p,q,r2,s)=>this.quadI(id[p][k],id[q][k],id[r2][k],id[s][k])
    f(0,1,3,7,5); f(0,0,4,6,2); f(1,2,6,7,3); f(1,0,1,5,4); f(2,4,5,7,6); f(2,0,2,3,1)
    const e=(p,q,k,l)=>this.quadI(id[p][l],id[q][l],id[q][k],id[p][k])
    e(1,5,1,0); e(4,0,1,0); e(3,2,1,2); e(0,1,1,2); e(5,4,1,2); e(6,7,1,2); e(7,3,1,0); e(2,6,1,0)
    e(1,3,0,2); e(2,0,0,2); e(7,5,0,2); e(4,6,0,2)
    return this
  }
  // A plain block without rounded edges, for small or distant parts.
  brick(x,y,z,w,h,d) {
    const a=w/2,c=d/2,X=x-a,Y=x+a,Z=z-c,W=z+c,H=y+h
    this.flat([X,y,W],[Y,y,W],[Y,H,W],[X,H,W]); this.flat([Y,y,Z],[X,y,Z],[X,H,Z],[Y,H,Z])
    this.flat([Y,y,W],[Y,y,Z],[Y,H,Z],[Y,H,W]); this.flat([X,y,Z],[X,y,W],[X,H,W],[X,H,Z])
    this.flat([X,H,W],[Y,H,W],[Y,H,Z],[X,H,Z])
    return this
  }
  // Turned on the y axis from [radius, height] pairs. Doubled points crease.
  lathe(x,y,z,profile,n=12,from=0,to=Math.PI*2) {
    let last=null
    for(let i=0;i<profile.length-1;i++) {
      const [r0,h0]=profile[i],[r1,h1]=profile[i+1]
      if(r0===r1&&h0===h1) { last=null; continue }
      const slope=(j)=>{ // smooth between segments unless creased
        const s=k=>{ const a=profile[k],b=profile[k+1]; if(!a||!b||(a[0]===b[0]&&a[1]===b[1])) return null; const l=Math.hypot(b[0]-a[0],b[1]-a[1]); return [(b[1]-a[1])/l,(a[0]-b[0])/l] }
        const p=s(j-1),q=s(j)
        return p&&q?[p[0]+q[0],p[1]+q[1]]:p??q
      }
      const ring=(r,h,[nr,ny])=>{ const o=[]; for(let k=0;k<=n;k++) { const a=from+(to-from)*k/n,c=Math.cos(a),s=Math.sin(a); o.push(this.v(x+r*s,y+h,z+r*c,nr*s,ny,nr*c)) } return o }
      const A=last??ring(r0,h0,slope(i)),B=ring(r1,h1,slope(i+1))
      for(let k=0;k<n;k++) { if(r0>0) this.tri(A[k],A[k+1],B[k+1]); if(r1>0) this.tri(A[k],B[k+1],B[k]) }
      last=B
    }
    return this
  }
  post(x,y,z,r,h,n=8,top=r) { return this.lathe(x,y,z,[[r,0],[top,h],[top,h],[0,h]],n) }
  ball(x,y,z,r,n=10,sy=1) {
    const p=[],m=Math.max(4,n>>1)
    for(let i=0;i<=m;i++) { const a=-Math.PI/2+Math.PI*i/m; p.push([Math.max(0,Math.cos(a)*r),Math.sin(a)*r*sy]) }
    p[0][0]=0; p[m][0]=0
    return this.lathe(x,y,z,p,n)
  }
  // Foliage: pointed, folded leaves around a dark heart, cut like paper. The
  // shape is the leaves, so no two plants share an outline.
  leaves(x,y,z,s,r,colours,n=30,sy=1) {
    const w=this.weight, c0=rgb(colours[0]); n=Math.round(n*1.1)
    this.c=c0.map(v=>v*.34); this.ball(x,y,z,s*.68,8,sy)
    for(let i=0;i<n;i++) { // shingled from the top down, every tip lifting a little
      const u=1-1.86*(i+.5)/n, a=i*2.39996+r()*.8, q=Math.sqrt(Math.max(0,1-u*u)), d=[q*Math.cos(a),u,q*Math.sin(a)], tw=(r()-.5)*1.5
      const t=[-Math.sin(a),0,Math.cos(a)], down=[u*Math.cos(a),-q,u*Math.sin(a)]
      const go=[0,1,2].map(k=>(down[k]*Math.cos(tw)+t[k]*Math.sin(tw))*(i%3?1:-.7)+d[k]*(.42+r()*.35)), m=Math.hypot(...go), g=go.map(v=>v/m)
      const sd=[g[1]*d[2]-g[2]*d[1],g[2]*d[0]-g[0]*d[2],g[0]*d[1]-g[1]*d[0]], sm=Math.hypot(...sd)||1, l=s*(.60+r()*.34), b=s*(.23+r()*.08)
      const root=d.map(v=>v*s*.64), P=(f,o,h,nn)=>this.v(x+root[0]+g[0]*l*f+sd[0]/sm*o+d[0]*h,y+(root[1]+g[1]*l*f+sd[1]/sm*o+d[1]*h)*sy,z+root[2]+g[2]*l*f+sd[2]/sm*o+d[2]*h,...nn,w)
      const k=rgb(colours[Math.floor(r()*colours.length)]), e=.62+.55*Math.max(0,u)+r()*.34; this.c=k.map(v=>Math.min(1,v*e))
      const side=o=>d.map((v,j)=>v+o*sd[j]/sm*.5), h=b*.55, shape=[[.22,.72],[.55,1],[.84,.74],[.98,.28]]
      for(const o of [-1,1]) { // two rounded halves folded along the vein
        const nn=side(o), v=[P(0,0,h*.6,nn),...shape.map(([f,w])=>P(f,o*b*w,0,nn)),P(1,0,h*.2,nn),P(.5,0,h,nn)], m=v[6]
        for(let k=0;k<5;k++) { o<0?this.tri(m,v[k],v[k+1]):this.tri(m,v[k+1],v[k]) ; if(s>10) o<0?this.tri(m,v[k+1],v[k]):this.tri(m,v[k],v[k+1]) }
      }
    }
    return this
  }
  // An outline in x and y pushed out along z. Convex or simple polygons,
  // counter-clockwise. `round` gives smooth sides for curved outlines.
  slab(points,z,d,round=false,back=true) {
    const tri=T.ShapeUtils.triangulateShape(points.map(p=>new T.Vector2(p[0],p[1])),[])
    const f=points.map(p=>this.v(p[0],p[1],z+d,0,0,1))
    for(const [a,b,c] of tri) this.tri(f[a],f[b],f[c])
    if(back) { const g=points.map(p=>this.v(p[0],p[1],z,0,0,-1)); for(const [a,b,c] of tri) this.tri(g[a],g[c],g[b]) }
    const k=points.length, nrm=i=>{ const a=points[i],b=points[(i+1)%k],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1; return [(b[1]-a[1])/l,(a[0]-b[0])/l] }
    for(let i=0;i<k;i++) {
      const a=points[i],b=points[(i+1)%k],n=nrm(i)
      const p=round?nrm((i+k-1)%k).map((v,j)=>v+n[j]):n, q=round?nrm((i+1)%k).map((v,j)=>v+n[j]):n
      this.quadI(this.v(a[0],a[1],z+d,p[0],p[1],0),this.v(a[0],a[1],z,p[0],p[1],0),this.v(b[0],b[1],z,q[0],q[1],0),this.v(b[0],b[1],z+d,q[0],q[1],0))
    }
    return this
  }
  // A round rod through points, for rails, ropes, arches and wires.
  rod(points,r,n=6,weigh) {
    let prev=null
    points.forEach((p,i)=>{
      const a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)]
      let t=[b[0]-a[0],b[1]-a[1],b[2]-a[2]]; const l=Math.hypot(...t)||1; t=t.map(v=>v/l)
      const up=Math.abs(t[1])>.9?[1,0,0]:[0,1,0]
      let s=[up[1]*t[2]-up[2]*t[1],up[2]*t[0]-up[0]*t[2],up[0]*t[1]-up[1]*t[0]]; const m=Math.hypot(...s)||1; s=s.map(v=>v/m)
      const u=[t[1]*s[2]-t[2]*s[1],t[2]*s[0]-t[0]*s[2],t[0]*s[1]-t[1]*s[0]], w=weigh?weigh(i/(points.length-1)):this.weight
      const ring=[]
      for(let k=0;k<=n;k++) { const g=k/n*Math.PI*2,c=Math.cos(g),e=Math.sin(g),d=[s[0]*c+u[0]*e,s[1]*c+u[1]*e,s[2]*c+u[2]*e]; ring.push(this.v(p[0]+d[0]*r,p[1]+d[1]*r,p[2]+d[2]*r,...d,w)) }
      if(prev) for(let k=0;k<n;k++) this.quadI(prev[k],prev[k+1],ring[k+1],ring[k])
      prev=ring
    })
    return this
  }
  // A gable, hip or curved roof over a rectangle, eaves included.
  roof(x,y,z,w,d,h,type='gable',over=7) {
    const a=w/2+over,c=d/2+over
    if(type==='hip') {
      const k=Math.min(a,c)*.82, g=a>c?[[-a+k,0],[a-k,0]]:[[0,-c+k],[0,c-k]], [p,q]=g
      const P=[x+p[0],y+h,z+p[1]],Q=[x+q[0],y+h,z+q[1]],A=[x-a,y,z+c],B=[x+a,y,z+c],C=[x+a,y,z-c],D=[x-a,y,z-c]
      if(a>c) this.flat(A,B,Q,P).flat(C,D,P,Q).flat(B,C,Q).flat(D,A,P)
      else this.flat(A,B,Q).flat(C,D,P).flat(B,C,P,Q).flat(D,A,Q,P)
    } else {
      const P=[x-a,y+h,z],Q=[x+a,y+h,z],A=[x-a,y,z+c],B=[x+a,y,z+c],C=[x+a,y,z-c],D=[x-a,y,z-c]
      this.flat(A,B,Q,P).flat(C,D,P,Q).flat(B,C,Q).flat(D,A,P)
    }
    return this
  }
  // Finished buffers as plain arrays, and where each level of detail ends.
  arrays() {
    const n=this.n
    // Largest pieces first. A distant block stops early and only loses what would
    // be smaller than a couple of pixels. Anything that shines always stays.
    const sizes=[16,8,4,0], parts=sizes.map(()=>[]), P=this.pos, I=this.base
    for(let i=0;i<I.length;i+=3) {
      const a=I[i]*3,b=I[i+1]*3,c=I[i+2]*3, ux=P[b]-P[a],uy=P[b+1]-P[a+1],uz=P[b+2]-P[a+2], vx=P[c]-P[a],vy=P[c+1]-P[a+1],vz=P[c+2]-P[a+2]
      const size=this.aux[I[i]*4+1]?99:Math.hypot(uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx)/2
      parts[size>=16?0:size>=8?1:size>=4?2:3].push(I[i],I[i+1],I[i+2])
    }
    const all=new Uint32Array(I.length+this.finer.length), ends=[]; let at=0
    for(const part of parts) { all.set(part,at); ends.push(at+=part.length) }
    all.set(this.finer,at)
    return {at:{position:this.pos.slice(0,n*3),normal:this.nor.slice(0,n*4),tint:this.tint.slice(0,n*4),aux:this.aux.slice(0,n*4),fx:this.fxa.slice(0,n*4),index:all},
      ends:{near:all.length,far:I.length,large:ends[0],plain:ends[1],shade:ends[2]}}
  }
  geometry() {
    const {at,ends}=this.arrays(), g=new T.BufferGeometry(), A=(a,s,norm)=>new T.BufferAttribute(a,s,norm)
    g.setAttribute('position',A(at.position,3)); g.setAttribute('normal',A(at.normal,4,true)); g.setAttribute('tint',A(at.tint,4,true))
    g.setAttribute('aux',A(at.aux,4,true)); g.setAttribute('fx',A(at.fx,4)); g.setIndex(A(at.index,1)); g.userData=ends
    return g
  }
}
// A crescent: circle (x,y,r) less circle (u,v,q), as one outline.
export function crescent(x,y,r,u,v,q,n=26) {
  const dx=u-x,dy=v-y,d=Math.hypot(dx,dy),a=(r*r-q*q+d*d)/(2*d),h=Math.sqrt(Math.max(0,r*r-a*a)),m=Math.atan2(dy,dx)
  const w=Math.atan2(h,a), k=Math.atan2(h,a-d), o=[]
  for(let i=0;i<=n;i++) { const t=m+w+(2*Math.PI-2*w)*i/n; o.push([x+Math.cos(t)*r,y+Math.sin(t)*r]) }
  for(let i=1;i<n;i++) { const t=m-k-(2*Math.PI-2*k)*i/n; o.push([u+Math.cos(t)*q,v+Math.sin(t)*q]) }
  return o
}
export const arc=(cx,cy,r,a,b,n=12,ry=r)=>Array.from({length:n+1},(_,i)=>{ const t=a+(b-a)*i/n; return [cx+Math.cos(t)*r,cy+Math.sin(t)*ry] })
