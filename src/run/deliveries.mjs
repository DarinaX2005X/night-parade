// Sealed editions that were paid for hang on the rail the next time the player
// looks, even when the payment was confirmed after they closed the order.
import {itemById} from '../game/catalog.mjs'
import {orderKey} from '../ui/keep.mjs'

export function createDeliveries({server,game,arrived}) {
  let timer=0
  async function look() {
    clearTimeout(timer)
    if(!orderKey.kept) return
    let open=false
    try {
      const {orders}=await server.orders()
      for(const o of orders??[]) {
        if(o.kind!=='edition') continue
        if(o.state==='seen'||o.state==='waiting') open=true
        if(o.state!=='paid'||game.state.profile?.items.includes(o.item)) continue
        if(game.grant(o.item)) arrived(itemById.get(o.item))
      }
    } catch { open=true }
    if(open) timer=setTimeout(look,document.hidden?180_000:60_000)
  }
  return {look}
}
