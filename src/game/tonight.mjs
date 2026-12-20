// Every night after the first has a rule of its own. It is printed on the
// morning's paper, it changes how a hit travels, and it is gone by the next one.
import {hash, random} from './geo.mjs'

export const nights = {
  moon: {title: 'Moon Too Close', line: 'It’s right outside the top windows. Nobody up there can sleep. Any drum will do.'},
  fog: {title: 'Fog off the Pans', line: 'Sound goes short tonight, but every lamp you light passes it along.'},
  wind: {title: 'Wind from the Sea', line: 'Drum with the wind and it carries twice as far. Drum into it and you’ll eat it.', dx: -1, dy: 0},
  inspection: {title: 'Quarterly Inspection', line: 'Ledger has borrowed extra clerks. Chalk pays double to anyone who dares.'},
  fair: {title: 'Payday', line: 'Doors open two and three at a time, and people are throwing proper money.'},
  hush: {title: 'The Pell Baby Is Down', line: 'Be perfect and the groove flies. Be clumsy and the whole lane will shush you.'}
}
const ids = Object.keys(nights)

// Each run of six nights has all six, in its own order.
export function nightOf(n) {
  if (n <= 1) return {id: 'plain', title: 'One Borrowed Hour', line: 'First shift is at six. Everybody’s asleep. That’s the trouble.'}
  const k = n - 2, round = Math.floor(k / ids.length)
  const bag = round ? [...ids] : ['moon', 'fair', 'wind', 'fog', 'inspection', 'hush']
  if (round) {
    const rnd = random(hash('nights ' + round))
    for (let i = bag.length - 1; i; i--) { const j = rnd.int(i + 1); [bag[i], bag[j]] = [bag[j], bag[i]] }
  }
  const id = bag[k % ids.length]
  return {id, ...nights[id]}
}
