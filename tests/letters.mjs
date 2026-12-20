import { strict as assert } from 'node:assert'
import { booking } from '../src/booking.mjs'
import { demoLetter } from '../src/dedication.mjs'

function walk(part,x,wait){
 const score=demoLetter(part)
 const g=booking(score.part==='brass'?'knocks':'tide')
 assert.equal(g.gig.letter,score.part)
 assert.equal(g.mix().letter,part)
 function to(u,v){
   for(let i=0;i<600;i++){
     const dx=u-g.lead.x,dy=v-g.lead.y,n=Math.hypot(dx,dy)
     if(g.lead.arrived||n<5)return
     g.advance(dx/n,dy/n)
   }
   throw Error('Destination missed')
 }
 to(0,975)
 to(x,975)
 if(wait){
   for(let i=0;i<90;i++)g.advance(0,0)
 }
 to(x,450)
 to(0,450)
 to(0,130)
 while(g.phase!=='finale')g.advance(0,0)
 assert.equal(g.events.filter(e=>e.kind==='answer').length,+g.answered)
 assert.equal(g.mix().letter===part,g.answered)
 return g
}
for(const [part,x] of [['keys',440],['brass',-235]]){
 const wrong=x===440?-235:440
 const gig=walk(part,x,true)
 assert(gig.answered && gig.success && gig.mix()[part])
 assert(!walk(part,x,false).success)
 assert(!walk(part,wrong,true).success)
 console.log(gig.gig.title,gig.arrived,'listeners, correct answer required and admitted')
}
assert.equal(booking('full').mix().letter,undefined)
assert.equal(booking('brass').mix().letter,undefined)
