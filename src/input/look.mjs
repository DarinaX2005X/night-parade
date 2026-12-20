// What the player wants from the camera. This only keeps the wish; follow.mjs
// and the world decide where the camera can actually stand.
import {clamp} from './aim.mjs'

export const tilts = {low: -.12, high: .95}
export const views = [
  {name: 'close', zoom: 0, pitch: -.05},
  {name: 'street', zoom: .4, pitch: 0},
  {name: 'high', zoom: 1, pitch: .62}
]
const LINGER = 2.6 // seconds the view is left alone after the player lets go
// After that a view the player turned stays as long as she walks roughly into
// it. Walking on round a corner, or V, hands it back to the camera.
const CORNER = .9, MEANT = .5
const STEP = Math.PI / 4

export function createLook(settings) {
  const s = settings.values
  // yaw is the running total of the player's own turning. The camera adds its
  // change, so nobody has to undo it when the view returns behind Mara.
  const view = {yaw: 0, pitch: s.tilt, zoom: s.distance, recenter: false, hands: false, follow: s.follow, name: 'street'}
  let pitch = s.tilt, owed = 0, rest = 9, kept = false, astray = 0, again = false, dirty = 0, seen = s.distance
  const held = [0, 0]
  const limit = () => { pitch = clamp(pitch, tilts.low, tilts.high) }
  function pick(v) { seen = s.distance = v.zoom; s.tilt = pitch = v.pitch; view.name = v.name; dirty = .5 }
  function name() {
    let best = 9
    for (const v of views) { const d = Math.abs(v.zoom - s.distance) + Math.abs(v.pitch - pitch); if (d < best) { best = d; view.name = v.name } }
  }
  return {
    view,
    turned: 0,
    get busy() { return rest < .4 },
    drag(dx, dy, scale) {
      owed += dx * scale * s.turn
      pitch += dy * scale * .7 * s.turn * (s.invert ? -1 : 1)
      limit(); rest = 0; dirty = .5
    },
    // A tap on Q or F is an eighth of a turn, holding it keeps turning.
    side(way, down) {
      const i = way > 0 ? 1 : 0
      if (down && !held[i]) { owed += way * STEP; held[i] = 1e-6 }
      if (!down) held[i] = 0
      rest = 0
    },
    zoom(by) { s.distance = clamp(s.distance + by); dirty = .5 },
    next() { name(); pick(views[(views.findIndex(v => v.name === view.name) + 1) % views.length]) },
    recenter() {
      owed = 0; again = true; rest = 9; kept = false
      if (Math.abs(pitch) > .01 && view.name !== 'high') { pitch = s.tilt = 0; dirty = .5 }
    },
    release() { held[0] = held[1] = 0 },
    // A drag that rests without moving still has the view in its hand.
    hold() { rest = 0 },
    read(dt, sx = 0, sy = 0, drift = 0) {
      rest += dt
      for (let i = 0; i < 2; i++) if (held[i]) {
        held[i] += dt
        rest = 0
        if (held[i] > .3) owed += (i ? 1 : -1) * 2.1 * s.turn * dt
      }
      if (sx || sy) {
        owed += sx * 2.6 * s.turn * dt
        pitch += sy * 1.5 * s.turn * dt * (s.invert ? -1 : 1)
        limit(); rest = 0; dirty = .5
      }
      const step = Math.abs(owed) < 1e-4 ? owed : owed * (1 - Math.exp(-dt * 20))
      owed -= step
      view.yaw += step
      this.turned = step
      // The settings page moves the same distance the wheel does.
      const k = 1 - Math.exp(-dt * 11)
      view.zoom += (s.distance - view.zoom) * k
      view.pitch += (pitch - view.pitch) * k
      view.recenter = again; again = false
      if (step) kept = true
      astray = kept && rest > LINGER && drift > CORNER ? astray + dt : 0
      if (astray > MEANT) kept = false
      view.hands = !view.recenter && (!s.follow || kept || rest < LINGER)
      view.follow = !view.hands
      if (seen !== s.distance) { seen = s.distance; name() }
      if (dirty && (dirty = Math.max(0, dirty - dt)) === 0) { s.tilt = pitch; settings.save() }
      return view
    }
  }
}
