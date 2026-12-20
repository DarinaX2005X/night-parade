// The camera that follows Mara, as arithmetic. follow(pose, now, dt, walls)
// moves a plain pose toward where the camera should be and returns it. The
// world copies it into a real camera; tests and the harness run it without one.
//
// pose.heading is the one to hand to input.read().
import {clamp, ramp, turn} from './aim.mjs'

const CHEST = 60
const ease = (dt, time) => 1 - Math.exp(-dt / time)

export function createPose(x = 0, y = 0, heading = 0) {
  return {
    x, y: y + 340, z: 120, lx: x, ly: y - 120, lz: 64, fov: 36, heading,
    // working values
    aim: heading, rate: 0, wx: 0, wy: 0, fx: x, fy: y, leadX: 0, leadY: 0, yaw: null, back: 0, quick: false,
    dist: 330, free: 1e4, tilt: .17, lane: 0, crowd: 0, rest: 0, fresh: true
  }
}

// How far back the camera can go at this tilt. The outer rays feel a corner
// coming so that the camera can ease in; the middle one is where it really stands.
const MARGIN = 24
let middle = 0
function room(p, walls, h, tilt, far, side) {
  const up = Math.sin(tilt), flat = Math.cos(tilt), back = h + Math.PI - Math.atan2(side, far * flat)
  const ray = a => Math.max(60, walls(p.fx, p.fy, CHEST, Math.sin(a) * flat, -Math.cos(a) * flat, up, far + MARGIN) - MARGIN)
  middle = ray(back)
  return Math.min(middle, ray(back - .14), ray(back + .14))
}

// now: {x, y, dx, dy, speed, crowd: 0..1, band: 0..3, aspect, view, reduced, jump}
// walls(x, y, z, ux, uy, uz, far) gives the clear distance along a ray.
export function follow(p, now, dt, walls = null) {
  const v = now.view, speed = now.speed ?? 0, walking = speed > 24
  if (p.yaw === null) p.yaw = v.yaw
  if (now.jump || Math.hypot(now.x - p.fx, now.y - p.fy) > 600) {
    p.fx = now.x; p.fy = now.y; p.fresh = true
    p.aim = p.heading = Math.atan2(now.dx, -now.dy); p.rate = 0
  }

  // --- which way to look
  const own = v.yaw - p.yaw
  p.yaw = v.yaw
  p.aim += own; p.heading += own
  if (own) p.rate = 0
  // Her direction over the last moment. One step to the side is not a turn.
  const k = ease(dt, .22)
  p.wx += ((walking ? now.dx : 0) - p.wx) * k
  p.wy += ((walking ? now.dy : 0) - p.wy) * k
  if (v.recenter) p.quick = true
  let want = 0
  if (p.quick) {
    const gap = turn(Math.atan2(now.dx, -now.dy) - p.aim)
    want = clamp(gap * 9, -7, 7)
    if (Math.abs(gap) < .03) p.quick = false
  } else if (!v.hands && walking && Math.hypot(p.wx, p.wy) > .55) {
    const lately = turn(Math.atan2(p.wx, -p.wy) - p.aim), just = turn(Math.atan2(now.dx, -now.dy) - p.aim)
    const gap = Math.abs(just) < Math.abs(lately) ? just : lately, size = Math.abs(gap)
    // A few steps back toward the camera are only that. It comes round if she means it.
    p.back = size > 2.2 ? p.back + dt : 0
    if (size > .04 && (size <= 2.2 || p.back > .75)) {
      const way = size > 2.6 && Math.abs(p.rate) > .2 ? Math.sign(p.rate) : Math.sign(gap)
      want = way * Math.min(now.reduced ? 1.1 : 1.9, size * 2.3)
    }
  } else p.back = 0
  p.rate += (want - p.rate) * ease(dt, p.quick ? .05 : v.hands ? .06 : .16)
  p.aim += p.rate * dt
  p.heading += turn(p.aim - p.heading) * ease(dt, .05)
  const h = p.heading, s = Math.sin(h), c = -Math.cos(h)

  // --- what to keep in the picture
  const still = ease(dt, .055)
  p.fx += (now.x - p.fx) * still; p.fy += (now.y - p.fy) * still
  const along = now.reduced ? 0 : walking ? Math.min(speed, 250) * .42 : 0
  const l = ease(dt, .42)
  p.leadX += (now.dx * along - p.leadX) * l; p.leadY += (now.dy * along - p.leadY) * l
  p.crowd += (clamp(now.crowd ?? 0) - p.crowd) * ease(dt, 1.3)
  const n = p.crowd, full = ramp(.02, .3, n)

  // Standing still, the crowd closes round her and the camera looks over it.
  p.rest += ((walking ? 0 : 1) - p.rest) * ease(dt, .6)

  // Walls beside her, at the height of a shop sign. In a lane the camera looks
  // down a little more, so that the next corner is not behind her head.
  if (walls) {
    const side = walls(now.x, now.y, 90, -c, s, 0, 260) + walls(now.x, now.y, 90, c, -s, 0, 260)
    p.lane += (1 - ramp(190, 330, side) - p.lane) * ease(dt, .5)
  }
  const toward = walking ? ramp(.2, .9, -(now.dx * s + now.dy * c)) : 0
  const lift = Math.max(0, v.pitch)
  const auto = .15 + full * (.13 + .12 * p.rest) + n * .06 + Math.min(3, now.band ?? 0) * .03 + p.lane * .09 + toward * .12
  let tilt = clamp(auto * (1 - .35 * clamp(lift)) + v.pitch, .05, 1.2)

  // --- how far back
  const z = clamp(v.zoom)
  let far = z < .4 ? 235 + 97 * z / .4 : 332 + 330 * ((z - .4) / .6) ** 1.2
  far *= 1 + .42 * n + .06 * toward
  const tall = clamp(1.15 / (now.aspect || 1.6) - .9) // a phone held upright
  far += 190 * tall
  const side = 30 * (1 - ramp(.35, .8, tilt)) * (now.aspect < 1 ? .4 : 1)

  if (walls) {
    let clear = room(p, walls, h, tilt, far, side)
    if (clear < far) {
      // No room behind her: look down more, then come closer by what is left.
      const low = Math.min(far, 230), flat = clear * Math.cos(tilt)
      tilt += (far - clear) / far * (.42 + .5 * clamp(lift * 2))
      tilt = clamp(flat < low ? Math.max(tilt, Math.acos(flat / low)) : tilt, .05, 1.3)
      clear = room(p, walls, h, tilt, far, side)
    }
    // In quickly, out slowly.
    p.free += (Math.min(clear, far) - p.free) * (p.free > far ? 1 : ease(dt, clear < p.free ? .07 : .45))
    far = Math.min(far, p.free)
  }
  if (p.fresh) { p.dist = far; p.tilt = tilt; p.leadX = p.leadY = 0; p.fresh = false }
  p.dist += (far - p.dist) * ease(dt, far < p.dist ? .09 : .3)
  p.tilt += (tilt - p.tilt) * ease(dt, .13)
  if (walls) { room(p, walls, h, p.tilt, p.dist, side); p.dist = Math.min(p.dist, middle + MARGIN * .6) }

  // --- the pose
  const flat = Math.cos(p.tilt) * p.dist, low = 1 - ramp(.3, .9, p.tilt)
  p.x = p.fx - s * flat - c * side
  p.y = p.fy - c * flat + s * side
  p.z = CHEST + Math.sin(p.tilt) * p.dist
  const ahead = 60 + 90 * low
  p.lx = p.fx + s * ahead + p.leadX * low - c * side * .6
  p.ly = p.fy + c * ahead + p.leadY * low + s * side * .6
  p.lz = 70 - 34 * (1 - low) - 42 * tall * low
  p.fov = 36 + 4 * n
  return p
}

