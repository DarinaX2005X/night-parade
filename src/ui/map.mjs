// The city plan. A district that sleeps is printed in one blue ink. Every home
// that wakes lets more of the coral, gold and green plates through.
import {h,fill,put,clamp,number} from './dom.mjs'
import {icon} from './icons.mjs'
import {atlasPoint,districts} from '../districts.mjs'
import {frame} from './sheet.mjs'
import {skyline} from './hud.mjs'

// Where each district's picture stands on the 1680 × 1200 sheet, and how far its colour reaches.
const reach={moon:[818,560,250],glass:[802,170,230],rail:[1262,315,230],ferry:[1430,690,230],salt:[890,950,250],rain:[350,820,235],rope:[285,430,225]}
const about={
  moon:'The harbour lanes where Mara works, and the shell stage across the water.',
  glass:'Greenhouses, boiler rooms and gardeners who go to bed early.',
  rail:'A switchyard full of trains that have nowhere to be until five.',
  ferry:'The far pier. Ferrymen, gulls and the lighthouse.',
  salt:'Salt pans by the sea, with a pipe organ the tide plays.',
  rain:'A covered market that is only busy when it rains.',
  rope:'Rope makers, a winding house and the tallest pole in the city.'
}
const flags=n=>h('span.flags',{role:'img','aria-label':`${n} of 3 flags`},[1,2,3].map(i=>h('i',{class:i<=n?'up':''},icon('flag'))))

export function map(ctx,{to=null,pick:wanted=null}={}) {
  const p=()=>ctx.state?.profile??{}
  let chosen=wanted??ctx.state?.district?.id??'moon'
  const plates=h('div.plates',{'aria-hidden':'true'},h('img.blueplate',{src:'art/ui-city.svg',alt:'',draggable:'false'}),h('img.colourplate',{src:'art/ui-city.svg',alt:'',draggable:'false'}))
  const here=h('span.here',{'aria-hidden':'true'},icon('drum')), goal=h('span.goal',{hidden:true,'aria-hidden':'true'},icon('star'))
  const places=districts.map(d=>h('button.town-name',{data:{id:d.id},style:{'--x':reach[d.id][0]/16.8+'%','--y':(reach[d.id][1]+({moon:34,glass:62,rail:66,ferry:92,salt:92,rain:72,rope:70}[d.id]))/12+'%'},onclick:()=>choose(d.id)},h('b',d.name),h('span')))
  const paper=h('div.city.cut.b',plates,places,goal,here)
  const card=h('div.towncard.cut.b.on-paper',{'aria-live':'polite'})
  const view=frame(ctx,{name:'map',label:'City map'},h('h1.sr','Bellwater'),h('div.cityscroll',paper),card)
  const spot=(el,a)=>{ el.style.setProperty('--x',a.x/16.8+'%'); el.style.setProperty('--y',a.y/12+'%') }

  function ink() {
    const awake=p().awake??{}
    // One soft-edged window in the colour plate for every district.
    const mask=districts.map(d=>{
      const [x,y,r]=reach[d.id], a=clamp(awake[d.id]??0), k=a?.35+a*.65:0, size=(r*(.5+.5*Math.sqrt(a)))
      return `radial-gradient(circle ${(size/1680*100).toFixed(2)}cqw at ${(x/16.8).toFixed(2)}% ${(y/12).toFixed(2)}%,rgba(0,0,0,${k.toFixed(2)}) 62%,transparent)`
    })
    const img=plates.lastChild
    img.style.maskImage=mask.join(','); img.style.webkitMaskImage=mask.join(',')
    districts.forEach((d,i)=>{ places[i].lastChild.textContent=Math.floor((awake[d.id]??0)*100)+'% awake'; places[i].setAttribute('aria-label',`${d.name}, ${Math.floor((awake[d.id]??0)*100)} per cent awake`); places[i].classList.toggle('dark',!(awake[d.id]>0)) })
  }
  function choose(id) {
    chosen=id
    const d=districts.find(x=>x.id===id), awake=p().awake?.[id]??0, stars=p().stars?.[id]??0, played=p().played?.[id]??0
    for(const b of places) b.setAttribute('aria-pressed',String(b.dataset.id===id))
    const roofs=skyline(districts.indexOf(d)+2,{w:300,height:74,count:11}); roofs.set(awake)
    const busy=!!ctx.state?.set||ctx.state?.board?.venue===id
    const next=[.4,.75,1][stars]
    fill(card,h('div.roofs',roofs.el),h('div.cardtext',h('div.cardhead',h('h2.plate',d.name),h('b.share',Math.floor(awake*100)+'%',h('span','awake'))),
      h('p',about[id]),
      next&&h('p.next',icon('flag'),`The ${['first','second','third'][stars]} flag goes up at ${next*100}%`),
      !next&&h('p.next',icon('flag'),'All three flags are flying'),
      h('div.stageline',h('div',h('b',d.venue),h('span',played?played===1?'Played once':`Played ${number(played)} times`:'Not played yet')),
        h('button.ticket',{disabled:busy,onclick:()=>ctx.open('booking',{venue:id})},busy?'Booked':'Book it'))))
  }
  ink(); choose(chosen)
  let centred=false
  function centre() {
    const box=view.el.querySelector('.cityscroll'), a=atlasPoint(ctx.state?.lead?.x??0,ctx.state?.lead?.y??0)
    box.scrollLeft=a.x/1680*paper.offsetWidth-box.clientWidth/2; box.scrollTop=a.y/1200*paper.offsetHeight-box.clientHeight/2
  }
  return {...view,focus:places[districts.findIndex(d=>d.id===chosen)],update(s) {
    if(s.lead) spot(here,atlasPoint(s.lead.x,s.lead.y))
    const t=to??s.objective?.target
    put(goal,'hidden',!t); if(t) spot(goal,atlasPoint(t.x,t.y))
    if(!centred&&paper.offsetWidth) { centred=true; centre() }
  }}
}
