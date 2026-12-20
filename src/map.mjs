export const roads = [
 [-540,60,680,520],[-268,480,-202,900],[320,480,560,900],
 [-540,830,680,1130],[-155,1080,155,1820],[-540,1030,-335,1580],
 [385,1030,680,1580],[-540,1410,680,1580]
]
export function inside(x,y) {
 for (const [l,t,r,b] of roads) if (x>=l && x<=r && y>=t && y<=b) return true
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
