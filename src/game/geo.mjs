// Where feet may go. Streets are a union of rectangles shared with the map,
// the houses and the lamps. Everything here is pure geometry.
import {inside, localRoads, roads, walkRoute} from '../map.mjs'

export {inside, walkRoute}
export const dist = (a, b) => Math.hypot(b.x - a.x, b.y - a.y)
export const clamp = (v, lo = 0, hi = 1) => v < lo ? lo : v > hi ? hi : v
export const TAU = Math.PI * 2

// The fraction of a straight step that stays on the street. Two valid ends are
// not enough: a step may not shave the corner of a building on the way.
export function reach(x, y, u, v) {
  let to = 0, last = -1
  while (to > last) {
    last = to
    const px = x + u * to, py = y + v * to
    for (const r of localRoads(px, py)) {
      if (px < r[0] - 1e-8 || px > r[2] + 1e-8 || py < r[1] - 1e-8 || py > r[3] + 1e-8) continue
      const tx = u === 0 ? 1 : (r[u > 0 ? 2 : 0] - x) / u
      const ty = v === 0 ? 1 : (r[v > 0 ? 3 : 1] - y) / v
      to = Math.max(to, Math.min(tx, ty))
      if (to >= 1) return 1
    }
  }
  return to
}

export const visible = (a, b) => reach(a.x, a.y, b.x - a.x, b.y - a.y) === 1

// Slide along a wall instead of stopping dead against it.
export function slide(x, y, u, v) {
  const t = reach(x, y, u, v)
  if (t >= 1) return {x: x + u, y: y + v}
  let dx = t * u, dy = t * v
  const sx = u * reach(x, y, u, 0), sy = v * reach(x, y, 0, v)
  if (Math.abs(sx) > Math.abs(dx) + 1e-7) { dx = sx; dy = 0 }
  else if (Math.abs(sy) > Math.abs(dy) + 1e-7) { dx = 0; dy = sy }
  return {x: x + dx, y: y + dy}
}

// The closest standing point on any street. Never returns a wall.
export function settle(x, y, inset = 14) {
  if (inside(x, y)) return {x, y}
  let best = Infinity, spot = {x: 0, y: 1650}
  for (const [l, t, r, b] of roads) {
    const px = clamp(x, l + inset, r - inset), py = clamp(y, t + inset, b - inset)
    const d = (px - x) ** 2 + (py - y) ** 2
    if (d < best) { best = d; spot = {x: px, y: py} }
  }
  return spot
}

// A coarse index, so that a ring of sound only asks the houses near it.
export function index(items, size = 320) {
  const cells = new Map()
  const at = (cx, cy) => cx * 4096 + cy
  items.forEach((p, i) => {
    const k = at(Math.floor(p.x / size), Math.floor(p.y / size))
    if (!cells.has(k)) cells.set(k, [])
    cells.get(k).push(i)
  })
  return (x, y, r, visit) => {
    const x1 = Math.floor((x + r) / size), y1 = Math.floor((y + r) / size)
    for (let cx = Math.floor((x - r) / size); cx <= x1; cx++)
      for (let cy = Math.floor((y - r) / size); cy <= y1; cy++)
        for (const i of cells.get(at(cx, cy)) ?? []) {
          const p = items[i]
          const d = Math.hypot(p.x - x, p.y - y)
          if (d <= r) visit(i, d)
        }
  }
}

export function random(seed) {
  let a = seed >>> 0 || 1
  const next = () => {
    a = a + 0x6D2B79F5 | 0
    let t = Math.imul(a ^ a >>> 15, 1 | a)
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t
    return ((t ^ t >>> 14) >>> 0) / 4294967296
  }
  next.int = n => Math.floor(next() * n)
  next.pick = list => list[Math.floor(next() * list.length)]
  return next
}

export function hash(text) {
  let h = 2166136261
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619)
  return h >>> 0
}
