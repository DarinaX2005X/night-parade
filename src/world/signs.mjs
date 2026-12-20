// The sign painter. Nine boards for each district, lettered once into a sheet.
import * as T from '../three.mjs'
import {districts as keys,butter} from './palette.mjs'
const boards={
  moon:['HALF MOON BAKERY','WICK & DAUGHTER','THE LATE POST','COPPER KETTLE','BUTTON HOUSE','NIGHT OWL CAFE','PELL CANDLES','SHOES RESOLED','ROOMS BY THE WEEK'],
  glass:['FERN & FROND','HOTHOUSE TEA','LEMON ROOM','SEED MERCHANT','ORCHID REPAIRS','MOSS BROTHERS','THE POTTING SHED','BEE HOTEL','GLAZIER'],
  rail:['SIGNAL BOX CAFE','LOST LUGGAGE','BAY NINE','WHISTLES & BELLS','COAL AND COFFEE','NIGHT MAIL','CLOCKS SET','TICKETS','ENGINE SOAP'],
  ferry:['CHAIN PIER FISH','ROPE AND TAR','LAST FERRY INN','OILSKINS','THE DRY ANCHOR','BUOY PAINTER','OYSTERS','SAILMAKER','HARBOUR RADIO'],
  salt:['PINK SALT CO','BRINE BATHS','THE PUMP HOUSE','FLAMINGO ROOMS','SALT TAFFY','HAT CLEANER','DRY GOODS','TIDE TABLES','PICKLES'],
  rain:['UMBRELLAS MENDED','INDIGO YARD','SILK BY THE ARM','NOODLE COUNTER','TEN TAILORS','THE WET CAT','BUTTONS','DYE WORKS','TEA & THUNDER'],
  rope:['SPINDLE & SON','HEMP STORE','KNOTS TAUGHT','NET LOFT','THE LONG ROOM','TWINE','BAGPIPES','HAWSER HALL','STRING QUARTET']
}
const light=c=>{ const v=new T.Color(c).convertLinearToSRGB(); return v.r*.3+v.g*.55+v.b*.15>.52 }
// Bills for the walls, in the poster's own flat shapes.
const bills=[
  ['TONIGHT',(g,k)=>{ disc(g,128,232,92,k.lamp); g.fillStyle=k.roof[0]; disc(g,166,206,76,k.sky[0]); star(g,84,120,26,butter) }],
  ['LOST CAT',(g,k)=>{ g.fillStyle='#1b1430'; g.beginPath(); g.moveTo(70,330); g.lineTo(78,170); g.lineTo(66,110); g.lineTo(110,142); g.lineTo(150,142); g.lineTo(194,110); g.lineTo(182,170); g.lineTo(190,330); g.fill(); disc(g,106,188,13,butter); disc(g,154,188,13,butter) }],
  ['BRASS NIGHT',(g,k)=>{ g.fillStyle=k.lamp; g.beginPath(); g.moveTo(40,290); g.lineTo(150,200); g.lineTo(230,110); g.lineTo(236,300); g.lineTo(160,236); g.lineTo(54,310); g.fill(); disc(g,60,300,22,k.accent) }],
  ['DRUM HARDER',(g,k)=>{ g.fillStyle=butter; g.fillRect(48,180,160,130); g.fillStyle=k.roof[1]; for(let i=0;i<5;i++) { g.beginPath(); g.moveTo(48+i*32,180); g.lineTo(80+i*32,180); g.lineTo(64+i*32,310); g.fill() } oval(g,128,180,80,24,k.accent) }],
  ['LAST FERRY',(g,k)=>{ g.fillStyle=k.accent; g.beginPath(); g.moveTo(24,260); g.lineTo(232,260); g.lineTo(200,320); g.lineTo(56,320); g.fill(); g.fillStyle=butter; g.fillRect(76,200,104,56); g.fillRect(112,130,28,66) }],
  ['ONE HOUR',(g,k)=>{ disc(g,128,226,94,butter); disc(g,128,226,78,k.roof[0]); g.strokeStyle=k.lamp; g.lineWidth=13; g.beginPath(); g.moveTo(128,164); g.lineTo(128,226); g.lineTo(170,252); g.stroke() }],
  ['WALTZ',(g,k)=>{ for(let i=0;i<7;i++) { g.fillStyle=i%2?butter:k.accent; g.fillRect(38+i*26,130+Math.abs(i-3)*16,26,190-Math.abs(i-3)*32) } }],
  ['KEEP TIME',(g,k)=>{ g.fillStyle=k.lamp; g.beginPath(); g.moveTo(128,110); g.lineTo(206,330); g.lineTo(50,330); g.fill(); g.strokeStyle=k.sky[0]; g.lineWidth=10; g.beginPath(); g.moveTo(128,320); g.lineTo(176,140); g.stroke(); disc(g,164,186,17,k.accent) }]
]
function disc(g,x,y,r,c) { g.fillStyle=c; g.beginPath(); g.arc(x,y,r,0,7); g.fill() }
function oval(g,x,y,a,b,c) { g.fillStyle=c; g.beginPath(); g.ellipse(x,y,a,b,0,0,7); g.fill() }
function star(g,x,y,r,c) { g.fillStyle=c; g.beginPath(); for(let i=0;i<8;i++) { const a=i*Math.PI/4,k=i%2?r*.24:r; g.lineTo(x+Math.sin(a)*k*.7,y-Math.cos(a)*k) } g.fill() }

