// Paying the stage crew. The whole page is the public board itself, and it
// shows what Registrar Ledger will read before the player decides.
import {h,fill,number} from './dom.mjs'
import {icon,face} from './icons.mjs'
import {districts} from '../districts.mjs'
import {frame} from './sheet.mjs'
import {gains} from './news.mjs'

const venueOf=ctx=>{
  const lead=ctx.state?.lead??{x:0,y:130}, prompt=ctx.state?.prompt
  return districts.find(d=>d.id===prompt?.id)??districts.reduce((a,b)=>Math.hypot(b.x-lead.x,b.y-lead.y)<Math.hypot(a.x-lead.x,a.y-lead.y)?b:a)
}
function leave(ctx) {
  const t=ctx.state?.talk
  if(ctx.game?.close) ctx.game.close(); else if(t?.options.some(o=>o.id==='later')) ctx.game?.choose('later')
  ctx.toStreet()
}

// Works two ways: as the crew's question in the street, or from the city map
// with a venue already chosen.
export function booking(ctx,{venue=null}={}) {
  const talk=venue?null:ctx.state?.talk
  // The board's own page books the stage the journal wants next.
  const named=talk?.options?.find(o=>o.id==='chalk')?.label.split(' · ')[0]
  const d=venue?districts.find(x=>x.id===venue):districts.find(x=>x.venue===named)??venueOf(ctx)
  let way='chalk'
  const p=()=>ctx.state?.profile??{}
  const board=h('div.slate',{role:'img'}), street=h('div.watch'), word=h('p.meaning',{'aria-live':'polite'})
  const go=h('button.ticket.red',{data:{first:''},onclick:pay})
  const ways=h('div.ways',{role:'radiogroup','aria-label':'How to pay the crew'})
  const view=frame(ctx,{name:'booking',label:'Pay the stage crew',back:()=>venue?ctx.close():leave(ctx)},
    h('div.boardframe',board,street),h('div.counter',h('h1.plate','Paying for '+d.venue),ways,word,go))

  function clerks(at) {
    // Three lanterns: gathered under the stage, or somewhere else entirely.
    return [0,1,2].map(i=>h('span.clerk',{style:{'--i':i}},icon('beam'),face('clerk')))
  }
  function show(next) {
    way=next
    const sealed=way==='sealed', seals=p().seals??0, marks=p().marks??0
    fill(ways,
      h('button.way.cut.b.on-paper',{role:'radio','aria-checked':String(!sealed),tabIndex:sealed?-1:0,onclick:()=>show('chalk')},icon('chalk'),h('span',h('b','Chalk'),h('span','Free')) ),
      h('button.way.cut.c.on-paper',{role:'radio','aria-checked':String(sealed),tabIndex:sealed?0:-1,onclick:()=>show('sealed')},icon('seal'),h('span',h('b','Wax seal'),h('span',seals?`You have ${number(seals)}`:`Costs 10 marks, you have ${number(marks)}`))))
    board.className='slate '+way
    board.setAttribute('aria-label',sealed?'The board says: Paid in full. Stage not stated.':`The board says: ${d.venue}, tonight. Paid by one drummer.`)
    fill(board,h('p.chalkhead','Tonight on the stages'),
      sealed?[h('p.smear',d.venue),h('p.line','Paid in full. Stage not stated.'),h('div.press',icon('seal'))]
      :[h('p.line.name',d.venue),h('p.line','Paid by one drummer')])
    street.className='watch '+way
    fill(street,h('span.stagehouse',icon('flag'),h('b',d.venue)),clerks(),sealed&&h('b.elsewhere','some other stage'))
    word.textContent=sealed?'The Registrar learns that somebody paid. He has to guess where, so his clerks will most likely wait at the wrong stage.':'The Registrar reads the board like everyone else. His clerks will be standing at '+d.venue+' with their lanterns.'
    const buy=sealed&&!seals
    go.textContent=sealed?buy?marks>=10?'Buy a seal and pay':'Not enough marks':'Press the seal':'Chalk it up'
    go.setAttribute('aria-disabled',String(buy&&marks<10))
  }
  function pay() {
    if(go.getAttribute('aria-disabled')==='true') return
    const sealed=way==='sealed'
    if(sealed&&!(p().seals>0)&&!ctx.game?.buy?.('seal')) return
    board.classList.add('done')
    const after=()=>{
      let ok
      if(talk&&ctx.state?.talk) {
        // The crew's page only lists the seal once there is one to spend.
        ok=ctx.state.talk.options.some(o=>o.id===way)?ctx.game.choose(way):ctx.game.book(d.id,way)
        if(ok!==false&&talk.who==='crew') { ctx.open('lineup',{instead:true}); return }
      } else ok=ctx.game?.book(d.id,way)
      ctx.toStreet()
    }
    setTimeout(after,ctx.settings.still?60:sealed?620:380)
  }
  ways.addEventListener('keydown',e=>{ if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)) { e.preventDefault(); show(way==='chalk'?'sealed':'chalk'); ways.querySelector('[aria-checked=true]').focus() } })
  show('chalk')
  return {...view,focus:ways.querySelector('[aria-checked=true]')}
}

