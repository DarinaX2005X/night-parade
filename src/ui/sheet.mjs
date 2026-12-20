// The frame every sheet of paper shares: a field of one ink over the street,
// the way back in the same corner, and the scroll.
import {h} from './dom.mjs'
import {icon} from './icons.mjs'

export function frame(ctx,{name,label,head=null,back=null,clear=false},...body) {
  const close=h('button.round.leave',{'aria-label':'Back',title:'Back (Esc)',onclick:()=>back?back():ctx.close()},icon('back'))
  const el=h('section.sheet.'+name+(clear?'.clear':''),{'aria-label':label},h('div.field-ink',{'aria-hidden':'true'}),h('header.sheethead',close,head),h('div.sheetbody',body))
  return back?{el,back}:{el}
}
