// Words typed on the street go to our server, and an answer comes back with at
// most one action. The rules decide whether it happens. Without a service, or
// after a slow one, the written lines answer at once.
const REST=60_000

export function createTalk(server) {
  let closed=0
  return async function carry(e,game) {
    if(performance.now()<closed) return game.reply(e.id,null)
    let answer=null
    try {
      answer=await server.talk({id:crypto.randomUUID(),consent:true,kind:e.kind,text:e.text,allowed:e.allowed,context:e.context})
    } catch(x) {
      if([0,429,503].includes(x.status)) closed=performance.now()+REST
    }
    game.reply(e.id,answer)
  }
}
