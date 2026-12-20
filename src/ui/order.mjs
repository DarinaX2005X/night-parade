// Paying for something. One slip of paper carries the order from the first scan
// to the pressed seal, and says plainly what is safe when something goes wrong.
import {h,fill,put,svg} from './dom.mjs'
import {icon} from './icons.mjs'
import {qrPath} from './qr.mjs'
import {itemById,tagArt} from './goods.mjs'
import {orderKey} from './keep.mjs'
import {frame} from './sheet.mjs'

export const coin=network=>network==='mainnet'?'ZEC':'TAZ'
export const amount=(n,network)=>`${Number(n)} ${coin(network)}`
const WAIT={waiting:6000,seen:12000}

// What went wrong, in words a person can act on.
export const excuses={
  offline:['No connection right now','Check your internet. Nothing was lost, and this page will try again.'],
  slow:['That took too long','Nothing was lost. Try once more.'],
  checkout_closed:['The shop is closed for a moment','We cannot see the Zcash network right now, so we are not taking payments. Nothing was charged.'],
  composer_away:['Inez is resting between sets','New serenades open again soon. Nothing was charged.'],
  limit:['You have several orders open already','Finish or leave one of them first. They are all under My orders.'],
  no_order:['This key does not know that order','It may belong to another key or another device.'],
  unavailable:['The shop did not answer','Nothing was charged. Try again in a minute.']
}
export const excuse=code=>excuses[code]??excuses.unavailable

async function copy(text,button,done='Copied') {
  const label=button.querySelector('span')??button, was=label.textContent
  try { await navigator.clipboard.writeText(text); label.textContent=done }
  catch { label.textContent='Select it and copy by hand' }
  setTimeout(()=>{ label.textContent=was },1900)
}
export {copy}

// Wax, in the four states an order can be in.
export function wax(state,n=0,need=10) {
  const ticks=Array.from({length:need},(_,i)=>{ const a=i/need*Math.PI*2-Math.PI/2, on=state==='paid'||i<n; return `<path fill="${on?'#16777b':'#cbb88b'}" d="M-3.4 -70 3.6 -71 3 -60 -2.6 -60Z" transform="translate(80 80) rotate(${(a*180/Math.PI+90).toFixed(1)})"/>` }).join('')
  const blob='M82 25Q98 23 103 34 120 32 122 50 136 58 130 76 138 93 122 103 119 121 101 122 89 137 73 129 55 136 46 120 28 117 31 98 18 85 29 70 25 51 42 45 47 28 64 31 72 22 82 25Z'
  const body={
    waiting:`<path fill="none" stroke="#a3946c" stroke-width="3" stroke-dasharray="7 6" d="${blob}"/><path fill="#a3946c" opacity=".35" d="M86 58A25 25 0 1 0 103 94 21 21 0 0 1 86 58Z"/>`,
    seen:`<g class="pour"><path fill="#7c1f3c" d="${blob}" transform="translate(3 5)"/><path fill="#f4523f" d="${blob}"/><path fill="#ff8a6a" d="M44 56Q52 38 72 36 58 46 52 62 46 66 44 56Z"/></g>`,
    paid:`<g class="pressed"><path fill="#7c1f3c" d="${blob}" transform="translate(3 5)"/><path fill="#f4523f" d="${blob}"/><circle cx="79" cy="78" r="36" fill="#b02a35"/><circle cx="80" cy="80" r="33" fill="#d8402f"/><path fill="#ffe9b1" d="M88 56A25 25 0 1 0 103 92 21 21 0 0 1 88 56Z"/><path fill="#ffe9b1" d="M93 62Q94 71 103 72 94 73 93 83 92 73 83 72 92 71 93 62Z"/></g>`,
    review:`<path fill="#7c1f3c" d="${blob}" transform="translate(3 5)"/><path fill="#c9503f" d="${blob}"/><path fill="#3a0f22" d="M74 24 84 24 76 52 92 70 80 92 90 130 78 130 70 94 80 72 64 54Z"/>`
  }[state]??''
  return svg((state==='seen'||state==='paid'?ticks:'')+body,'0 0 160 160','waxseal')
}

