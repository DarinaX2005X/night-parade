// The drag stick from the first build, kept to the pixel: 4 px of rest, full
// walk at 34 px, and a base that trails the thumb at 44 px so a turn never
// takes more than one stick of travel. New here: the frame it steers in and
// the pull that makes Mara hurry.
import {clamp, ramp, turn} from './aim.mjs'

export const REST = 4, FULL = 34, REACH = 44
const PULL = 56, EASE = 70

// A stick is held while the camera swings, so a screen direction cannot be read
// fresh every frame: holding left would walk a spiral. The map direction stays
// put while the thumb stays put, and catches up with the view only as fast as
// the thumb itself moves. A few degrees of unsteadiness do not count as moving.
export function createFrame(slack = .16) {
  let frame = 0, mark = 0, on = false
  return {
    get angle() { return frame },
    lift() { on = false },
    turned(by) { frame += by },
    // thumb: direction on the screen, 0 = away from the camera
    follow(thumb, heading) {
      if (!on) { on = true; frame = heading; mark = thumb; return frame }
      const moved = turn(thumb - mark), past = Math.abs(moved) - slack
      if (past > 0) {
        mark = turn(mark + Math.sign(moved) * past)
        const behind = turn(heading - frame)
        frame += Math.sign(behind) * Math.min(Math.abs(behind), past)
      }
      return frame
    }
  }
}

// Screen offset to map direction. The small pull onto the street's own axes is
// the old one, now measured on the map so that it still works in a turned view.
export function steer(out, dx, dy, push, frame) {
  const length = Math.hypot(dx, dy)
  if (!length || push <= 0) { out.x = out.y = 0; return out }
  const s = Math.sin(frame), c = Math.cos(frame)
  let x = (dx * c - dy * s) / length, y = (dx * s + dy * c) / length
  x *= ramp(.14, .30, Math.abs(x)); y *= ramp(.14, .30, Math.abs(y))
  const k = clamp(push) / Math.hypot(x, y)
  out.x = x * k; out.y = y * k
  return out
}

export function createStick() {
  const frame = createFrame()
  const view = {x: 0, y: 0, dx: 0, dy: 0, hurry: false}
  const out = {x: 0, y: 0}
  let on = false, pull = 0
  return {
    view, out, frame,
    get on() { return on },
    grab(x, y) { on = true; pull = 0; view.x = x; view.y = y; view.dx = view.dy = 0; view.hurry = false; frame.lift() },
    move(x, y) {
      if (!on) return
      let dx = x - view.x, dy = y - view.y
      const r = Math.hypot(dx, dy)
      if (r > REACH) {
        pull = Math.min(PULL * 1.5, pull + r - REACH)
        dx *= REACH / r; dy *= REACH / r
      }
      view.x = x - dx; view.y = y - dy; view.dx = dx; view.dy = dy
      if (pull > PULL) view.hurry = true
    },
    drop() { on = false; view.hurry = false; out.x = out.y = 0; frame.lift() },
    read(dt, heading) {
      pull = Math.max(0, pull - EASE * dt)
      const r = Math.hypot(view.dx, view.dy)
      if (r < FULL - 6) view.hurry = false
      if (!on || r <= REST) { out.x = out.y = 0; if (r <= REST) frame.lift(); return out }
      frame.follow(Math.atan2(view.dx, -view.dy), heading)
      return steer(out, view.dx, view.dy, (r - REST) / (FULL - REST), frame.angle)
    }
  }
}
