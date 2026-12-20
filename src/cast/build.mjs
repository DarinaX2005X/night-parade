// From a name to a finished mesh, as plain data. Runs in a worker while the
// street keeps moving, and in the page if workers are not allowed.
import {Clay} from './clay.mjs'
import {maraBody, mara} from './mara.mjs'
import {bandmates} from './band.mjs'
import {drum, sticks} from './gear.mjs'
import {person, lantern} from './folk.mjs'
import {registrar, cat} from './rogues.mjs'

const makers = {
  drum(c, item, o) { const s = maraBody(); mara(c, s, item); drum(c, s, o.shell); sticks(c, s); return s },
  bass: bandmates.bass, brass: bandmates.brass, keys: bandmates.keys,
  folk: person, lantern, registrar, cat
}
export function model(who, item, detail = 1, o = {}) {
  const c = new Clay(detail), body = makers[who](c, item, o)
  c.settle(1)
  return {mesh: c.pack(), body}
}