// The slip itself. `paid(order)` is called once, when the payment is final enough.
export function payslip(ctx,{ask,known=null,title,note=null,paid,failed}) {
  const body=h('div.slipbody'), stub=h('div.slipstub'), live=h('p.sr',{'aria-live':'polite'})
  const el=h('div.payslip.on-paper',body,stub,live)
  let order=known, gone=false, timer=0, told=false, drawn='', network='testnet'
  ctx.server.shop().then(s=>{ network=s.network },()=>{})

  async function begin() {
    fill(body,h('h1.plate',title),h('p.state','Writing the slip')); fill(stub,wax('waiting'))
    try { order=order?await ctx.server.status(order.order??order):await ctx.server.order(ask) }
    catch(e) { if(gone) return; if(failed?.(e)) return; return refuse(e.code) }
    if(!gone) settle()
  }
  function refuse(code) {
    const [head,text]=excuse(code)
    fill(body,h('h1.plate',head),h('p',text),h('div.row',h('button.ticket',{data:{first:''},onclick:begin},'Try again'),h('button.word',{onclick:()=>ctx.open('service')},'Service status')))
    fill(stub,wax('waiting')); live.textContent=head
  }
  function settle() {
    const key=[order.state,order.confirmations,order.live,order.extra,!!order.invoice].join()
    if(key!==drawn) { drawn=key; draw() }
    clearTimeout(timer)
    if(order.state==='paid') { if(!told) { told=true; setTimeout(()=>{ if(!gone) paid?.(order) },ctx.settings.still?100:1500) } return }
    if(order.state==='review') return
    timer=setTimeout(look,(WAIT[order.state]??8000)*(document.hidden?3:1))
  }
  async function look() {
    try { const next=await ctx.server.status(order.order); if(gone) return; order={...next,invoice:next.invoice??order.invoice}; put(el,'.unsure',next.live===false) }
    catch { if(gone) return; order={...order,live:false} }
    settle()
  }
  function draw() {
    const i=order.invoice, s=order.state, unsure=order.live===false
    const quiet=unsure&&h('p.quiet',icon('lantern'),h('span','We cannot see the Zcash network at the moment. If you have already paid, the payment is safe. This page keeps looking by itself.'))
    if(s==='waiting'&&i) {
      const q=qrPath(i.uri), shown=h('button.address',{title:'Copy the address',onclick:e=>copy(i.address,e.currentTarget)},h('span',i.address.slice(0,14)+' … '+i.address.slice(-10)),icon('copy'))
      fill(body,h('h1.plate',title),note&&h('p.slipnote',note),quiet,
        h('div.scan',h('div.qr',{role:'img','aria-label':'QR code with the payment request'},svg(`<path fill="#101629" d="${q.d}"/>`,`0 0 ${q.size} ${q.size}`)),
          h('div.how',h('p.price',amount(i.amount,network)),h('p','Scan with a Zcash wallet and send. The amount and the note are filled in for you.'),
            h('a.ticket.red.openwallet',{href:i.uri},icon('wallet'),'Open my wallet'),shown)),
        network!=='mainnet'&&h('p.fine','This shop runs on the Zcash test network. TAZ are test coins. They are free and have no value.'))
      fill(stub,wax('waiting'),h('b','Waiting for you'),h('p','Nobody else can see who paid, how much, or what for.'))
    } else if(s==='waiting') {
      fill(body,h('h1.plate',title),quiet??h('p','Writing the slip')); fill(stub,wax('waiting'))
    } else if(s==='seen') {
      fill(body,h('h1.plate','Your payment is here'),h('p.lead','The network is sealing it. You can close this page. The order is kept under My orders.'),quiet)
      fill(stub,wax('seen',order.confirmations,order.need),h('b',`${order.confirmations} of ${order.need}`),h('p','blocks have sealed it'))
    } else if(s==='paid') {
      fill(body,h('h1.plate','Paid and sealed'),order.receipt&&h('p.receipt','Receipt ',h('b.said',order.receipt)),order.extra&&twice())
      fill(stub,wax('paid',order.need,order.need),h('b','Sealed'))
    } else {
      fill(body,h('h1.plate','We need to look at this one'),h('p.lead',why(order.why)),h('p','Please do not pay again. Your order key proves this order is yours.'),
        h('div.row',h('button.ticket',{onclick:()=>ctx.open('orders')},'My orders and key'),h('button.word',{onclick:()=>ctx.open('service')},'Service status')))
      fill(stub,wax('review'),h('b','On hold'))
    }
    live.textContent={waiting:`${title}. Waiting for your payment.`,seen:`Payment seen. ${order.confirmations} of ${order.need} blocks.`,paid:'Paid and sealed.',review:'This order is on hold.'}[s]??''
  }
  const twice=()=>h('p.quiet',icon('seal'),h('span','This order was paid twice. The first payment covers it. Keep your order key, it proves that the second one is yours too.'))
  const why=w=>({amount:'A payment arrived with a different amount than the slip asks for.',claimed:'The payment that arrived is already sealed to another order.'}[w]??'A payment arrived that does not match the slip.')
  const wake=()=>{ if(!document.hidden&&order&&['waiting','seen'].includes(order.state)) { clearTimeout(timer); look() } }
  document.addEventListener('visibilitychange',wake)
  begin()
  return {el,close() { gone=true; clearTimeout(timer); document.removeEventListener('visibilitychange',wake) },get order() { return order }}
}

