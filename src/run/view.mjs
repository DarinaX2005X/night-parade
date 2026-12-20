// What the eye sees of the rules. The rules move in equal steps and the screen
// does not, so everybody is drawn part of the way between their last two
// steps. The picture also needs a few things the rules have no word for: who
// is being talked to, which window is being sung to.
import {sagAt} from '../world/copper.mjs'

const FAR=70 // a longer step than this was a jump, not a walk

export function createView() {
  let seen=new WeakMap()
  const each=(s,f)=>{
    f(s.lead)
    for(const a of s.band) f(a)
    for(const a of s.crowd) f(a)
    for(const a of s.clerks) f(a)
    if(s.registrar) f(s.registrar)
    for(const q of s.scenes) for(const a of q.cast) f(a)
  }
  const keep=a=>{ let r=seen.get(a); if(!r) seen.set(a,r={x:a.x,y:a.y,z:a.z??0,stride:a.stride??0,body:{}}); else { r.x=a.x; r.y=a.y; r.z=a.z??0; r.stride=a.stride??0 } }
  let part=1, bridge=null
  const between=a=>{
    const r=seen.get(a)
    if(!r) return a
    const b=Object.assign(r.body,a)
    const sag=sagAt(bridge,a.x,a.y); if(sag) b.z=(a.z??0)+sag
    if(part<1&&Math.abs(a.x-r.x)+Math.abs(a.y-r.y)<FAR) {
      b.x=r.x+(a.x-r.x)*part; b.y=r.y+(a.y-r.y)*part
      if(a.z!==undefined) b.z=r.z+(a.z-r.z)*part+sag
      if(a.stride!==undefined) b.stride=r.stride+(a.stride-r.stride)*part
    }
    return b
  }
  const lists={band:[],crowd:[],clerks:[],scenes:[]}
  const fill=(list,from,f)=>{ list.length=from.length; for(let i=0;i<from.length;i++) list[i]=f(from[i]); return list }
  let of=null, page=null
  return {
    // Call before every step of the rules.
    before(state) { each(state,keep) },
    // The same state with everybody in between. `at` is 0..1 through the step.
    look(state,at=1,more=null) {
      part=at; bridge=state.bridge
      if(of!==state) { of=state; page=Object.create(state) }
      page.lead=between(state.lead)
      page.band=fill(lists.band,state.band,between); page.crowd=fill(lists.crowd,state.crowd,between)
      page.clerks=fill(lists.clerks,state.clerks,between); page.registrar=state.registrar&&between(state.registrar)
      page.scenes=fill(lists.scenes,state.scenes,q=>{ const c=Object.create(q); c.cast=q.cast.map(between); return c })
      page.stages=state.profile?.awake
      const w=state.profile?.awake; let sum=0,n=0; if(w) for(const k in w) { sum+=w[k]; n++ }
      page.awakeShare=n?sum/n:0
      page.talkAt=state.talk?person(page,state.talk.who):null
      if(more) Object.assign(page,more); else page.window=undefined
      return page
    },
    clear() { seen=new WeakMap() }
  }
}

// Where somebody with a name is standing right now.
export function person(s,who) {
  if(who==='registrar'&&s.registrar) return s.registrar
  for(const m of s.band) if(m.kind===who) return m
  for(const q of s.scenes) for(const a of q.cast) if(a.id===who) return a
  return null
}
