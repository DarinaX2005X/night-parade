// Writing a serenade. One desk from the first word to the link: the letter on
// the left stays put while the music stand on the right goes from an empty
// stave to a tune, a payment slip, Inez at work, and the finished song.
import {h,fill,put} from './dom.mjs'
import {icon,face} from './icons.mjs'
import {frame} from './sheet.mjs'
import {amount,copy,excuse,foot,payslip} from './order.mjs'
import {notation,performance} from './notation.mjs'

const DRAFT='parade.letter.v1', LINE=120, NAME=24
const moods=[['tender','Tender','lantern'],['bright','Bright','star'],['wild','Wild','horn']]
const leads=[['brass','Inez','Trumpet'],['keys','Sol','Accordion'],['bass','Kai','Double bass']]
// What the server may say about the words, put next to the field it means.
const refusals={
  name:['for','Write a first name or a nickname, up to 24 letters and no numbers.'],
  line:['line','Write at least a few words, up to 120 characters, without symbols or code.'],
  contact:['line','Leave out phone numbers, links, addresses and usernames. Anyone who gets the link can hear the song.'],
  unkind:['line','The band only plays kind things. Try saying it another way.'],
  unsafe:['line','The band cannot sing this one. Try saying it another way.'],
  choice:['mood','Pick a mood and somebody to lead.']
}
const load=()=>{ try { return JSON.parse(localStorage.getItem(DRAFT))??{} } catch { return {} } }
const store=d=>{ try { d?localStorage.setItem(DRAFT,JSON.stringify(d)):localStorage.removeItem(DRAFT) } catch {} }
const linkTo=id=>location.origin+location.pathname+'#song='+id