// A sealed edition.
export function order(ctx,{kind='edition',item,order:known}) {
  const thing=itemById.get(item), done=h('div.after',{hidden:true})
  const slip=payslip(ctx,{ask:{kind,item},known,title:thing?.name??'Sealed edition',
    paid(o) {
      ctx.game?.grant?.(o.item??item)
      fill(done,h('p','It hangs on the rail now.'),h('button.ticket',{onclick:()=>{ if(thing) ctx.game?.equip?.(thing.slot,thing.id); ctx.open('wardrobe',{item,instead:true}) }},'Wear it'))
      done.hidden=false; done.querySelector('button').focus({preventScroll:true})
    }})
  const view=frame(ctx,{name:'order',label:'Order'},h('div.orderpage',thing&&h('div.goods',tagArt(thing)),h('div.paycol',slip.el,done,foot(ctx))))
  return {...view,close:()=>slip.close()}
}
export const foot=ctx=>h('p.orderfoot',h('button.word',{onclick:()=>ctx.open('orders')},'My orders and key'),h('button.word',{onclick:()=>ctx.open('service')},'Service status'))

// Every order this key has, and the way to bring them to another device.
export function orders(ctx) {
  const list=h('ul.orderlist'), keybox=h('div.keybox.cut.b.on-paper')
  const view=frame(ctx,{name:'orders',label:'My orders'},h('h1.plate','My orders'),h('div.two',h('div.orderside',list),keybox))
  const word=o=>o.state==='paid'?o.kind==='serenade'?o.made?'Delivered':'Paid, song not written yet':'Yours':o.state==='seen'?`${o.confirmations} of ${o.need} blocks`:o.state==='review'?'On hold':'Not paid yet'
  async function load() {
    fill(list,h('li.quiet','Looking through the drawer'))
    try {
      const {orders:all}=await ctx.server.orders()
      for(const o of all) if(o.kind==='edition'&&o.state==='paid') ctx.game?.grant?.(o.item)
      if(!all.length) { fill(list,h('li.empty',h('h2','No orders with this key'),h('p','Sealed editions and serenades you pay for are kept here.'),h('button.strip',{onclick:()=>ctx.open('serenade')},icon('letter'),'Write a serenade'))); return }
      fill(list,[...all].reverse().map(o=>{
        const thing=itemById.get(o.item)
        return h('li',h('button.orderrow.cut.on-paper',{onclick:()=>o.kind==='serenade'?ctx.open('serenade',{order:o}):ctx.open('order',{kind:'edition',item:o.item,order:o})},
          thing?tagArt(thing):icon('letter','tagart'),h('span.what',h('b',thing?.name??'A serenade'),h('span',word(o))),h('span.sum',amount(o.price))))
      }))
    } catch(e) { const [head,text]=excuse(e.code); fill(list,h('li.empty',h('h2',head),h('p',text),h('button.strip',{onclick:load},'Try again'))) }
  }
  function keys() {
    const key=orderKey.get(), input=h('input.field.keyfield',{id:'orderkey',type:'text',autocomplete:'off',spellcheck:false,maxLength:80,placeholder:'Paste a key from another device'}), say=h('p.fielderror',{role:'status'})
    const shown=h('code.said',{hidden:true},key)
    fill(keybox,h('h2','Your order key'),h('p','There are no accounts here. This key is the only thing that opens your orders, so keep a copy somewhere safe and show it to nobody.'),
      h('div.row',h('button.strip',{onclick:e=>copy(key,e.currentTarget)},icon('copy'),h('span','Copy my key')),h('button.word',{onclick:e=>{ shown.hidden=!shown.hidden; e.currentTarget.textContent=shown.hidden?'Show it':'Hide it' }},'Show it')),shown,
      h('form',{onsubmit:e=>{ e.preventDefault(); if(orderKey.use(input.value)) { say.textContent='That key is in use now.'; say.className='fieldok'; load(); setTimeout(keys,1600) } else { say.className='fielderror'; say.textContent='That is not an order key. It has 64 letters and digits.'; input.focus() } }},
        h('label',{for:'orderkey'},'Bring orders from another device'),input,say,h('button.strip',{type:'submit'},'Use this key')),
      h('button.word',{onclick:()=>ctx.open('service')},'Service status'))
  }
  load(); keys()
  return {...view,focus:view.el.querySelector('h1')}
}

