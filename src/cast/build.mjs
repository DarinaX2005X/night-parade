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
// Shadows and puddles are drawn from a rough copy that shares the buffers: it
// comes last, and `light` says where it starts.
export function model(who, item, detail = 1, o = {}) {
  const c = new Clay(detail), body = makers[who](c, item, o)
  c.settle(1)
  const rough = new Clay(.14)
  makers[who](rough, item, o)
  const fine = c.pack(), plain = rough.pack(), mesh = {}, n = fine.position.length / 3
  for (const k in fine) {
    if (k === 'used') { mesh.used = fine.used.map((v, i) => v | plain.used[i]); continue }
    const wide = k === 'index' && n + plain.position.length / 3 > 65535 ? Uint32Array : fine[k].constructor
    const all = mesh[k] = new wide(fine[k].length + plain[k].length)
    all.set(fine[k])
    if (k === 'index') for (let i = 0; i < plain.index.length; i++) all[fine.index.length + i] = plain.index[i] + n
    else all.set(plain[k], fine[k].length)
  }
  return {mesh, body, light: {start: fine.index.length, count: plain.index.length}}
}
