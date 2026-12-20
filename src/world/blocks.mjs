// What stands in each square block of the city, and how to model one. It runs
// in a worker while the street is being walked, or on the page without one.
import {Forge} from './forge.mjs'
import {Panes} from './surfaces.mjs'
import {house,back} from './facades.mjs'
import {lamp,span,rail,deck,quays,dress} from './furniture.mjs'
import {landmark} from './landmarks.mjs'
import {houses,lamps,spans,rails,dressing,backs,decks,waters,landmarkPlots,waterAt} from './layout.mjs'
import {districtAt,bounds} from '../districts.mjs'

export const S=640
export function listBlocks() {
  const cells=new Map(), at=(x,y)=>{ const i=Math.floor(x/S),j=Math.floor(y/S),k=i*1000+j; let c=cells.get(k); if(!c) cells.set(k,c={k,x:(i+.5)*S,y:(j+.5)*S,jobs:[]}); return c }
  for(const h of houses) at(h.x,h.y).jobs.push((f,p)=>house(f,p,h))
  for(const l of lamps) at(l.x,l.y).jobs.push(f=>lamp(f,l))
  for(const s of spans) at(s.x,s.y).jobs.push(f=>span(f,s))
  for(const r of rails) at(r.x,r.y).jobs.push(f=>rail(f,r))
  for(const d of dressing) at(d.x,d.y).jobs.push(f=>dress(f,d))
  for(const b of backs) at(b.x,b.y).jobs.push((f,p)=>back(f,p,b))
  for(const d of decks) if(d.name!=='copper') { const x=(d.rect[0]+d.rect[2])/2,y=(d.rect[1]+d.rect[3])/2; at(x,y).jobs.push(f=>deck(f,d,districtAt(x,y).id)) }
  for(const m of landmarkPlots) at(m.x,m.y-60).jobs.push((f,p)=>landmark(f,p,m.id))
  for(let i=Math.floor((bounds[0]-900)/S);i<=Math.floor((bounds[2]+900)/S);i++) for(let j=Math.floor((bounds[1]-900)/S);j<=Math.floor((bounds[3]+900)/S);j++) {
    const r=[i*S,j*S,(i+1)*S,(j+1)*S]
    for(const w of waters) if(w.rect[0]<=r[2]&&w.rect[2]>=r[0]&&w.rect[1]<=r[3]&&w.rect[3]>=r[1]) {
      const m=w.rect, c=at(r[0]+1,r[1]+1)
      c.jobs.push(f=>quays(f,waters,r,(x,y)=>!!waterAt(x,y))(districtAt(Math.max(m[0],Math.min(m[2],c.x)),c.y).id,w))
    }
  }
  return cells
}
// Plain arrays, ready to be handed over.
export function modelBlock(cell) {
  const f=new Forge(), p=new Panes()
  for(const job of cell.jobs) { job(f,p); f.stack.length=0; f.m=[1,0,0,0,0,1,0,0,0,0,1,0]; f.still(); f.fine(false) }
  return {solid:f.n?f.arrays():null,glass:p.i.length?p.arrays():null}
}
