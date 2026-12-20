// Builds the catalogue away from the frame loop and hands out AudioBuffers.
import {catalogue, build} from './bank.mjs'

// One copy per page. A restart or a second createSound() costs nothing.
let shared
export function loadBank({workers} = {}) {
  if (shared) return shared
  const bank = new Map(), families = new Map(), waits = new Map()
  let left = catalogue.length
  const waves = [0, 1, 2].map(n => {
    const items = catalogue.filter(c => c.wave === n)
    let done
    return {left: items.length, ready: new Promise(r => { done = r }), done: () => done()}
  })
  const waveOf = new Map(catalogue.map(c => [c.id, c.wave]))
  function store(id, rate, channels) {
    if (bank.has(id)) return
    const buffer = new AudioBuffer({length: channels[0].length, numberOfChannels: channels.length, sampleRate: rate})
    channels.forEach((c, i) => buffer.copyToChannel(c, i))
    bank.set(id, buffer)
    // "reeds-62" is a key of "reeds"; "shutter-2" is a take of "shutter". Both
    // are looked up by family, so a part can play before every note is built.
    const cut = id.lastIndexOf('-'), n = cut > 0 ? Number(id.slice(cut + 1)) : NaN
    if (Number.isFinite(n)) {
      const name = id.slice(0, cut), list = families.get(name) ?? []
      list.push(n); list.sort((a, b) => a - b); families.set(name, list)
    }
    left--
    const wave = waves[waveOf.get(id)]
    if (--wave.left === 0) wave.done()
  }
  const count = workers ?? Math.max(1, Math.min(3, (globalThis.navigator?.hardwareConcurrency ?? 4) >> 1))
  const todo = catalogue.map(c => c.id)
  // Interleave, so the first wave finishes first on every worker.
  const shares = Array.from({length: count}, (_, w) => todo.filter((_, i) => i % count === w))
  const byId = new Map(catalogue.map(c => [c.id, c]))
  async function here(ids) {
    for (const id of ids) {
      if (bank.has(id)) continue
      const item = byId.get(id)
      store(id, item.rate, build(item))
      await new Promise(r => setTimeout(r))
    }
  }
  for (const ids of shares) {
    let worker
    try {
      worker = new Worker(new URL('./workshop.mjs', import.meta.url), {type: 'module'})
      worker.onmessage = ({data}) => data.done ? worker.terminate() : store(data.id, data.rate, data.channels)
      worker.onerror = e => { e.preventDefault?.(); worker.terminate(); here(ids) }
      worker.postMessage(ids)
    } catch { here(ids) }
  }
  shared = {
    get: id => bank.get(id),
    family: name => families.get(name),
    get progress() { return 1 - left / catalogue.length },
    // Resolves when the drum, then the band, then everything is ready.
    drum: waves[0].ready,
    band: Promise.all([waves[0].ready, waves[1].ready]),
    all: Promise.all(waves.map(w => w.ready))
  }
  return shared
}
