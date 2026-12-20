// The plan of Bellwater: which house stands where, where the lamps are, what
// is water. Pure and deterministic, no three.js, runs in Node. The rules use
// `houses` and `lamps`; the renderer builds the same lists in three dimensions.
//
// Directions: an angle a points to (sin a, cos a) on the plan, so 0 faces
// south (+y), PI/2 faces east (+x). That is also rotation.y in three.js.
import {coreRoads,roads} from '../map.mjs'
import {districts,districtAt,interiors} from '../districts.mjs'

export function random(seed) {
  let s=seed>>>0||1
  return ()=>{ s=(s+0x6D2B79F5)>>>0; let t=s; t=Math.imul(t^t>>>15,t|1); t^=t+Math.imul(t^t>>>7,t|61); return ((t^t>>>14)>>>0)/4294967296 }
}
const hash=(...n)=>n.reduce((h,v)=>Math.imul(h^Math.round(v),0x9E3779B1)>>>0,0x811C9DC5)
const overlaps=(a,b,m=0)=>a[0]<b[2]+m && a[2]>b[0]-m && a[1]<b[3]+m && a[3]>b[1]-m

// Water lies under the roads that cross it; those stretches become bridges.
export const waters=[
  {kind:'canal',rect:[-9000,548,9000,802]},
  {kind:'sea',  rect:[6545,-9000,12000,9000]},
  {kind:'sea',  rect:[5860,2700,6545,9000]},
  {kind:'marsh',rect:[-9000,-700,-6450,2460]},
  {kind:'dock', rect:[4750,1090,6210,2060]},
  {kind:'dock', rect:[3370,2680,5470,3960]},
  {kind:'brine',rect:[-3220,3400,1190,5310]},
  {kind:'brine',rect:[-3220,5310,2700,7000]},
  {kind:'brine',rect:[1500,4560,2700,5310]}
]
export const waterAt=(x,y)=>waters.find(({rect:r})=>x>r[0]&&x<r[2]&&y>r[1]&&y<r[3])??null

// Ground kept free behind each stage for its landmark.
export const landmarkPlots=districts.map(({id,x,y})=>{
  const depth={moon:520,glass:560,rail:480,ferry:470,salt:500,rain:375,rope:470}[id]
  const top=id==='moon'?60:y-120, half=id==='moon'?372:405
  return {id,x,y:top,rect:[x-half,top-depth,x+half,top]}
})

// What each district builds: width, storeys, and the trades on the street.
const building={
  moon: {w:[150,240],s:[2,4],kinds:['shop','home','home','shop','tall','cafe'],gap:.05},
  glass:{w:[160,250],s:[2,3],kinds:['home','glasshouse','shop','glasshouse','home','cafe'],gap:.17},
  rail: {w:[190,300],s:[2,4],kinds:['works','shed','home','tall','shop','works'],gap:.09},
  ferry:{w:[130,210],s:[2,3],kinds:['home','boathouse','shop','home','cafe','boathouse'],gap:.12},
  salt: {w:[130,200],s:[1,3],kinds:['home','mill','shed','home','shop'],gap:.34},
  rain: {w:[120,190],s:[3,5],kinds:['shop','shop','tall','home','dyer','cafe'],gap:.03},
  rope: {w:[180,290],s:[2,3],kinds:['works','home','loft','shop','loft','home'],gap:.12}
}

const grid=new Map(), size=512
const cellsOf=r=>{
  const out=[]
  for(let i=Math.floor(r[0]/size);i<=Math.floor(r[2]/size);i++) for(let j=Math.floor(r[1]/size);j<=Math.floor(r[3]/size);j++) out.push(i*4096+j)
  return out
}
function occupy(r) { for(const k of cellsOf(r)) { if(!grid.has(k)) grid.set(k,[]); grid.get(k).push(r) } }
function taken(r,margin) { return cellsOf([r[0]-margin,r[1]-margin,r[2]+margin,r[3]+margin]).some(k=>grid.get(k)?.some(o=>overlaps(r,o,margin))) }
const onRoad=(r,m)=>roads.some(o=>overlaps(r,o,m))

