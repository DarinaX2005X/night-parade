import {h} from './dom.mjs'
export function title(ctx) { return {el:h('section',h('button.ticket',{onclick:()=>ctx.toStreet()},'Start the parade'))} }
