// North is up. Geometry describes foot centres, in the same units as Low Moon.
// Venue anchors are standing positions. The facade sits upstage of the apron.
export const districts = [
  {id:'moon', name:'Low Moon', venue:'Moon Shell', x:0, y:130},
  {id:'glass', name:'Glass Hill', venue:'Skylight', x:0, y:-4800},
  {id:'rail', name:'Switchyard', venue:'Bay Nine', x:5100, y:-2500},
  {id:'ferry', name:'Ferry End', venue:'Chain Pier', x:5400, y:2200},
  {id:'salt', name:'The Salt Pans', venue:'Brine Organ', x:0, y:6200},
  {id:'rain', name:'Rainmarket', venue:'Cloth Hall', x:-5100, y:2350},
  {id:'rope', name:'Ropewalk', venue:'Spindle', x:-5400, y:-1100}
]

export function districtAt(x,y) {
  let best=Infinity, here=districts[0]
  for(const d of districts) {
    const distance=(x-d.x)**2+(y-d.y)**2
    if(distance<best) { best=distance; here=d }
  }
  return here
}

export const outerRoads=[]
export const interiors=[]
export const streets=[]

// Each elbow shares its full width with the following stretch. Foot trails
// can turn anywhere inside that overlap. Signs and route hints use the same
// street names and centre lines as these collision rectangles.
function street(name,width,...points) {
  const half=width/2
  const rects=[]
  for(let i=1;i<points.length;i++) {
    const [x,y]=points[i-1], [u,v]=points[i]
    if(x!==u && y!==v) throw new Error('Diagonal on '+name)
    const rect=[Math.min(x,u)-half,Math.min(y,v)-half,
                Math.max(x,u)+half,Math.max(y,v)+half]
    outerRoads.push(rect)
    rects.push(rect)
  }
  streets.push({name,width,points,rects})
}
function room(id,name,rect) {
  outerRoads.push(rect)
  interiors.push({id,name,rect})
}

for(const {id,x,y} of districts) {
  if(id!=='moon') outerRoads.push([x-380,y-120,x+380,y+420])
}

// Six spokes. Keep the old ferry lane and both bridge mouths clear.
// West: the winding house can be approached along either side of the rope.
street('Hawser Row',200,[-515,350],[-2650,350],[-2650,-875],[-5220,-875])
street('Spool Lane',132,[-1530,350],[-1530,-370],[-2150,-370],[-2150,-875],[-2650,-875])
street('Wheel Steps',144,[-3820,-875],[-3820,-1700],[-4810,-1700],[-4810,-875])
room('rope','Winding House',[-4710,-1050,-4050,-700])

// North: steps up through the potting room or a broad boiler ramp.
street('Glass Stair',160,[-455,100],[-455,-1790],[0,-1790],[0,-4500])
street('Boiler Ramp',260,[-455,-1110],[-1180,-1110],[-1180,-4570],[-180,-4570])
street('Fern Terrace',180,[-1180,-3330],[0,-3330])
room('glass','Potting Room',[-230,-4100,230,-3580])

// North-east: a high viaduct above the clock side of the shed.
street('Clock Street',200,[645,350],[2180,350],[2180,-1070],[3730,-1070],[3730,-2260],[4920,-2260])
street('Upper Viaduct',292,[2180,-1070],[2180,-3130],[4300,-3130],[4300,-2260])
street('Porter Steps',132,[1020,350],[1020,-1710],[2180,-1710])
room('rail','Baggage Hall',[3900,-2430,4620,-2080])

// South-east: passenger deck and the quieter service gangway.
street('Berth Road',200,[650,985],[3250,985],[3250,2430],[5240,2430])
street('Chain Rail',144,[3250,985],[4640,985],[4640,2430])
street('Sailmakers Row',220,[1520,985],[1520,2430],[3250,2430])
room('ferry','Waiting Room',[3600,2200,4340,2630])

// South: the short tidal walk, a dry elevated rim and an inspection crossing.
street('Salt Road',240,[0,1770],[0,3240])
street('Low Stones',132,[0,3240],[0,5240],[-660,5240],[-660,6430],[-210,6430])
street('Dry Rim',266,[0,3240],[1350,3240],[1350,6430],[230,6430])
street('Lock Walk',156,[0,4430],[1350,4430])
room('salt','Pump Gallery',[-870,5460,-435,6110])

