// What we actually know about the AI service, and when to ask it again.
// Every answer here is the result of a real request or of our own settings. Nothing is assumed.
import {randomUUID} from 'node:crypto'

const FRESH = 600_000, FIRST = 45_000, SLOWEST = 600_000
// Who a reason points to. Anything that is not listed is a code the service itself returned.
const ours = ['no_key','spend_cap','key_refused','insufficient_credits','spend_limit_reached','order_refused']
const unclear = ['timeout','unreachable','not_checked']
export const cause = reason => !reason ? null : ours.includes(reason) ? 'ours' : unclear.includes(reason) ? 'unclear' : 'service'

export function createService({name,store,ledger,client,now = Date.now,random = Math.random}) {
  const key = 'service:'+name
  const read = async () => (await store.get(key))?.value ?? null
  // Twice as long after every failure, up to ten minutes, and never in step with other servers.
  const pause = fails => Math.round(Math.min(SLOWEST,FIRST*2**(fails-1))*(.75+random()/2))

  // delivered is true only for a song or a spoken line that really came back.
  const report = ({ok,reason = null,delivered = false}) => store.update(key,doc => {
    const fails = ok ? 0 : (doc?.fails ?? 0)+1
    return {ok,reason:ok ? null : reason,fails,checked:now(),next:now()+(ok ? FRESH : pause(fails)),
      lastDelivered:delivered ? now() : doc?.lastDelivered ?? null}
  })
  const closed = reason => ({ok:false,reason,checked:now()})

  // The current state. If the last answer is old enough, one caller asks the service a single
  // word and everyone else uses what is known. The question is paid from the same capped pot.
  async function state({ask = true} = {}) {
    if (!client.ready) return closed('no_key')
    if (!await ledger.room(name,client.ceiling)) return closed('spend_cap')
    let doc = await read()
    if (ask && client.check && !(doc && now() < doc.next)) {
      let mine = false
      await store.update(key,d => {
        mine = !(d && now() < d.next)
        return mine ? {ok:false,reason:'not_checked',fails:0,checked:null,lastDelivered:null,...d,next:now()+15_000} : undefined
      })
      const id = randomUUID()
      if (mine && await ledger.reserve(name,id,client.ceiling)) {
        const answer = await client.check(remote => ledger.note(id,remote),id)
        await ledger.settle(id,answer.cost)
        await report(answer)
      }
      doc = await read()
    }
    return doc ? {ok:doc.ok,reason:doc.reason,checked:doc.checked} : {ok:false,reason:'not_checked',checked:null}
  }
  // True while the last real request failed and it is too early to try again.
  const resting = async () => { const doc = await read(); return !!doc && !doc.ok && now() < doc.next }
  const lastDelivered = async () => (await read())?.lastDelivered ?? null
  // For a running server: keep asking while the service is away, and stay quiet while it works.
  const tick = async () => { const doc = await read(); if (client.ready && !doc?.ok) await state() }
  return {state,report,resting,lastDelivered,tick}
}
