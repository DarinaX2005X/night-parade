// Angles shared by the keys, the sticks and the camera. A heading of 0 looks
// north (-y on the map) and PI/2 looks east, the same as world.heading.
export const TAU = Math.PI * 2
export const clamp = (v, lo = 0, hi = 1) => v < lo ? lo : v > hi ? hi : v
export const turn = a => a - TAU * Math.round(a / TAU)
export const ramp = (lo, hi, v) => { const t = clamp((v - lo) / (hi - lo)); return t * t * (3 - 2 * t) }

// Every street in Bellwater runs along an axis. A direction that is nearly
// along one is brought onto it, so a hand that is a few degrees off does not
// scrape along the houses. The change is continuous: turning through the whole
// circle never makes a jump.
const QUARTER = Math.PI / 2
export function alongStreet(a, from = .28, to = .67) {
  const axis = Math.round(a / QUARTER) * QUARTER, off = a - axis
  return axis + off * ramp(from, to, Math.abs(off))
}