// South-west: three awning aisles feed the market. The gallery is a cut
// back to the forked canvas, open to pedestrians on either side.
street('Forked Canvas',200,[-505,985],[-3030,985],[-3030,2590],[-4860,2590])
street('Dye Lane',174,[-1700,985],[-1700,2590],[-3030,2590])
street('Scallop Row',150,[-1700,1760],[-3030,1760])
room('rain','Dye Gallery',[-2670,1590,-2070,1930])

// Outer promenade. No leg needs a crossing in Low Moon. The loops behind
// the landmarks return at the wings, leaving clear ground for each facade.
street('West Terrace',268,[-5660,-890],[-6290,-890],[-6290,-3220],[-4470,-3220],[-4470,-4570],[-1180,-4570])
street('Loom Walk',150,[-4810,-1700],[-4810,-3220])
street('Garden Steps',160,[-3010,-4570],[-3010,-3330],[-1180,-3330])
street('Roof Walk',218,[-150,-4570],[1550,-4570],[1550,-5280],[3780,-5280],[3780,-4070],[5630,-4070],[5630,-2260],[5310,-2260])
street('Signal Lane',142,[2180,-3130],[2180,-4570],[1550,-4570])
street('Night Mail',204,[3780,-4070],[3780,-3130])
street('East Seawall',250,[5630,-2260],[6370,-2260],[6370,2430],[5630,2430])
street('Crossing Nine',142,[3730,-1070],[5470,-1070],[5470,985],[4640,985])
street('Lamp Walk',186,[5470,30],[6370,30])
street('Anchor Road',234,[5620,2430],[5620,4100],[4310,4100],[4310,5350],[2820,5350],[2820,6430],[1350,6430])
street('Turbine Cut',154,[3250,2430],[3250,4100],[4310,4100])
street('Dry Dock',188,[1350,4430],[3250,4430],[3250,4100])
street('Sailcloth Levee',244,[-660,6430],[-3330,6430],[-3330,5430],[-4510,5430],[-4510,4120],[-5750,4120],[-5750,2590],[-5270,2590])
street('Rake Track',138,[-1700,2590],[-1700,5430],[-3330,5430])
street('Potters Quay',188,[-4510,4120],[-3030,4120],[-3030,2590])
street('Mill Bridge',224,[-6290,-890],[-6290,2590],[-5750,2590])
street('Workers Bridge',146,[-3820,-875],[-3820,2590])
street('Twine Row',166,[-3820,1350],[-4800,1350],[-4800,1740],[-6290,1740])

export const bounds=[
  Math.min(...outerRoads.map(r=>r[0])), Math.min(...outerRoads.map(r=>r[1])),
  Math.max(...outerRoads.map(r=>r[2])), Math.max(...outerRoads.map(r=>r[3]))
]