// The outline of everything walkable, as straight runs with an outward normal.
export const edges=[]
roads.forEach((r,i)=>{
  const sides=[ // axis, fixed line, from, to, normal
    ['x',r[1],r[0],r[2],0,-1],['x',r[3],r[0],r[2],0,1],
    ['y',r[0],r[1],r[3],-1,0],['y',r[2],r[1],r[3],1,0]]
  for(const [axis,line,from,to,nx,ny] of sides) {
    const out=line+(nx+ny)*2, a=axis==='x'?0:1, b=1-a
    let free=[[from,to]]
    const cut=o=>{ free=free.flatMap(([s,e])=>[[s,Math.min(e,o[a])],[Math.max(s,o[a+2]),e]].filter(([p,q])=>q-p>6)) }
    roads.forEach((o,j)=>{
      if(i!==j && o[b]<=out && o[b+2]>=out) cut(o)
      // Two rectangles can share one outline. The first of them owns it.
      else if(j<i && (nx+ny<0?o[b]:o[b+2])===line) cut(o)
    })
    for(const [s,e] of free) edges.push({axis,line,from:s,to:e,nx,ny,road:i,
      x:axis==='x'?(s+e)/2:line,y:axis==='x'?line:(s+e)/2,length:e-s})
  }
})

export const houses=[], lamps=[], dressing=[], rails=[], backs=[]
for(const p of landmarkPlots) occupy(p.rect)
const inRoom=e=>interiors.find(({rect:r})=>e.x>r[0]-3&&e.x<r[2]+3&&e.y>r[1]-3&&e.y<r[3]+3)
const at=(e,s,off)=>e.axis==='x'?[s,e.line+e.ny*off]:[e.line+e.nx*off,s]
const facing=e=>Math.atan2(-e.nx,-e.ny) // the facade looks back at the road

// Low Moon is built first, so its streets get the pick of every corner.
const isCore=e=>e.road<coreRoads.length
const order=[...edges].sort((a,b)=>isCore(b)-isCore(a) || b.length-a.length || a.x-b.x || a.y-b.y)
const gaps=[]
for(const e of order) {
  if(inRoom(e)) continue
  const rnd=random(hash(e.x,e.y,e.nx,e.ny,7))
  const angle=facing(e)
  // The two blocks inside the Night Market are single houses, seen all round.
  if(e.axis==='x' && e.length<300 && e.y>1100 && e.y<1440 && Math.abs(e.x)<400) {
    const [x,y]=at(e,(e.from+e.to)/2,14), w=e.length-28, d=124, seed=hash(x,y,w), north=e.ny>0
    houses.push({id:houses.length,x,y,w,d,h:(e.x<0?3:2)*104+58+(north?30:0),side:angle,district:'moon',kind:north?'shop':'cafe',seed,storeys:e.x<0?3:2,water:false,free:true})
    occupy([x-w/2,Math.min(y,y+e.ny*d),x+w/2,Math.max(y,y+e.ny*d)])
    continue
  }
  let s=e.from, open=null
  const close=to=>{ if(open!==null && to-open>16) gaps.push({e,from:open,to}); open=null }
  while(s<e.to-8) {
    const [px,py]=at(e,s+20,60)
    const id=districtAt(px,py).id, set=building[id]
    const water=waterAt(...at(e,s+20,46))
    const left=e.to-s
    let placed=false
    if((!water || water.kind==='brine' && rnd()<.22) && left>64 && !(e.length>420 && rnd()<set.gap)) {
      let w=Math.min(left,set.w[0]+rnd()*(set.w[1]-set.w[0]))
      if(left-w<set.w[0]*.62) w=left<=set.w[1]*1.15?left:left/2
      w=Math.round(w)
      for(const [gap,deep] of [[30,set.w[0]*.9+rnd()*70],[30,120],[16,84],[12,64]]) {
        const d=Math.round(deep), u=(w-5)/2
        const [cx,cy]=at(e,s+w/2,gap)
        const rect=e.axis==='x'
          ?[cx-u,Math.min(cy,cy+e.ny*d),cx+u,Math.max(cy,cy+e.ny*d)]
          :[Math.min(cx,cx+e.nx*d),cy-u,Math.max(cx,cx+e.nx*d),cy+u]
        if(taken(rect,2) || onRoad(rect,6)) continue
        if(waters.some(o=>o.kind!=='brine'&&overlaps(rect,o.rect,16))) continue
        const seed=hash(cx,cy,w), r2=random(seed)
        const kind=set.kinds[Math.floor(r2()*set.kinds.length)]
        const storeys=Math.round(set.s[0]+r2()*(set.s[1]-set.s[0])-.2)+(kind==='tall'?1:0)
        close(s)
        houses.push({id:houses.length,x:cx,y:cy,w:w-5,d,h:Math.round(storeys*104+34+r2()*26),side:angle,
          district:id,kind,seed,storeys,water:!!water})
        occupy(rect)
        s+=w; placed=true
        break
      }
    }
    if(!placed) { open??=s; s+=water?60:22 }
  }
  close(e.to)
}

