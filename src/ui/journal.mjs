// The programme Mara keeps in her jacket: what to do tonight, the stamps she
// has been given, and the three people who said yes.
import {h,fill,put,number,clamp} from './dom.mjs'
import {icon,face} from './icons.mjs'
import {achievements,bondGives,ranks} from '../game/catalog.mjs'
import {itemById,stampIcon,tagArt} from './goods.mjs'
import {gains} from './news.mjs'
import {frame} from './sheet.mjs'

const people=[['bass','Kai','Double bass','mint'],['brass','Inez','Trumpet','gold'],['keys','Sol','Accordion','lilac']]
const pages=[['tonight','Tonight'],['stamps','Stamps'],['band','The band']]

export function journal(ctx,{page='tonight'}={}) {
  const body=h('div.journal-page')
  const tabs=h('div.tabs',{role:'tablist','aria-label':'Journal'},pages.map(([id,label])=>h('button.tab',{role:'tab',id:'tab-'+id,'aria-controls':'journal-page',data:{id},onclick:()=>turn(id)},label)))
  const view=frame(ctx,{name:'journal',label:'Journal',head:tabs},body)
  body.id='journal-page'; body.setAttribute('role','tabpanel')
  tabs.addEventListener('keydown',e=>{
    const d={ArrowRight:1,ArrowLeft:-1}[e.key]; if(!d) return
    e.preventDefault()
    const i=pages.findIndex(p=>p[0]===page); turn(pages[(i+d+pages.length)%pages.length][0]); tabs.children[pages.findIndex(p=>p[0]===page)].focus()
  })
  function turn(id) {
    page=id
    for(const t of tabs.children) { const on=t.dataset.id===id; t.setAttribute('aria-selected',String(on)); t.tabIndex=on?0:-1 }
    body.setAttribute('aria-labelledby','tab-'+id)
    body.className='journal-page '+id
    fill(body,{tonight,stamps,band}[id](ctx.state?.profile??{}))
    body.scrollTop=0
  }

  function tonight(p) {
    const s=ctx.state??{}, near=s.journal?.near??s.objective, far=s.journal?.far
    const open=(p.quests??[]).filter(q=>!q.done), tracked=open.find(q=>q.tracked)??open.find(q=>q.id===near?.quest)
    const next=p.next, share=next?clamp((p.xp-p.from)/(next.xp-p.from)):1
    const tasks=p.sheet?.tasks??[]
    return [
      h('div.rankhead',h('b.big',{'aria-hidden':'true'},String(p.rank??1)),
        h('div',h('h1.plate','',p.name??'Somebody with a Drum'),
          next&&h('p.nextrank',h('span',`${number(next.xp-p.xp)} more for `),h('b',next.name),h('span',`. ${next.gives}`)),
          next&&h('div.xp',{role:'progressbar','aria-label':'Progress to the next rank','aria-valuenow':Math.round(share*100),'aria-valuemin':0,'aria-valuemax':100},h('i',{style:{'--v':share*100+'%'}})))),
      h('div.setlist.cut.b.on-paper',
        near&&h('div.near',h('h2',near.title),near.detail&&h('p',near.detail),
          tracked?.steps?.length>1&&h('ol',tracked.steps.map((x,i)=>h('li',{class:x.done?'done':i===tracked.step?'now':''},x.text,x.done&&h('span.sr',', done')))),
          near.target&&h('button.word',{onclick:()=>ctx.open('map',{to:near.target})},icon('map'),'Show me on the map')),
        far&&h('div.far',h('h3',far.title),far.detail&&h('p',far.detail)),
        open.filter(q=>q!==tracked).length>0&&h('div.others',h('h3','Other stories you have started'),
          open.filter(q=>q!==tracked).map(q=>h('button.strip',{onclick:()=>{ ctx.game?.track?.(q.id); turn('tonight') }},h('span',q.title))))),
      h('div.callsheet.cut.c.on-paper',h('div.callhead',h('h2','Tonight’s call sheet'),h('p','Three small jobs for everyone in Bellwater. Tomorrow there are three new ones.')),
        h('ul',tasks.map(t=>h('li',{class:t.done?'torn':''},h('span.what',t.text),t.done?h('span.did',icon('check'),'Done'):h('span.count',h('b',number(t.have)),' of '+number(t.goal)))))),
      h('div.purse',h('span',icon('moon'),h('b',number(p.marks??0)),p.marks===1?'mark':'marks'),h('span',icon('seal'),h('b',number(p.seals??0)),p.seals===1?'wax seal':'wax seals'),
        h('button.strip',{'aria-disabled':(p.marks??0)<10?'true':null,onclick:e=>{ if(ctx.game?.buy?.('seal')) { setTimeout(()=>turn('tonight'),350) } else e.currentTarget.classList.add('no') }},'Buy a seal for 10 marks'))
    ]
  }

  function stamps(p) {
    const got=new Set(p.achievements??[]), detail=h('div.stampnote.cut.b.on-paper',{'aria-live':'polite'})
    const order=[...achievements].sort((a,b)=>got.has(b.id)-got.has(a.id))
    function show(a) {
      const have=p.progress?.[a.id]??0, item=itemById.get(a.item), on=got.has(a.id)
      for(const b of list.querySelectorAll('button')) b.setAttribute('aria-pressed',String(b.dataset.id===a.id))
      fill(detail,h('div.stamp.large'+(on?'.got':''),{style:{'--ink2':hue(a.id)}},icon(stampIcon(a.id))),
        h('div',h('h2',a.name),h('p',a.blurb),
          !on&&a.goal>1&&h('p.count',h('b',number(have)),' of '+number(a.goal)),
          (a.marks||a.seal)&&h('p.gives',on?'You got '+gains(a):'Gives '+gains(a))),
        item&&h('button.prize',{onclick:()=>ctx.open('wardrobe',{item:item.id})},tagArt(item),h('span',item.name)))
    }
    const list=h('div.album',order.map(a=>h('button.stamp'+(got.has(a.id)?'.got':''),{data:{id:a.id},style:{'--ink2':hue(a.id)},'aria-label':a.name+(got.has(a.id)?', collected':', not yet'),onclick:()=>show(a),onfocus:()=>show(a),onpointerenter:e=>{ if(e.pointerType==='mouse') show(a) }},icon(stampIcon(a.id)))))
    show(order.find(a=>!got.has(a.id)&&(p.progress?.[a.id]??0)>0)??order[0])
    return [h('div.albumhead',h('h1.plate','Stamps'),h('p',`${got.size} of ${achievements.length} collected`)),list,detail]
  }

  function band(p) {
    return [h('h1.plate.sr','The band'),h('div.trio',people.map(([k,name,plays,stock])=>{
      const b=p.bonds?.[k]??{level:0}, joined=b.level>0, share=b.next?clamp((b.xp-b.from)/(b.next-b.from)):1
      return h('article.player.cut.on-paper.'+stock+(joined?'':'.away'),
        h('div.portrait',face(k)),
        h('div.playername',h('h2',name),h('p',plays)),
        joined?[
          h('div.strings',{role:'img','aria-label':`Bond ${b.level} of 5`},[1,2,3,4,5].map(n=>h('i',{style:{'--v':(n<b.level?100:n===b.level?share*100:0)+'%'},class:n<=b.level?'on':''}))),
          b.gives&&h('p.gives',h('b','Next'),b.gives),
          h('button.strip',{onclick:()=>ctx.open('wardrobe',{place:k})},icon('jacket'),'Dress '+name)
        ]:h('p.gives',{bass:'Waits in Wick Lane. Drum four steady beats beside him.',brass:'Waits by Copper Bridge. She wants to be asked properly.',keys:'Waits by Lantern Quay. He has lost a button.'}[k])
      )
    })),p.promise&&h('p.promise.cut.coral',icon('brass'),'You promised Inez the first note at the next stage')]
  }
  turn(page)
  let sign=''
  return {...view,focus:tabs.querySelector('[aria-selected=true]'),
    update(s) {
      // Rebuild only when something a reader would notice has changed.
      const p=s.profile??{}, now=[p.rank,p.marks,p.seals,p.achievements?.length,s.journal?.near?.title,p.sheet?.tasks?.map(t=>t.have).join()].join('|')
      if(sign&&now!==sign&&page==='tonight') turn('tonight')
      sign=now
    }}
}
const inks=['#f4523f','#16777b','#5a3fa0','#c8651b','#b02a35','#24407e']
const hue=id=>inks[[...id].reduce((n,c)=>n+c.charCodeAt(0),0)%inks.length]
