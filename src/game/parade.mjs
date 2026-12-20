// Feet. Mara walks, leaves a trail, and everyone else has a place along it.
// Nobody can be lost: a person who loses sight of the parade takes the streets.
import {round} from '../input/corners.mjs'
import {clamp, dist, inside, settle, slide, visible, walkRoute} from './geo.mjs'

const WALK = 150, HURRY = 250
const LOOKS = 24
const RING = []
for (let row = 0; row < 7; row++) for (let j = 0, n = 7 + row * 3; j < n; j++) RING.push([row, (j + .5) / n - .5])
const BAND = {bass: [58, -50], brass: [58, 50], keys: [98, 0]}

export function createParade({x, y, rnd, bridgeBlocks}) {
  const bent = {x: 0, y: 0}
  const lead = {x, y, z: 0, dx: 0, dy: -1, speed: 0, stride: 0, hurry: false, mood: 'walk'}
  const crowd = [], band = []
  let u = 0, v = 0, serial = 1, still = 0, gather = false
  // The trail is a list of real footprints. s is the distance walked to each.
  let trail = [{x, y: y + 1, s: 0}, {x, y, s: 1}]
  let route = 0, columns = 5

  const tip = () => trail[trail.length - 1]
  const length = () => tip().s + dist(tip(), lead)

  function drive(dt, ix, iy, hurry) {
    const push = Math.hypot(ix, iy)
    const pace = (hurry ? HURRY : WALK) / Math.max(1, push)
    // A turn pressed a step early or late still finds its corner.
    round(lead.x, lead.y, ix, iy, u, v, bent)
    const gx = bent.x * pace, gy = bent.y * pace
    const grip = dt * (!push ? 1300 : gx * u + gy * v < 0 ? 2000 : 900)
    const f = Math.min(1, grip / (Math.hypot(gx - u, gy - v) || 1))
    u += (gx - u) * f
    v += (gy - v) * f
    const to = slide(lead.x, lead.y, u * dt, v * dt)
    if (bridgeBlocks(lead, to)) { to.x = lead.x; to.y = lead.y }
    const moved = Math.hypot(to.x - lead.x, to.y - lead.y)
    if (moved < .02 && push) { u *= .5; v *= .5 }
    place(lead, to, dt, 67)
    lead.hurry = !!hurry && lead.speed > WALK * 1.05
    if (!push && lead.speed < 4) lead.speed = 0
    still = lead.speed > 8 ? 0 : still + dt
    gather = still > 1.1
    if (dist(tip(), lead) > 12) mark()
    return moved
  }
  function mark() {
    trail.push({x: lead.x, y: lead.y, s: length()})
    if (trail.length > 420) trail = trail.slice(120)
  }
  function place(a, to, dt, step) {
    const dx = to.x - a.x, dy = to.y - a.y, d = Math.hypot(dx, dy)
    a.x = to.x
    a.y = to.y
    a.speed = d / dt
    a.stride += d / step
    if (a.speed > 6) {
      turn(a, dx, dy, dt * 14)
    }
  }
  function face(a, p, dt) {
    if (dist(a, p) > 1) turn(a, p.x - a.x, p.y - a.y, dt * 7)
  }
  // By angle, so that a full about-turn goes round instead of staying put.
  function turn(a, x, y, share) {
    const from = Math.atan2(a.dx, -a.dy)
    let gap = Math.atan2(x, -y) - from
    if (gap > Math.PI) gap -= Math.PI * 2
    else if (gap < -Math.PI) gap += Math.PI * 2
    const to = from + gap * Math.min(1, share)
    a.dx = Math.sin(to)
    a.dy = -Math.cos(to)
  }

  function along(s) {
    if (s >= tip().s) {
      const t = tip(), d = dist(t, lead) || 1, f = clamp((s - t.s) / d)
      return {x: t.x + (lead.x - t.x) * f, y: t.y + (lead.y - t.y) * f, nx: -lead.dy, ny: lead.dx}
    }
    let lo = 0, hi = trail.length - 1
    if (s <= trail[0].s) { lo = 0; hi = 1; s = trail[0].s }
    while (hi - lo > 1) { const m = lo + hi >> 1; if (trail[m].s <= s) lo = m; else hi = m }
    const a = trail[lo], b = trail[hi], d = b.s - a.s || 1, f = (s - a.s) / d
    return {x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, nx: -(b.y - a.y) / d, ny: (b.x - a.x) / d}
  }
  // Shoulder to shoulder where the street allows, single file where it does not.
  function slot(lag, side) {
    const p = along(length() - lag)
    for (let o = side; Math.abs(o) > 5; o *= .5) {
      const q = {x: p.x + p.nx * o, y: p.y + p.ny * o}
      if (inside(q.x, q.y)) return q
    }
    return p
  }
  // When Mara stops, the parade closes round her and leaves her front open.
  function ring(i, spread) {
    const [row, share] = RING[i]
    const back = Math.atan2(-lead.dy, -lead.dx)
    const a = back + share * spread + (row % 2 ? .12 : 0)
    const r = 104 + row * 37 + (i * 7 % 11)
    const p = {x: lead.x + Math.cos(a) * r, y: lead.y + Math.sin(a) * r}
    return inside(p.x, p.y) && visible(lead, p) ? p : null
  }

  function follow(a, goal, dt, cap) {
    const d = dist(a, goal)
    const want = Math.min(cap, d * 5)
    if (d < 2) { a.speed = 0; return }
    const k = want * dt / d
    let to = {x: a.x + (goal.x - a.x) * k, y: a.y + (goal.y - a.y) * k}
    if (!inside(to.x, to.y)) to = slide(a.x, a.y, to.x - a.x, to.y - a.y)
    const before = {x: a.x, y: a.y}
    place(a, to, dt, 51)
    a.stuck = d > 46 && dist(before, a) < cap * dt * .15 ? (a.stuck ?? 0) + dt : 0
  }

  function steer(a, goal, dt, cap) {
    // Out of sight of their place: walk the streets to it, like anyone would.
    if (a.way) {
      a.late += dt
      while (a.way.length > 1 && dist(a, a.way[0]) < 14) a.way.shift()
      if (visible(a, goal) && dist(a, goal) < 420) { a.way = null; a.late = 0 }
      else {
        a.plan -= dt
        if (a.plan <= 0 && route <= 0) {
          route = 2
          a.plan = 1.1 + (a.id % 7) * .1
          a.way = walkRoute(a, goal).slice(1)
        }
        if (a.way.length) return follow(a, a.way[0], dt, cap * 1.5)
        // Every street is joined up, so this only happens off the map.
        const p = settle(a.x, a.y)
        a.x = p.x; a.y = p.y
      }
    }
    follow(a, goal, dt, cap)
    if (a.stuck > .5 || dist(a, goal) > 420) reroute(a)
    // Far behind and out of view for a long time: rejoin at the tail.
    if ((a.late ?? 0) > 14 && dist(a, lead) > 900) {
      const p = along(length() - 700)
      a.x = p.x; a.y = p.y; a.way = null; a.late = 0
    }
  }

  function step(dt, {beat, tier, march, seats, copper}) {
    route--
    columns = copper ? 2 : 5
    const rush = lead.hurry ? 1.65 : 1
    for (const m of band) {
      if (!m.joined) continue
      const [lag, side] = BAND[m.kind]
      const goal = m.seat ?? (gather ? bandRing(m.kind) : slot(lag, side))
      steer(m, goal, dt, 178 * rush)
      if (m.speed < 10) face(m, seats ? {x: m.x, y: m.y + 200} : lead, dt)
      m.mood = seats ? 'play' : m.speed > 10 ? 'walk' : tier > 1 ? 'dance' : 'play'
    }
    let i = 0
    for (let n = 0; n < crowd.length; n++) {
      const a = crowd[n]
      a.age += dt
      if (a.mood === 'leave') {
        follow(a, a.exit, dt, 120)
        if (dist(a, a.exit) < 12 || a.age > 7) crowd.splice(n--, 1)
        continue
      }
      const k = i++
      const row = Math.floor(k / columns), col = k % columns
      const lag = 138 + row * (copper ? 30 : 37) + (copper ? 0 : a.sway * 13)
      const side = columns === 2 ? (col ? 17 : -17) : [0, -42, 42, -80, 80][col] + a.sway * 9
      let goal = seats?.[k] ?? null
      if (!goal && gather && k < 60) goal = ring(k, 4.1)
      goal ??= slot(lag, side)
      steer(a, goal, dt, (168 + a.id * 5 % 13) * rush)
      if (a.speed < 10) face(a, lead, dt)
      a.mood = a.age < 2.4 ? 'sleepy' : a.wet > beat ? 'wet' : march ? 'march' :
        a.speed > 10 ? 'walk' : tier > 1 || seats ? 'dance' : 'listen'
    }
  }
  function bandRing(kind) {
    const [, side] = BAND[kind]
    const back = kind === 'keys' ? 66 : 34
    const p = {x: lead.x - lead.dx * back - lead.dy * side * 1.25, y: lead.y - lead.dy * back + lead.dx * side * 1.25}
    return inside(p.x, p.y) && visible(lead, p) ? p : slot(...BAND[kind])
  }

  function add(at, {look, home = -1, kind = 'sleeper', name = null} = {}) {
    const a = {
      id: serial++, kind, name, x: at.x, y: at.y, z: 0, dx: at.dx ?? 0, dy: at.dy ?? 1, speed: 0, stride: rnd(),
      look: look ?? rnd.int(LOOKS), joined: true, mood: 'sleepy', age: 0, home, sway: rnd() * 2 - 1, wet: 0, way: null
    }
    crowd.push(a)
    return a
  }
  const following = () => {
    let n = 0
    for (const a of crowd) if (a.joined) n++
    return n
  }
  // From the back, so the people nearest Mara are the ones who stay longest.
  function dismiss(n, near) {
    const people = crowd.filter(a => a.joined && a.kind === 'sleeper')
    const going = people.slice(Math.max(0, people.length - n))
    for (const a of going) {
      a.joined = false
      a.mood = 'leave'
      a.age = 0
      a.exit = near(a)
    }
    return going.length
  }
  function meet(kind, x, y) {
    const m = {kind, x, y, z: 0, dx: 0, dy: 1, speed: 0, stride: 0, joined: false, mood: 'wait', home: {x, y}, way: null}
    band.push(m)
    return m
  }
  function jump(to) {
    lead.x = to.x; lead.y = to.y
    u = v = 0
    trail = [{x: to.x - lead.dx, y: to.y - lead.dy, s: 0}, {x: to.x, y: to.y, s: 1}]
  }
  // Send someone to their place by the streets instead of the straight line.
  function reroute(a) { a.way = [{x: a.x, y: a.y}]; a.plan = 0; a.late = 0; a.stuck = 0 }
  function halt() { u = v = 0; lead.speed = 0 }

  return {
    lead, band, crowd, drive, step, add, dismiss, following, meet, jump, reroute, halt, face, place, mark,
    get still() { return still },
    get gathered() { return gather }
  }
}
