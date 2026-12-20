// The dressing room. The figure is the real one from the street and changes
// clothes as the tags on the rail are turned over.
import {h,fill,put} from './dom.mjs'
import {icon} from './icons.mjs'
import {items,itemById,placeOf,places,tagArt,howTo,colours} from './goods.mjs'
import {frame} from './sheet.mjs'
import {amount} from './order.mjs'

export function wardrobe(ctx,{item:wanted=null,place:first=null}={}) {
  const asked=itemById.get(wanted)
  let place=asked?placeOf(asked):first??'mara', shown=asked??null, shop=null
  const rail=h('div.rail',{role:'listbox','aria-label':'Things to wear'}), note=h('div.label.cut.b.on-paper',{'aria-live':'polite'})
  const tabs=h('div.tabs.places',{role:'tablist','aria-label':'Whose clothes'},places.map(([id,name])=>h('button.tab',{role:'tab',data:{id},onclick:()=>turn(id)},name,h('i.fresh',{hidden:true}))))
  const stand=h('div.stand',{'aria-hidden':'true'})
  const view=frame(ctx,{name:'wardrobe',label:'Wardrobe',head:tabs,clear:true},stand,note,rail)
  const p=()=>ctx.state?.profile??{items:[],equipped:{}}
  const owns=i=>p().items.includes(i.id), worn=i=>p().equipped?.[placeOf(i)]===i.id
  ctx.server.shop().then(s=>{ shop=s; if(shown) describe(shown) },()=>{ shop={ready:false,away:true}; if(shown) describe(shown) })

  // The world shows the figure. `dress` previews, and leaving puts back what is worn.
  function preview(i) {
    ctx.cast?.dress?.(i.slot,i.id)
    const kind=i.slot==='band'?i.kind:'drum'
    ctx.cast?.hero?.(kind,{item:i.id,pose:i.slot==='drum'?'play':'stand'})
    fill(stand,ctx.world?.ready===false||!ctx.world?.render?h('div.dummy',tagArt(i)):null)
  }
  function restore() { for(const [k,id] of Object.entries(p().equipped??{})) { const i=itemById.get(id); if(i) ctx.cast?.dress?.(i.slot,i.id) } ctx.cast?.hero?.(null) }

  function turn(id) {
    place=id
    const list=items.filter(i=>placeOf(i)===id)
    for(const t of tabs.children) { const on=t.dataset.id===id; t.setAttribute('aria-selected',String(on)); t.tabIndex=on?0:-1 }
    fill(rail,list.map((i,n)=>{
      const mine=owns(i)
      return h('button.tag.on-paper'+(mine?'':'.locked')+(i.how==='sealed'?'.sealed':''),{role:'option',data:{id:i.id},style:{'--n':n,'--tilt':((n*37%7)-3)*.45+'deg','--cloth':colours(i)[0]},'aria-label':i.name+(mine?'':', '+howTo(i,p())),onclick:()=>pick(i),onfocus:e=>{ if(e.currentTarget.matches(':focus-visible')) pick(i) }},
        h('span.card',tagArt(i),h('span.worn',{hidden:true},icon('check')),!mine&&i.how==='sealed'&&h('span.waxdot',icon('seal')),!mine&&i.how!=='sealed'&&h('span.waxdot',icon('lock')),h('b',i.name)))
    }))
    pick(shown&&placeOf(shown)===id?shown:list.find(worn)??list[0])
    rail.querySelector('[aria-selected=true]')?.scrollIntoView({block:'nearest',inline:'center'})
  }
  function pick(i) {
    shown=i; ctx.settings.see(i.id)
    for(const t of rail.children) { t.setAttribute('aria-selected',String(t.dataset.id===i.id)); t.querySelector('.worn').hidden=!worn(itemById.get(t.dataset.id)) }
    preview(i); describe(i)
  }
  function describe(i) {
    const mine=owns(i), on=worn(i), sealed=i.how==='sealed'
    const price=shop?.price?.editions, sold=sealed&&shop?.editions?.includes(i.id)&&price
    fill(note,h('h1.plate',i.name),h('p.blurb',i.blurb),
      mine?on?h('p.state',icon('check'),'Wearing it now'):h('button.ticket.wide',{data:{first:''},onclick:()=>{ ctx.game?.equip(i.slot,i.id); ctx.sound?.event?.({type:'equip'}); setTimeout(()=>pick(i),60) }},'Wear it')
      :sealed?[h('p.how','Only for looks. It plays exactly like the jacket you have.'),
        sold?h('button.ticket.wide.red',{onclick:()=>ctx.open('order',{kind:'edition',item:i.id})},icon('seal'),amount(price,shop.network))
        :h('p.state',icon('seal'),shop?shop.away?'The shop does not answer. Try again in a minute.':'The shop is closed right now':'Asking the shop')]
      :h('p.state',icon(i.how==='bond'?'heart':i.how==='rank'?'drum':'star'),howTo(i,p())))
  }
  function move(d) {
    const list=[...rail.children], at=list.findIndex(t=>t.getAttribute('aria-selected')==='true')
    const next=list[(at+d+list.length)%list.length]
    pick(itemById.get(next.dataset.id)); next.focus({preventScroll:true}); next.scrollIntoView({block:'nearest',inline:'center',behavior:ctx.settings.still?'auto':'smooth'})
  }
  tabs.addEventListener('keydown',e=>{ const d={ArrowRight:1,ArrowLeft:-1}[e.key]; if(!d) return; e.preventDefault(); e.stopPropagation(); const i=places.findIndex(x=>x[0]===place); turn(places[(i+d+places.length)%places.length][0]); tabs.querySelector('[aria-selected=true]').focus() })
  turn(place)
  // Dragging the empty room turns the figure.
  let grab=null
  const body=view.el.querySelector('.field-ink')
  body.addEventListener('pointerdown',e=>{ grab=e.clientX; body.setPointerCapture(e.pointerId) })
  body.addEventListener('pointermove',e=>{ if(grab===null) return; ctx.world?.orbit?.((e.clientX-grab)*.012); grab=e.clientX })
  body.addEventListener('pointerup',()=>{ grab=null }); body.addEventListener('pointercancel',()=>{ grab=null })
  let placed=false
  return {...view,shot:'wardrobe',update() { if(placed||!rail.clientWidth) return; placed=true; const t=rail.querySelector('[aria-selected=true]'); if(t) rail.scrollLeft=t.offsetLeft-rail.clientWidth/2+t.offsetWidth/2 },focus:rail.querySelector('[aria-selected=true]'),close:restore,
    key(e) { const d={ArrowRight:1,ArrowLeft:-1}[e.key]; if(d) { e.preventDefault(); move(d) } }}
}
