// Turns what happened in the game into what a person is told about it.
import {districts} from '../districts.mjs'
import {itemById} from '../game/catalog.mjs'
import {nameOf} from './speech.mjs'

const place=id=>districts.find(d=>d.id===id)?.name??''
const times=(n,one,many=one+'s')=>n+' '+(n===1?one:many)
export const gains=({marks=0,seal=0})=>[marks&&times(marks,'mark'),seal&&times(seal,'wax seal')].filter(Boolean).join(' and ')

export function tell(e,{ctx,hud,speech,state}) {
  const wear=item=>ctx.open('wardrobe',{item:item.id})
  switch(e.type) {
    case 'say': speech.aside(e.who,e.line,{name:e.name,x:e.x,y:e.y}); break
    case 'rank': hud.rankUp(e.rank,{name:e.name,gives:e.gives,item:itemById.get(e.item)},wear); break
    case 'achievement': {
      const item=itemById.get(e.item)
      hud.notice({kind:'star',stock:'mint',title:e.name,detail:item?item.name+' is yours':e.blurb,life:5200,action:item&&{label:'Try it on',run:()=>wear(item)}})
      break
    }
    case 'star': hud.notice({kind:'flag',stock:'coral',title:['A first flag','A second flag','Every window lit'][e.n-1]??'A flag',detail:'over '+place(e.district)}); break
    case 'bond': hud.notice({kind:'heart',title:`${nameOf[e.kind]} trusts you more`,detail:e.level>=3?'There is something new on the rail':'',action:e.level>=3?{label:'Look',run:()=>ctx.open('wardrobe',{place:e.kind})}:null}); break
    case 'sheet': hud.notice({kind:'check',title:'Crossed off the call sheet',detail:e.text}); break
    case 'reward': if((e.marks||e.seal)&&!['set','wake','window','star'].includes(e.why)&&!state.set) hud.notice({kind:e.seal?'seal':'moon',title:'+ '+gains(e),life:2600}); break
    case 'caught': hud.caught(); hud.notice({kind:'beam',stock:'coral',title:'Written up',detail:e.count?times(e.count,'person','people')+' went home':'Nobody was there to send home'}); break
    case 'district': if(e.first) hud.notice({kind:'map',title:e.name,detail:'You have not played here before'}); break
    case 'book': hud.notice(e.sealed?{kind:'seal',title:'Paid under wax',detail:'The board does not say which stage'}:{kind:'chalk',title:'On the board',detail:'The Registrar can read it'}); break
    case 'bridge': if(e.state==='strain') hud.notice({kind:'crack',stock:'coral',title:'The bridge is straining',detail:'March in step or thin out',life:3200}); break
    case 'set': if(e.phase==='bow') setTimeout(()=>{ if(!ctx.state?.talk) ctx.open('bow',{result:e}) },900); break
    case 'trouble': ctx.open('trouble',e); break
  }
}