// Who plays the first bar.
export function lineup(ctx) {
  const talk=ctx.state?.talk, list=h('div.openers')
  const says={bass:'Brings the street into step',brass:'Wakes the top floors',keys:'Even the clerks will waltz',drum:'They clap back what you play'}
  const names={bass:'Kai',brass:'Inez',keys:'Sol',drum:'Mara'}
  const p=ctx.state?.profile??{}
  const view=frame(ctx,{name:'lineup',label:'Who opens',back:()=>leave(ctx)},
    h('div.linehead',h('h1.plate','Who opens?'),talk?.line&&h('p',talk.line)),list)
  function draw() {
    const options=ctx.state?.talk?.options??[]
    fill(list,['bass','brass','keys','drum'].filter(k=>options.some(o=>o.id===k)).map(k=>h('button.opener.cut.on-paper.'+{bass:'mint',brass:'gold',keys:'lilac',drum:'coral'}[k],{onclick:()=>{ ctx.game.choose(k); ctx.toStreet() }},
      h('span.portrait',face(k)),h('b',names[k]),h('span',says[k]),k==='brass'&&p.promise&&h('em','You promised her'))),
      options.some(o=>o.id==='dressing')&&h('button.strip.fireworks',{onclick:()=>{ ctx.game.choose('dressing'); setTimeout(draw,80) }},icon('star'),options.find(o=>o.id==='dressing').label))
  }
  draw()
  return {...view,focus:list.querySelector('button')}
}

// After the last bar.
export function bow(ctx,{result:r}) {
  const pieces=[r.wrote?'The clerks wrote it all down':!r.sealed&&'On the board and still not caught',
    r.kept&&'You kept your promise to Inez',r.broken&&'You broke your promise to Inez'].filter(Boolean)
  const view=frame(ctx,{name:'bow',label:'After the set'},
    h('div.review.cut.b.on-paper',
      h('div.flowers',{role:'img','aria-label':`${r.grade} of 3`},[1,2,3].map(n=>h('span',{class:n<=r.grade?'thrown':''},icon('star')))),
      h('h1.plate',r.name),h('p.quote',r.line),
      h('p.heard',h('b',number(r.listeners)),r.listeners===1?'person stayed to the end':'people stayed to the end'),
      r.board&&h('div.ledger',h('p',r.board.learned),h('p',r.board.otherwise)),
      pieces.length>0&&h('ul.facts',pieces.map(x=>h('li',x))),
      h('div.earned',h('span',icon('moon'),h('b','+'+number(r.marks)),'marks'),r.first&&h('span',icon('seal'),h('b','+1'),'wax seal')),
      h('button.ticket.wide',{data:{first:''},onclick:()=>ctx.toStreet()},'Back to the street')))
  return view
}
