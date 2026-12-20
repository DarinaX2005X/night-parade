// Help at the edge of an opening. Keys point in eight directions and streets
// begin at one exact unit, so a player who turns a step early or late would
// stand against the last house. round() looks for the opening they mean and
// leads Mara round the corner into it. It changes a direction, never a speed
// and never a position, so it cannot put anyone through a wall.
import {inside} from '../map.mjs'

const AHEAD = 22        // units in front of her feet that count as blocked
const DEEP = 44         // how far in an opening must lead to be one
const NEAR = 52         // how far to the side it looks
const CARRY = 104       // and how far when she is already moving that way
const STEP = 8

const open = (x, y, u, v, far) => {
  for (let d = STEP; d < far; d += STEP) if (!inside(x + u * d, y + v * d)) return false
  return inside(x + u * far, y + v * far)
}

// x, y: her feet. ix, iy: the wanted direction, length 0..1. vx, vy: her
// current velocity in any unit. The answer is written to out and has the same length.
export function round(x, y, ix, iy, vx, vy, out) {
  out.x = ix; out.y = iy
  const push = Math.hypot(ix, iy)
  if (push < .3) return false
  const u = ix / push, v = iy / push
  if (open(x, y, u, v, AHEAD)) return false
  // Only for a push nearly square to a wall. A slanted one already slides.
  const ax = Math.abs(u) > Math.abs(v)
  if (Math.max(Math.abs(u), Math.abs(v)) < .88) return false
  const fx = ax ? Math.sign(u) : 0, fy = ax ? 0 : Math.sign(v)
  const speed = Math.hypot(vx, vy)
  let best = Infinity, way = 0
  for (let side = -1; side <= 1; side += 2) {
    const px = -fy * side, py = fx * side
    const carried = speed > 20 && (vx * px + vy * py) / speed > .6
    const reach = carried ? CARRY : NEAR
    for (let o = STEP; o <= reach; o += STEP) {
      if (!inside(x + px * o, y + py * o)) break
      if (!open(x + px * o, y + py * o, fx, fy, DEEP)) continue
      const cost = carried ? o * .5 : o
      if (cost < best) { best = cost; way = side }
      break
    }
  }
  if (!way) return false
  // Mostly along the wall, with enough push left to slip in as soon as it opens.
  out.x = (-fy * way * .97 + fx * .24) * push
  out.y = (fx * way * .97 + fy * .24) * push
  return true
}