// The engraved city plan deliberately enlarges Low Moon. Each survey mark
// pairs a physical junction with an ink position on the 1680 × 1200 sheet.
// The map cursor follows individual sides of a loop, including both bridges.
const survey = [
  // Ropewalk
  [-515,350,681,503],[-1530,350,615,497],[-2650,350,530,496],
  [-1530,-370,603,448],[-2150,-370,580,440],[-2150,-875,567,408],
  [-2650,-875,525,431],[-3820,-875,418,477],[-4810,-875,354,469],
  [-3820,-1700,412,432],[-4810,-1700,368,431],
  [-5220,-875,300,475],[-5400,-1100,288,475],[-5660,-890,281,475],
  // Glass Hill
  [-455,100,681,463],[-455,-1110,645,393],[-455,-1790,638,322],
  [0,-1790,683,281],[0,-3330,715,255],[0,-4500,794,240],
  [-1180,-1110,619,387],[-1180,-3330,625,301],[-1180,-4570,666,243],
  [-180,-4570,779,240],[0,-4800,794,240],
  // Switchyard
  [645,350,944,503],[1020,350,995,494],[2180,350,1099,489],
  [2180,-1070,1087,421],[3730,-1070,1192,458],[3730,-2260,1192,407],
  [4300,-2260,1231,391],[4920,-2260,1263,379],[5100,-2500,1271,374],
  [1020,-1710,994,364],[2180,-1710,1077,371],[2180,-3130,1069,304],
  [3780,-3130,1140,312],[4300,-3130,1218,334],
  // Ferry End
  [650,985,944,650],[1520,985,1022,645],[3250,985,1173,691],
  [3250,2430,1167,751],[4640,2430,1303,742],[5240,2430,1399,741],
  [4640,985,1301,699],[1520,2430,1054,732],[5400,2200,1417,740],
  // The Salt Pans
  [0,1770,818,767],[0,3240,818,812],[0,4430,785,900],[0,5240,778,950],
  [-660,5240,746,957],[-660,6430,756,1019],[-210,6430,890,1020],
  [1350,3240,935,834],[1350,4430,989,885],[1350,6430,984,1012],
  [230,6430,913,1020],[0,6200,903,1020],
  // Rainmarket
  [-505,985,681,650],[-1700,985,583,652],[-3030,985,498,665],
  [-3030,1760,504,723],[-3030,2590,502,805],[-3820,2590,418,829],
  [-4860,2590,367,857],[-1700,1760,572,731],[-1700,2590,609,810],
  [-5100,2350,355,863],
  // The outer promenade and its cuts
  [-6290,-890,288,475],[-6290,-3220,389,370],[-4810,-3220,444,352],
  [-4470,-3220,462,350],[-4470,-4570,502,303],[-3010,-4570,581,272],
  [-3010,-3330,572,336],[-150,-4570,794,240],[1550,-4570,974,227],
  [1550,-5280,985,180],[3780,-5280,1145,168],[3780,-4070,1140,241],
  [5630,-4070,1395,274],[5630,-2260,1366,396],[5310,-2260,1281,374],
  [2180,-4570,1058,233],[6370,-2260,1410,398],[6370,30,1440,522],
  [6370,2430,1495,754],[5630,2430,1433,740],
  [5470,-1070,1343,476],[5470,30,1339,524],[5470,985,1323,695],
  [5620,2430,1433,740],[5620,4100,1342,807],[4310,4100,1209,862],
  [4310,5350,1147,940],[2820,5350,1069,951],[2820,6430,1026,1005],
  [3250,4100,1132,834],[3250,4430,1111,873],
  [-3330,6430,604,953],[-3330,5430,588,894],[-4510,5430,503,911],
  [-4510,4120,455,890],[-5750,4120,326,917],[-5750,2590,304,848],
  [-5270,2590,345,863],[-1700,5430,673,929],[-3030,4120,498,862],
  [-6290,1740,288,728],[-6290,2590,288,838],[-3820,1350,418,693],
  [-4800,1350,367,708],[-4800,1740,363,737],
  // Wick Lane, the arcade, the market, both crossings and the apron
  [0,1650,818,759],[0,1495,818,721],[-435,1495,681,721],[532,1495,944,721],
  [-435,985,681,650],[532,985,944,650],[0,985,818,650],
  [-235,985,751,650],[440,985,944,650],[-235,350,751,503],[440,350,944,503],
  [0,350,818,503],[0,130,818,496],[-455,350,681,503]
]

// Split physical streets at every junction shared with another route.
// Stored polylines also let atlas tests check the printed paths directly.
export const atlasLines=[]
function trace(name,x,y,u,v) {
  const axis=x===u?1:0
  const sign=Math.sign(u-x+v-y)
  const line=survey.filter(([px,py])=>px>=Math.min(x,u) && px<=Math.max(x,u) &&
                                     py>=Math.min(y,v) && py<=Math.max(y,v))
                   .sort((a,b)=>sign*(a[axis]-b[axis]))
  for(let i=1;i<line.length;i++) atlasLines.push({name,a:line[i-1],b:line[i]})
}
for(const {name,points} of streets) {
  for(let i=1;i<points.length;i++) trace(name,...points[i-1],...points[i])
}
for(const segment of [
  [0,130,0,350],[-515,350,645,350],[-455,100,-455,350],
  [-235,350,-235,985],[440,350,440,985],[-505,985,650,985],
  [-435,985,-435,1495],[532,985,532,1495],[-435,1495,532,1495],[0,985,0,1770]
]) trace('Low Moon',...segment)

// Snap to the closest centre line. All incident segments share the same
// printed junction even where the artist bent a straight road around a sign.
export function atlasPoint(x,y) {
  let best=Infinity, mx=818, my=503
  function consider(a,b) {
    const dx=b[0]-a[0], dy=b[1]-a[1]
    const t=Math.max(0, Math.min(1, ((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy || 1)))
    const distance=(x-a[0]-dx*t)**2+(y-a[1]-dy*t)**2
    if(distance<best) {
      best=distance
      mx=a[2]+(b[2]-a[2])*t
      my=a[3]+(b[3]-a[3])*t
    }
  }
  for(const {a,b} of atlasLines) consider(a,b)
  for(const mark of survey) consider(mark,mark)
  return {x:mx,y:my}
}