// Lamps stand on the kerb. Bridges and quays carry them on the rail.
const lampNear=(x,y,m)=>lamps.some(l=>Math.hypot(l.x-x,l.y-y)<m)
for(const e of order) {
  if(e.length<70) continue
  const n=Math.max(1,Math.round(e.length/(isCore(e)?255:330)))
  for(let i=0;i<n;i++) {
    const s=e.from+e.length*Math.min(.97,(i+(n===1?.5:(e.nx+e.ny>0?.72:.28)))/n)
    const [x,y]=at(e,s,9)
    if(landmarkPlots.some(p=>Math.abs(x-p.x)<190&&y>p.y-60&&y<p.y+1000)) continue // keep every stage in plain sight
    if(roads.some(r=>x>r[0]-6&&x<r[2]+6&&y>r[1]-6&&y<r[3]+6) || lampNear(x,y,isCore(e)?170:215)) continue
    lamps.push({id:lamps.length,x:Math.round(x),y:Math.round(y),district:districtAt(x,y).id,side:facing(e),water:!!waterAt(...at(e,s,46))})
  }
}

// Every stretch without a house gets a quay rail, a garden wall or a yard.
const yard={
  canal:['rowboat','barge','mooring','mooring'],sea:['mooring','buoy','rowboat'],dock:['barge','crane','rowboat','mooring','buoy'],
  brine:['saltcone','saltcone','sluice','windpump'],marsh:['reeds','rowboat','reeds'],
  moon:['tree','crates','kiosk','planter'],glass:['tree','cloche','tree','planter','fern'],rail:['crates','signal','tank','wagon'],
  ferry:['crates','anchor','buoyrack','tree'],salt:['saltcone','crates','barrow'],rain:['vat','planter','crates','tree'],rope:['spool','tree','crates','spool','cart']}
for(const {e,from,to} of gaps) {
  const mid=(from+to)/2, water=waterAt(...at(e,mid,46)), [x,y]=at(e,mid,10)
  const id=districtAt(x,y).id, rnd=random(hash(x,y,91)), [a,b]=at(e,mid,30)
  if(landmarkPlots.some(({rect:r})=>a>r[0]&&a<r[2]&&b>r[1]&&b<r[3])) continue
  rails.push({x,y,length:to-from,side:facing(e),district:id,kind:water?'rail':'wall',axis:e.axis,seed:hash(x,y,5)})
  const list=yard[water?water.kind:id]
  for(let s=from+30;s<to-20;s+=water?130+rnd()*170:74+rnd()*60) {
    const type=list[Math.floor(rnd()*list.length)]
    const [px,py]=at(e,s,water?70+rnd()*110:66+rnd()*40), r=water?30:26
    const rect=[px-r,py-r,px+r,py+r]
    if(taken(rect,4) || onRoad(rect,water?24:10) || !!waterAt(px,py)!==!!water) continue
    occupy(rect)
    dressing.push({type,x:px,y:py,side:facing(e)+(rnd()-.5)*.5,district:id,seed:hash(px,py,3),s:.85+rnd()*.35,water:!!water})
  }
}