// For the curious and for judges: which part of the machine is down, and why.
export function service(ctx) {
  const rows=h('div.servicerows',{'aria-live':'polite'},h('p','Asking every part of the game'))
  const view=frame(ctx,{name:'service',label:'Service status'},h('div.servicepaper.cut.c.on-paper',h('h1','Service status'),rows))
  const when=t=>{ const ms=t?Date.now()-new Date(t).getTime():NaN; return !Number.isFinite(ms)?'not checked yet':ms<90000?'checked just now':ms<5400000?`checked ${Math.round(ms/60000)} minutes ago`:`checked ${new Date(t).toLocaleString('en',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',hour12:false})}` }
  const row=(sign,name,ok,text,detail,time)=>h('section.servicerow'+(ok?'':'.down'),icon(sign),h('div',h('h2',name),h('p.verdict',ok?'Working':'Not working right now'),h('p',text),detail&&h('p.detail',detail),time&&h('p.detail',when(time))))
  async function load() {
    try {
      const s=await ctx.server.health(), pay=s.payments??{}, ai=s.inference??{}
      const name=ai.service??'Overpay'
      fill(rows,
        row('drum','The game',s.game==='ok','Walking, drumming, stages, quests and everything you can earn. It runs in your browser and needs none of the services below.'),
        row('seal','Zcash payments',pay.state==='ok',pay.state==='ok'?'Our own node is reading the Zcash test network.':'Our own node is not in step with the Zcash test network, so the shop does not take payments.',pay.height?`Last block read: ${Number(pay.height).toLocaleString('en')}`:null,pay.checked),
        row('brass','AI composer',ai.state==='ok',ai.state==='ok'?`Songs are written by an AI model through ${name}.`:`Songs are written by an AI model through ${name}, an outside service, and it is not answering our requests. Our side is running and reconnects by itself. Paid songs are written as soon as it answers.`,
          [ai.state!=='ok'&&ai.reason&&`${name} answered: ${ai.reason}`,ai.lastDelivered&&`Last song or reply delivered: ${new Date(ai.lastDelivered).toLocaleString('en',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',hour12:false})}`].filter(Boolean).join('. ')||null,ai.checked))
    } catch { fill(rows,row('drum','The game',true,'It runs in your browser and does not need a server to play.'),row('letter','Our server',false,'It did not answer, so orders and serenades wait. Orders that were already paid are kept.')) }
    rows.append(h('button.strip',{onclick:load},'Check again'))
  }
  load()
  return view
}