export function paintSigns() {
  const c=document.createElement('canvas'); c.width=2048; c.height=2048
  const g=c.getContext('2d'), w=512,h=64
  const t=new T.CanvasTexture(c); t.colorSpace=T.SRGBColorSpace; t.anisotropy=4
  const paint=face=>{
    g.textAlign='center'; g.textBaseline='middle'
    const word=(s,x,y,size,wide,most=1.25)=>{ g.font=`800 ${size}px ${face}`; const m=g.measureText(s).width; g.save(); g.translate(x,y); g.scale(Math.min(most,wide/m),1); g.fillText(s,0,0); g.restore() }
    Object.entries(boards).forEach(([id,names],d)=>names.forEach((s,i)=>{
      const n=d*9+i, x=n%4*w, y=Math.floor(n/4)*h, k=keys[id]
      const bg=['#15183c',k.accent,k.walls[i%6],butter,k.roof[0]][i%5], fg=light(bg)?'#170f2a':i%5===0?k.lamp:'#fff1cc'
      g.fillStyle=bg; g.fillRect(x,y,w,h); g.strokeStyle=fg; g.lineWidth=3; g.strokeRect(x+6,y+6,w-12,h-12)
      g.fillStyle=fg; word(s,x+w/2,y+h/2+3,48,w-56)
    }))
    const all=Object.values(keys)
    for(let i=0;i<16;i++) {
      const k=all[i%7], [title,art]=bills[i%8], bg=[k.accent,k.roof[0],k.walls[1],k.sky[1],butter,k.cloth[2],k.walls[3],k.roof[1]][(i*3+(i>>3))%8]
      g.save(); g.translate(i%8*256,1024+Math.floor(i/8)*512); g.beginPath(); g.rect(0,0,256,512); g.clip()
      g.fillStyle=bg; g.fillRect(0,0,256,512); g.fillStyle='#ffffff18'; g.beginPath(); g.moveTo(256,0); g.lineTo(0,512); g.lineTo(256,512); g.fill()
      art(g,k); const ink=light(bg)?'#170f2a':butter; g.fillStyle=ink; word(title,128,404,86,212,1.1); g.fillRect(22,458,212,8)
      word(['MOON SHELL','BAY NINE','SKYLIGHT','CHAIN PIER','CLOTH HALL'][i%5],128,486,30,180); g.strokeStyle=ink; g.lineWidth=7; g.strokeRect(10,10,236,492); g.restore()
    }
    t.needsUpdate=true
  }
  paint('"Arial Narrow",Arial,sans-serif')
  const f=new FontFace('Bellwater Signs',`url(${new URL('../../art/barlow-condensed-latin-800-normal.woff2',import.meta.url)})`)
  f.load().then(()=>{ document.fonts.add(f); paint('"Bellwater Signs"') }).catch(()=>{})
  return t
}
