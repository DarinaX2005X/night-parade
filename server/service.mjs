// What we actually know about the AI service, and when to ask it again.
// Only two things can change the shared answer: a question of our own with fixed words, and work
// that was really delivered. A player's failed request can make us ask, never decide.
import {randomUUID} from 'node:crypto'

const FRESH = 600_000, FIRST = 45_000, SLOWEST = 600_000
// The only reasons that concern everyone, and who they point to. A code that is not listed here
// belongs to the one request it came back with.
const causes = {
  no_key:'ours', key_refused:'ours', insufficient_credits:'ours', no_credits:'ours', spend_limit_reached:'ours', spend_cap:'ours',
  upstream_unavailable:'service', upstream_error:'service', listing_unavailable:'service', server_error:'service',
  timeout:'unclear', unreachable:'unclear', not_delivered:'unclear', not_checked:'unclear'
}
export const everyone = reason => typeof reason === 'string' && Object.hasOwn(causes,reason)
export const cause = reason => reason ? causes[reason] ?? 'unclear' : null

export function createService({name,store,ledger,client,now = Date.now,random = Math.random}) {
  const key = 'service:'+name
  const read = async () => (await store.get(key))?.value ?? null
  // Twice as long after every failure, up to ten minutes, and never in step with other servers.
  const pause = fails => {
    const spread = random()
    return Math.round(Math.min(SLOWEST*(.8+spread/5),FIRST*2**(fails-1)*(.75+spread/2)))
  }
  const record = (ok,reason,delivered = false) => store.update(key,doc => {
    const fails = ok ? 0 : (doc?.fails ?? 0)+1
    return {ok,reason:ok ? null : reason,fails,checked:now(),next:now()+(ok ? FRESH : pause(fails)),
      lastDelivered:delivered ? now() : doc?.lastDelivered ?? null}
  })
  // One word, always the same, paid from the same capped pot. Null when the pot has no room.
  async function question() {
    const id = randomUUID()
    if (!await ledger.reserve(name,id,client.ceiling)) return null
    const {ok,reason,cost} = await client.check(remote => ledger.note(id,remote),id)
    await ledger.settle(id,cost)
    return {ok,reason:ok ? null : everyone(reason) ? reason : 'not_delivered'}
  }
  const closed = reason => ({ok:false,reason,checked:now()})

  // The current state. If the last answer is old enough, one caller asks
  // and everyone else uses what is known until the answer is in.
  async function state() {
    if (!client.ready) return closed('no_key')
    if (!await ledger.room(name,client.ceiling)) return closed('spend_cap')
    const doc = await read()
    if (client.check && !(doc && now() < doc.next)) {
      let mine = false
      await store.update(key,d => {
        mine = !(d && now() < d.next)
        return mine ? {ok:false,reason:'not_checked',fails:0,checked:null,lastDelivered:null,...d,next:now()+20_000} : undefined
      })
      if (mine) {
        let answer = await question()
        // One slow or lost answer is not an outage. Ask again before closing anything.
        if (answer && !answer.ok && cause(answer.reason) === 'unclear') answer = await question()
        if (answer) await record(answer.ok,answer.reason)
      }
    }
    const last = await read()
    return last ? {ok:last.ok,reason:last.reason,checked:last.checked} : {ok:false,reason:'not_checked',checked:null}
  }
  // Somebody's request failed in a way that could concern everyone. Find out, at most every 20 seconds.
  async function doubt() {
    await store.update(key,d => d?.ok && now()-d.checked > 20_000 ? {...d,next:0} : undefined)
    return state()
  }
  const worked = delivered => record(true,null,delivered)
  const away = async () => { const doc = await read(); return !!doc && !doc.ok }
  const lastDelivered = async () => (await read())?.lastDelivered ?? null
  // For a running server: keep asking while the service is away, and stay quiet while it works.
  const tick = async () => { const doc = await read(); if (client.ready && !doc?.ok) await state() }
  return {state,doubt,worked,away,lastDelivered,tick}
}
