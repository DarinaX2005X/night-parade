// Copper Bridge carries weight for real. Four coupled planks bend under the
// feet that are on them, and the second one to go takes the rest with it.
const X = -235, NORTH = 548, BAY = 63, SOUTH = NORTH + BAY * 4
const HOLDS = 10, FALL = 3.2, REPAIR = 28
const weight = {fan: .8, drum: 1.2, bass: 1.5, brass: 1.1, keys: 1.3}
const clamp = x => Math.min(1, Math.max(0, x))

export const onCopper = a => Math.abs(a.x - X) <= 36 && a.y > 520 && a.y < 830
export const copper = {x: X, north: 505, south: 862, top: NORTH, bottom: SOUTH}

export function createBridge() {
  const bays = Array.from({length: 4}, (_, i) => ({i, force: 0, bend: 0, velocity: 0, drop: 0}))
  const self = {state: 'safe', load: 0, strain: 0, age: 0, bays, x: X, north: NORTH, south: SOUTH}
  let root = 0

  self.step = (dt, people, marching) => {
    if (self.state === 'breaking') {
      self.age += dt
      for (const b of bays) b.drop = clamp((self.age - .35 - Math.abs(b.i - root) * .17) / .6)
      if (self.age >= FALL) { self.state = 'down'; self.age = 0; return 'down' }
      return null
    }
    if (self.state === 'down') {
      self.age += dt
      // The ferrymen push the planks back one at a time.
      for (const b of bays) b.drop = 1 - clamp((self.age - b.i * REPAIR / 5) / (REPAIR / 5))
      if (self.age >= REPAIR) { self.state = 'safe'; self.age = self.load = self.strain = 0; return 'safe' }
      return null
    }
    let total = 0
    for (const b of bays) b.force = 0
    for (const a of people) {
      if (!onCopper(a)) continue
      const s = (a.y - 520) / 310
      const w = (weight[a.kind] ?? .8) * (.41 + .59 * Math.sin(s * Math.PI)) * (marching ? .42 : 1)
      total += w
      const p = (a.y - NORTH) / BAY - .5, f = clamp(p - Math.floor(p))
      for (let j = 0; j < 2; j++) bays[Math.min(3, Math.max(0, Math.floor(p) + j))].force += w * (j ? f : 1 - f)
    }
    for (let left = dt; left > 1e-8; left -= 1 / 60) {
      const h = Math.min(left, 1 / 60)
      for (const b of bays) {
        const l = bays[b.i - 1]?.bend ?? 0, r = bays[b.i + 1]?.bend ?? 0
        b.velocity += (Math.min(7, b.force) * 850 - 180 * b.bend - 145 * (2 * b.bend - l - r) - 31 * b.velocity) * h
      }
      for (const b of bays) b.bend += b.velocity * h
    }
    const ratio = total / HOLDS, before = self.state
    self.load = clamp(self.load + (ratio - self.load) * (1 - Math.exp(-dt * 9)))
    // Too much weight has to stay a moment. Stepping back truly relieves it.
    self.strain = clamp(self.strain + dt * (ratio >= 1 ? .62 + Math.min(.5, ratio - 1) : -1.6))
    self.state = self.load > .5 ? 'strain' : 'safe'
    if (self.strain >= 1) {
      root = bays.reduce((a, b) => b.bend > a.bend ? b : a).i
      self.state = 'breaking'
      self.age = 0
    }
    return self.state === before ? null : self.state
  }
  return self
}
