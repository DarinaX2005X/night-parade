import {outerRoads} from './districts.mjs'

export const coreRoads = [
 [-540,60,680,520],[-268,480,-202,900],[320,480,560,900],
 [-540,830,680,1130],[-155,1080,155,1820],[-540,1030,-335,1580],
 [385,1030,680,1580],[-540,1410,680,1580]
]
export const roads=[...coreRoads,...outerRoads]

// Retain insertion order for deterministic sliding. Include the adjacent
// 128 units so short steering and proximity checks can cross a cell edge.
const cells=new Map(), empty=[]
const cell=x=>Math.floor(x/384)
for(const road of roads) {
  const [l,t,r,b]=road
  for(let row=cell(t-128);row<=cell(b+128);row++) {
    for(let col=cell(l-128);col<=cell(r+128);col++) {
      const key=row*1000+col
      if(!cells.has(key)) cells.set(key,[])
      cells.get(key).push(road)
    }
  }
}
export function localRoads(x,y) {
  return cells.get(cell(y)*1000+cell(x)) ?? empty
}
export function insideCore(x,y) {
 for (const [l,t,r,b] of coreRoads) if (x>=l && x<=r && y>=t && y<=b) return true
 return false
}
export function inside(x,y) {
 for (const [l,t,r,b] of localRoads(x,y)) if (x>=l && x<=r && y>=t && y<=b) return true
 return false
}
export const members = [
 {kind:'bass',name:'Kai',x:0,y:1370},
 {kind:'brass',name:'Inez',x:-235,y:975},
 {kind:'keys',name:'Sol',x:430,y:1060}
]
export const listeners = [
 [-63,1580],[85,1559],[-80,1510],[63,1480],[-49,1440],[98,1423],
 [-83,1360],[65,1310],[-56,1280],[93,1248],[-92,1210],[50,1184],
 [-54,1140],[88,1115],[-96,1080],[37,1052],[-68,1012],[77,965],[-24,940],[12,875],
 [-172,1050],[-275,1060],[-312,930],[-159,898],[-440,1270],[-382,1490],
 [170,1040],[207,935],[280,990],[343,1090],[397,980],[510,1042],[508,931],[343,866],[521,1260],[424,1475]
].map(([x,y])=>({x,y}))
export const zones = {lane:'Wick Lane',market:'Night Market',copper:'Copper Bridge',quay:'Lantern Quay',stage:'Moon Shell'}
export function zoneAt({x,y}) {
 if (y<=520) return 'stage'
 if (y<830) return x<0?'copper':'quay'
 if (y<1130 || Math.abs(x)>160) return 'market'
 return 'lane'
}


// A door sits in the centre of a real overlap between two street rectangles.
// Any two doors in a rectangle have a walkable straight segment between them.
// This keeps the guide on the same geometry as the feet, including indoors.
const doors=[]
const entrances=roads.map(()=>[])
for(let i=0;i<roads.length;i++) {
  const [l,t,r,b]=roads[i]
  for(let j=0;j<i;j++) {
    const other=roads[j]
    const left=Math.max(l,other[0]), top=Math.max(t,other[1])
    const right=Math.min(r,other[2]), bottom=Math.min(b,other[3])
    // Ignore tiny accidental overlaps at the corner of a wider junction.
    if(right-left<24 || bottom-top<24) continue
    entrances[i].push(doors.length)
    entrances[j].push(doors.length)
    doors.push({x:(left+right)/2,y:(top+bottom)/2})
  }
}
const links=doors.map(()=>[])
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
for(const group of entrances) for(const from of group) for(const to of group) {
  if(from!==to) links[from].push({to,length:distance(doors[from],doors[to])})
}
function contains([l,t,r,b],p) {
  return p.x>=l && p.y>=t && p.x<=r && p.y<=b
}

// A distance-weighted route including both endpoints. Call again at a turn
// or on a missed hint. Off-road targets never snap through walls.
export function walkRoute(a,b) {
  const start={x:a.x,y:a.y}, end={x:b.x,y:b.y}
  const n=doors.length
  const cost=new Float64Array(n).fill(Infinity)
  const tail=new Float64Array(n).fill(Infinity)
  const via=new Int32Array(n).fill(-1)
  const visited=new Uint8Array(n)
  for(let i=0;i<roads.length;i++) {
    const from=contains(roads[i],start), to=contains(roads[i],end)
    if(from && to) return [start,end]
    if(from) for(const j of entrances[i]) cost[j]=distance(start,doors[j])
    if(to) for(const j of entrances[i]) tail[j]=distance(doors[j],end)
  }
  let best=Infinity, last=-1
  for(;;) {
    let u=-1, min=best
    for(let i=0;i<n;i++) if(!visited[i] && cost[i]<min) { u=i; min=cost[i] }
    if(u<0) break
    visited[u]=1
    if(min+tail[u]<best) { best=min+tail[u]; last=u }
    for(const {to,length} of links[u]) {
      if(min+length<cost[to]) { cost[to]=min+length; via[to]=u }
    }
  }
  if(last<0) return []
  const route=[end]
  for(let i=last;i>=0;i=via[i]) {
    const p=doors[i]
    if(distance(p,route.at(-1))>0 && distance(p,start)>0) route.push({...p})
  }
  route.push(start)
  return route.reverse()
}