// Things beside doors, on the strip between the kerb and the wall.
const doorside={moon:['pots','bench','barrel','bicycle','postbox'],glass:['pots','fern','bench','pots'],rail:['barrel','trolley','crate','bench'],
  ferry:['barrel','lobster','bench','pots'],salt:['barrel','pots','sacks'],rain:['umbrellas','baskets','pots','barrel'],rope:['coil','barrel','sacks','bench']}
for(const h of houses) {
  if(h.w<=110) continue
  const rnd=random(h.seed^0x55aa), nx=Math.sin(h.side), ny=Math.cos(h.side), list=doorside[h.district]
  const u=(rnd()<.5?-1:1)*(h.w*.5-24)
  dressing.push({type:list[Math.floor(rnd()*list.length)],x:h.x+ny*u+nx*13,y:h.y-nx*u+ny*13,
    side:h.side,district:h.district,seed:h.seed^77,s:1,near:true})
}

// Lines of flags, lanterns and washing from one facade to the one opposite.
const strung={moon:['bunting','lanterns','laundry'],glass:['lanterns','vines','bunting'],rail:['cables','bunting','lanterns'],
  ferry:['bunting','laundry','signals'],salt:['laundry','bunting','laundry'],rain:['cloths','lanterns','cloths'],rope:['ropes','laundry','bunting']}
const inSight=(x,y,w=230)=>landmarkPlots.some(p=>Math.abs(x-p.x)<w && y>p.y-40 && y<p.y+1250)
export const spans=[]
for(const h of houses) {
  const nx=Math.sin(h.side), ny=Math.cos(h.side)
  if(nx<-.5||ny<-.5) continue
  let best=null
  for(const o of houses) {
    if(Math.cos(o.side-h.side)>-.9) continue
    const along=Math.abs((o.x-h.x)*ny)+Math.abs((o.y-h.y)*nx), across=(o.x-h.x)*nx+(o.y-h.y)*ny
    if(across>120&&across<420&&along<70&&(!best||along<best.along)) best={o,along}
  }
  // Nothing hangs across the view of a stage, or over the mouth of a junction.
  const mx=(h.x+(best?.o.x??h.x))/2, my=(h.y+(best?.o.y??h.y))/2
  if(!best || spans.some(s=>Math.hypot(s.x-h.x,s.y-h.y)<250) || inSight(mx,my)) continue
  const rnd=random(h.seed^0x1234), top=Math.min(h.h,best.o.h)-24-rnd()*50
  spans.push({x:h.x,y:h.y,u:best.o.x,v:best.o.y,z:Math.max(262,Math.min(345,top+40)),house:h.id,other:best.o.id,
    district:h.district,type:strung[h.district][Math.floor(rnd()*3)],seed:h.seed})
}

// A taller second row fills the sky behind the street without being walkable.
for(const h of houses) {
  const rnd=random(h.seed^0xbeef)
  if(h.water || rnd()<.18) continue
  const nx=Math.sin(h.side), ny=Math.cos(h.side), w=110+rnd()*120, d=100+rnd()*60
  const off=h.d+24+rnd()*60+d/2, x=h.x-nx*off, y=h.y-ny*off
  const ux=Math.abs(nx)>.5?d:w, uy=Math.abs(nx)>.5?w:d
  const rect=[x-ux/2,y-uy/2,x+ux/2,y+uy/2]
  if(taken(rect,8)||onRoad(rect,40)||waters.some(o=>overlaps(rect,o.rect,10))) continue
  occupy(rect)
  backs.push({house:h.id,x,y,w:ux,d:uy,h:h.h+70+rnd()*210,district:h.district,seed:h.seed^99,kind:['slab','spire','tank','dome','slab','gable'][Math.floor(rnd()*6)]})
}

// Where a road crosses water: the part of it that is a deck.
export const decks=[]
roads.forEach((r,i)=>{
  for(const w of waters) {
    const o=[Math.max(r[0],w.rect[0]),Math.max(r[1],w.rect[1]),Math.min(r[2],w.rect[2]),Math.min(r[3],w.rect[3])]
    if(o[2]-o[0]<30||o[3]-o[1]<30) continue
    decks.push({rect:o,kind:w.kind,road:i,along:r[2]-r[0]>r[3]-r[1]?'x':'y',name:i===1?'copper':i===2?'quay':null})
  }
})
export default {houses,lamps}