// Clear distance along a ray through a list of standing boxes
// [left, top, right, bottom, height]. Houses are sorted into squares once; a
// query only looks at the squares under the ray and makes no garbage.
export function createWalls(boxes, size = 400) {
  const cells = new Map(), key = (i, j) => i * 8192 + j, mark = new Uint32Array(boxes.length)
  let stamp = 0
  boxes.forEach((b, n) => {
    for (let i = Math.floor(b[0] / size); i <= Math.floor(b[2] / size); i++)
      for (let j = Math.floor(b[1] / size); j <= Math.floor(b[3] / size); j++) {
        const k = key(i, j)
        if (!cells.has(k)) cells.set(k, [])
        cells.get(k).push(n)
      }
  })
  return (x, y, z, ux, uy, uz, far) => {
    let best = far
    stamp++
    const ex = x + ux * far, ey = y + uy * far
    const i1 = Math.floor(Math.max(x, ex) / size), j1 = Math.floor(Math.max(y, ey) / size)
    for (let i = Math.floor(Math.min(x, ex) / size); i <= i1; i++)
      for (let j = Math.floor(Math.min(y, ey) / size); j <= j1; j++) {
        const list = cells.get(key(i, j))
        if (!list) continue
        for (let m = 0; m < list.length; m++) {
          const n = list[m]
          if (mark[n] === stamp) continue
          mark[n] = stamp
          const b = boxes[n]
          let a = 0, e = best
          if (ux) { const p = (b[0] - x) / ux, q = (b[2] - x) / ux; a = Math.max(a, Math.min(p, q)); e = Math.min(e, Math.max(p, q)) }
          else if (x < b[0] || x > b[2]) continue
          if (uy) { const p = (b[1] - y) / uy, q = (b[3] - y) / uy; a = Math.max(a, Math.min(p, q)); e = Math.min(e, Math.max(p, q)) }
          else if (y < b[1] || y > b[3]) continue
          // Above the eaves the ray is free.
          if (uz > 0) e = Math.min(e, (b[4] - z) / uz)
          else if (z > b[4]) continue
          if (a < e && a < best) best = a
        }
      }
    return best
  }
}

// The same houses the world builds, with a little air around them.
export const houseBoxes = (houses, air = 10) => houses.map(h => {
  const across = Math.abs(Math.sin(h.side)) > .5
  const x = h.x - Math.sin(h.side) * h.d / 2, y = h.y - Math.cos(h.side) * h.d / 2
  const a = (across ? h.d : h.w) / 2 + air, b = (across ? h.w : h.d) / 2 + air
  return [x - a, y - b, x + a, y + b, h.h + air]
})
