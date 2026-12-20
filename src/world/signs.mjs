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
export function paintSigns() {
  const c=document.createElement('canvas'); c.width=2048; c.height=1024
  const g=c.getContext('2d'), w=512,h=64
  const t=new T.CanvasTexture(c); t.colorSpace=T.SRGBColorSpace; t.anisotropy=4
  const paint=face=>{
    Object.entries(boards).forEach(([id,names],d)=>names.forEach((s,i)=>{
      const n=d*9+i, x=n%4*w, y=Math.floor(n/4)*h, k=keys[id]
      const [bg,fg]=[[k.roof[0],butter],[k.accent,'#1b1430'],[k.walls[i%6],'#fff6e0'],[butter,k.roof[0]],['#1b1c44',k.lamp]][i%5]
      g.fillStyle=bg; g.fillRect(x,y,w,h); g.strokeStyle=fg; g.lineWidth=3; g.strokeRect(x+6,y+6,w-12,h-12)
      g.fillStyle=fg; g.textAlign='center'; g.textBaseline='middle'; g.font=`800 46px ${face}`
      const m=g.measureText(s).width; g.save(); g.translate(x+w/2,y+h/2+3); g.scale(Math.min(1.25,(w-60)/m),1); g.fillText(s,0,0); g.restore()
    }))
    t.needsUpdate=true
  }
  paint('"Arial Narrow",Arial,sans-serif')
  const f=new FontFace('Bellwater Signs',`url(${new URL('../../art/barlow-condensed-latin-800-normal.woff2',import.meta.url)})`)
  f.load().then(()=>{ document.fonts.add(f); paint('"Bellwater Signs"') }).catch(()=>{})
  return t
}
