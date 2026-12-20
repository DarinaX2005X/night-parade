// Orders models and keeps the finished ones. The street asks for a look and
// carries on; the new clothes are put on when they arrive.
import {unpack} from './clay.mjs'
import {finish, J} from './rig.mjs'

export function createAtelier() {
  const shelf = new Map(), waiting = new Map(), spare = []
  let worker = null, serial = 0, plain = null
  try {
    worker = new Worker(new URL('./atelier.worker.mjs', import.meta.url), {type: 'module'})
    worker.onmessage = ({data}) => { const w = waiting.get(data.id); waiting.delete(data.id); if (data.error) { console.error('Cast model failed', data.error); w.no(data.error) } else w.yes(data.made) }
    worker.onerror = () => { worker = null; for (const w of waiting.values()) here(w); waiting.clear() }
  } catch { worker = null }
  const here = async w => { try { plain ??= await import('./build.mjs'); w.yes(plain.model(...w.ask)) } catch (e) { w.no(e) } }
  const key = (who, item, detail, o) => who + '|' + item + '|' + detail + '|' + (o?.shell || '')
  function ready(made, who, item) { made.mesh.used[J.extra] = 1; const geometry = unpack(made.mesh); geometry.userData = made.light; geometry.setDrawRange(0, made.light.start); return {geometry, used: made.mesh.used, body: finish(made.body), who, item, triangles: made.light.start / 3} }
  return {
    // The finished look if it is on the shelf, otherwise null and an order.
    get(who, item, detail = 1, o = {}) {
      const k = key(who, item, detail, o), had = shelf.get(k)
      if (had) return had.done
      const slot = {done: null, promise: null}
      shelf.set(k, slot)
      slot.promise = new Promise((yes, no) => {
        const w = {yes, no, ask: [who, item, detail, o]}, id = ++serial
        if (worker) { waiting.set(id, w); worker.postMessage({id, who, item, detail, o}) } else here(w)
      }).then(made => slot.done = ready(made, who, item)).catch(() => null)
      return null
    },
    async wait(who, item, detail = 1, o = {}) { this.get(who, item, detail, o); return shelf.get(key(who, item, detail, o)).promise },
    get pending() { return waiting.size },
    spare
  }
}