export function serenade(ctx,{order:known=null}={}) {
  const d={for:'',line:'',mood:'tender',lead:'brass',...load()}
  let shop=null, stage='write', slip=null, song=null, made=null, id=null, takes=0, order=known, playing=null, timer=0, gone=false, busy=false

  // ---- The letter
  const errors={}, err=key=>errors[key]=h('p.fielderror',{id:'why-'+key,role:'alert',hidden:true})
  const name=h('input.field',{id:'to',type:'text',maxLength:NAME,autocomplete:'off',value:d.for,placeholder:'Their name','aria-describedby':'why-for'})
  const line=h('textarea.field',{id:'words',rows:2,maxLength:LINE,placeholder:'You still owe me a dance from the night the ferry broke down','aria-describedby':'why-line'}); line.value=d.line
  const left=h('span.left')
  const radios=(label,key,list,draw)=>{
    const box=h('div.picks.'+key,{role:'radiogroup','aria-label':label})
    const paint=()=>{ for(const b of box.children) { const on=b.dataset.id===d[key]; b.setAttribute('aria-checked',String(on)); b.tabIndex=on?0:-1 } }
    const pick=(v,focus)=>{ if(stage!=='write') return; d[key]=v; paint(); changed(); if(focus) box.querySelector('[aria-checked=true]').focus() }
    for(const x of list) box.append(h('button.pick',{role:'radio',data:{id:x[0]},onclick:()=>pick(x[0])},draw(x)))
    box.addEventListener('keydown',e=>{ const s={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1}[e.key]; if(!s) return; e.preventDefault(); const i=list.findIndex(x=>x[0]===d[key]); pick(list[(i+s+list.length)%list.length][0],true) })
    paint()
    return box
  }
  const letter=h('form.letterpaper.cut.b.on-paper',{onsubmit:e=>{ e.preventDefault(); taste() }},
    h('label',{for:'to'},'Who is it for?'),name,err('for'),
    h('label',{for:'words'},'What do you want to tell them?'),line,h('div.under',err('line'),left),
    h('div.pickrow',h('span.picklabel','How should it feel?'),radios('Mood','mood',moods,([,label,sign])=>[icon(sign),h('span',label)])),err('mood'),
    h('div.pickrow',h('span.picklabel','Who leads?'),radios('Lead','lead',leads,([k,label,plays])=>[face(k),h('span',h('b',label),plays)])),
    h('button.ticket.wide.tastebutton',{type:'submit'},icon('horn'),'Hear your words on a tune'),h('p.small','Free, as often as you like. The band already knows this tune.'))
  // The window the song will arrive at, with the name on it as it is written.
  const to=h('b'), mini=h('div.mini',{'aria-hidden':'true'},h('div.casement',h('div.leaf.west'),h('div.leaf.east')),h('div.envelope.cut.b.on-paper',h('span.to','For'),to,h('span.stampseal',icon('seal'))))
  const stand=h('div.stand-sheet')
  const view=frame(ctx,{name:'serenade',label:'Send a serenade',back:()=>{ if(stage==='pay') { slip?.close(); slip=null; write() } else ctx.close() }},h('div.desktop',letter,stand))

  function changed() {
    d.for=name.value; d.line=line.value; store(d); to.textContent=name.value.trim()||'somebody'
    const n=LINE-line.value.length; left.textContent=n<40?`${n} left`:''
    for(const k of Object.keys(errors)) errors[k].hidden=true
    name.removeAttribute('aria-invalid'); line.removeAttribute('aria-invalid')
    if(song&&stage==='write') { stopPlaying(); song=null; write() }
  }
  name.addEventListener('input',changed); line.addEventListener('input',changed)
  line.addEventListener('keydown',e=>{ if(e.key==='Enter'&&!e.shiftKey) { e.preventDefault(); taste() } })
  function refuse(code) {
    const [key,text]=refusals[code]??refusals.line
    // Contact details can sit in either field.
    const field=code==='contact'&&/[@\d]|\.\w{2}/.test(name.value)?'for':key
    errors[field].textContent=text; errors[field].hidden=false
    const input={for:name,line}[field]; if(input) { input.setAttribute('aria-invalid','true'); input.focus() }
  }
  function stopPlaying() { playing?.stop(); playing=null }
  function play(sheet,button,label='Play it') {
    const face=on=>{ button.lastChild.textContent=on?'Stop':label; button.firstChild.replaceWith(icon(on?'pause':'play')) }
    if(playing) { stopPlaying(); sheet.at(-1); face(false); return }
    face(true)
    playing=performance(ctx,song,{beat:b=>sheet.at(b),end() { playing=null; sheet.at(-1); face(false) }})
  }

  // ---- Before paying
  const ask=()=>({for:name.value.trim(),line:line.value.trim(),mood:d.mood,lead:d.lead})
  async function taste() {
    if(busy||stage!=='write') return
    busy=true; stopPlaying()
    try {
      const r=await ctx.server.sketch(ask())
      if(gone) return
      song=r.song; made='hand'; write(true); reveal()
    } catch(e) {
      if(gone) return
      if(refusals[e.code]) refuse(e.code)
      else { const [head]=excuse(e.code); errors.line.textContent=head+'. Your words are still here. Try again in a moment.'; errors.line.hidden=false }
    } finally { busy=false }
  }
  function write(sound=false) {
    stage='write'; lock(false)
    const open=shop?.ready&&shop?.ai, price=shop&&amount(shop.price.serenade,shop.network)
    if(!song) {
      fill(stand,h('h1.plate','Send the parade to somebody’s window'),
        h('p.lead','Write one line to someone real. Inez turns it into a song, the band plays it in their street, and you get a private link to send.'),
        mini,shop?.sample&&h('div.offer.heard',h('p','“'+shop.sample.line+'”'),
          h('button.strip',{onclick:()=>{ stopPlaying(); ctx.open('window',{song:shop.sample.song,preview:'sample'}) }},icon('window'),'Hear what Inez made of that line')))
      return
    }
    const sheet=notation(song), button=h('button.strip.playbutton',{onclick:()=>play(sheet,button)},icon('play'),h('span','Play it'))
    fill(stand,h('div.sheetmusic.cut.c.on-paper',h('h2',song.title),sheet.el,button),
      open?h('div.offer',h('p','That is an old tune with your words on it. For '+d.for.trim()+', Inez writes a new one: her own melody and four lines made from what you said.'),
        h('div.row',h('button.ticket.red',{onclick:pay},icon('seal'),'Have it written for '+price)),
        h('p.small','One payment, up to three versions. The payment is shielded, so nobody can see that you sent it. Your line goes to an AI model without the name and without anything about you.'))
      :h('div.offer.resting',h('div.face-aside',face('brass')),h('div',h('h2',shop?.ai===false?'Inez is resting between sets':'The box office is closed for a moment'),
        h('p',shop?.ai===false?'She will be back soon, and this page will open up by itself when she is. Until then, try your words on any of the tunes the band knows.':'It opens again by itself. Until then, try your words on any of the tunes the band knows.'),
        h('button.word',{onclick:()=>ctx.open('service')},'Service status'))))
    if(sound) play(sheet,button)
  }
  // On a phone the desk is one column, so bring the new page to the top.
  function reveal() { if(innerWidth<=900) stand.scrollIntoView({block:'start',behavior:ctx.settings.still?'auto':'smooth'}) }
  const top=()=>{ view.el.querySelector('.sheetbody').scrollTop=0 }
  async function visit() {
    clearTimeout(timer)
    let next
    try { next=await ctx.server.shop() } catch { next={ready:false,ai:shop?.ai??true,network:'testnet',price:{serenade:'0.02'}} }
    if(gone) return
    const changedShop=!shop||shop.ready!==next.ready||shop.ai!==next.ai
    shop=next
    if(stage==='write'&&changedShop&&!playing) write()
    if(stage==='away'&&shop.ai) return compose()
    timer=setTimeout(visit,shop.ready&&shop.ai?60000:15000)
  }

  // ---- Paying
  function lock(on) { if(on) top(); letter.classList.toggle('sent',on); for(const x of letter.querySelectorAll('input,textarea,button')) x.disabled=on }
  function pay() {
    stopPlaying(); stage='pay'; lock(true)
    slip=payslip(ctx,{ask:{kind:'serenade'},known:order&&order.state!=='paid'?order:null,title:'A song for '+d.for.trim(),
      paid(o) { order=o; slip.close(); slip=null; o.made?deliver():compose() },
      failed(e) { if(e.code==='composer_away'||e.code==='checkout_closed') { shop={...shop,ai:e.code!=='composer_away',ready:e.code!=='checkout_closed'}; slip=null; write(); return true } }})
    fill(stand,slip.el,h('button.word',{onclick:()=>{ slip?.close(); slip=null; write() }},'Change the words first'))
  }

  // ---- Inez at work
  async function compose(again=false) {
    if(busy) return
    busy=true; stage='compose'; lock(true); stopPlaying()
    const step=h('p.lead',{'aria-live':'polite'},again?'Inez tears the page off and starts over':'The payment is sealed. Inez is reading your line.')
    fill(stand,h('div.atwork',h('div.portrait',face('brass')),h('div',h('h1.plate','Inez is writing'),step)),
      h('div.emptystave.writing',{'aria-hidden':'true'},[0,1,2,3].map(()=>h('i'))),
      h('p.small','This usually takes less than a minute. If you close the page, the order waits for you under My orders.'))
    const later=setTimeout(()=>{ step.textContent='She is trying the last line out loud' },14000)
    try {
      const r=await ctx.server.compose({order:order.order,...ask(),consent:true,...(again&&{again:true})})
      if(gone) return
      busy=false; arrived(r)
    } catch(e) {
      if(gone) return
      busy=false
      if(e.code==='in_progress') { setTimeout(()=>{ if(!gone) compose(false) },6000); return }
      if(refusals[e.code]) { rewrite(); refuse(e.code); return }
      if(e.code==='composer_away'||e.code==='offline'||e.code==='slow') { if(e.data?.song) { song=e.data.song; made='hand' } away(again); return }
      if(e.code==='withdrawn') { withdrawn(); return }
      if(e.code==='unpaid') { order={...order,...e.data}; pay(); return }
      stuck(e.code)
    } finally { clearTimeout(later) }
  }
  // Paid, and the words need changing. The order is untouched.
  function rewrite() {
    stage='paid'; lock(false)
    fill(stand,h('h1.plate','Change the line and she starts again'),h('p.lead','Your payment is safe and still covers this song.'),h('button.ticket',{onclick:()=>compose()},'Give it to Inez'))
  }
  function away(again) {
    stage='away'
    const sheet=song&&notation(song), button=sheet&&h('button.strip.playbutton',{onclick:()=>play(sheet,button)},icon('play'),h('span','Play it'))
    fill(stand,h('div.offer.resting',h('div.face-aside',face('brass')),h('div',h('h1','Your song is paid for and safe'),
        h('p.lead','Inez is resting between sets. She writes it as soon as she is back, and you will not pay again.'),
        h('p','You can close this page. To find the song later, open Night Parade in this browser and choose My orders. On another device you will need your order key.'),
        h('div.row',h('button.ticket',{onclick:()=>ctx.open('orders')},'My orders and key'),h('button.word',{onclick:()=>ctx.open('service')},'Service status')))),
      sheet&&h('div.sheetmusic.cut.c.on-paper',h('h2','Meanwhile, your words on an old tune'),sheet.el,button))
    visit()
  }
  function stuck(code) {
    const text={takes:'All three versions of this song have been written. The last one is the one you have.',attempts:'We tried several times and it did not come out right. The order is kept, and you can come back to it tomorrow.',consent:'Something went wrong on our side. Your payment is safe.'}[code]??excuse(code)[1]
    fill(stand,h('h1.plate','That did not work this time'),h('p.lead',text),h('div.row',h('button.ticket',{onclick:()=>made==='ai'?show():compose()},made==='ai'?'Back to the song':'Try again'),h('button.word',{onclick:()=>ctx.open('orders')},'My orders and key')))
  }

  // ---- The song
  function arrived(r) {
    song=r.song; made=r.made??'ai'; id=r.id; takes=r.takesLeft??0; stage='done'; store(null); lock(true)
    if(made==='hand') return away()
    // The notes are inked while the band plays it for the first time.
    const sheet=notation(song,{written:false}), box=h('div.sheetmusic.cut.c.on-paper',h('h1.songtitle',song.title),sheet.el)
    fill(stand,box,h('button.word',{onclick:()=>{ stopPlaying(); show() }},'Skip to the end'))
    let pass=0
    playing=performance(ctx,song,{beat(b,at) { if(at.pass>1&&!pass) { pass=1; playing?.stop(); playing=null; show(); return } sheet.write(b<0&&at.pass?16:b); sheet.at(b) },end() { playing=null; show() }})
  }
  function show() {
    stage='done'
    const url=linkTo(id), sheet=notation(song), button=h('button.strip.playbutton',{onclick:()=>play(sheet,button)},icon('play'),h('span','Play it'))
    const share=h('button.ticket.red',{data:{first:''},async onclick() {
      if(navigator.share&&matchMedia('(pointer:coarse)').matches) { try { await navigator.share({url}); return } catch(e) { if(e.name==='AbortError') return } }
      copy(url,share,'Link copied')
    }},icon('link'),h('span','Copy the private link'))
    const more=h('div.more')
    fill(stand,h('div.sheetmusic.cut.c.on-paper',h('h1.songtitle',song.title),sheet.el,button),
      h('div.send',h('p.lead','Send this link to '+song.for+'. It opens on their window, at night, with the band outside. The song never says who sent it.'),
        h('div.row',share,h('button.strip',{onclick:()=>{ stopPlaying(); ctx.open('window',{song,preview:true}) }},icon('window'),'See what '+song.for+' will see')),more))
    menu(more)
  }
  function menu(more) {
    fill(more,
      takes>0&&h('button.word',{onclick:()=>fill(more,h('p',h('b','Ask for another version?'),` The link you have now stops working, and this version is gone. You can do this ${takes===1?'once more':takes+' more times'}.`),h('div.row',h('button.strip',{onclick:()=>{ stopPlaying(); compose(true) }},'Yes, write another'),h('button.word',{onclick:()=>menu(more)},'Keep this one')))},'Ask for another version'),
      h('button.word',{onclick:()=>fill(more,h('p',h('b','Take the link back?'),' The song is deleted from our server. Anyone who opens the link will find a dark window.'),h('div.row',h('button.strip',{onclick:async e=>{ e.currentTarget.disabled=true; try { await ctx.server.withdraw(order.order); withdrawn() } catch { menu(more); ctx.alert('That did not go through. The link still works.'); more.prepend(h('p.fielderror','That did not go through, so the link still works. Try again in a moment.')) } }},'Yes, take it back'),h('button.word',{onclick:()=>menu(more)},'Leave it')))},'Take the link back'),
      h('button.word',{onclick:()=>ctx.open('orders')},'My orders and key'))
  }
  function withdrawn() {
    stopPlaying(); stage='done'; song=null
    fill(stand,h('h1.plate','The window is dark again'),h('p.lead','The song is gone from our server and its link no longer opens anything.'),
      takes>0?h('button.ticket',{onclick:()=>{ stage='paid'; lock(false); rewriteAgain() }},'Write a new one, already paid'):h('button.ticket',{onclick:()=>{ order=null; song=null; made=null; name.value=''; line.value=''; write(); changed() }},'Write to somebody else'))
  }
  function rewriteAgain() { fill(stand,h('h1.plate','Write it again'),h('p.lead','Your order still covers this.'),h('button.ticket',{onclick:()=>compose(true)},'Give it to Inez')) }
  async function deliver() {
    fill(stand,h('p.lead','Fetching your song'))
    try { arrived(await ctx.server.compose({order:order.order,...ask(),consent:true})) }
    catch(e) { e.code==='withdrawn'?(takes=order.takesLeft??0,withdrawn()):refusals[e.code]?rewrite():stuck(e.code) }
  }

  changed(); visit()
  if(known?.state==='paid') known.made?(lock(true),deliver()):(ask().line.length>2&&ask().for?compose():rewrite())
  else if(known) pay()
  else write()
  return {...view,focus:known?stand:name.value?line:name,
    close() { gone=true; clearTimeout(timer); stopPlaying(); slip?.close() }}
}
