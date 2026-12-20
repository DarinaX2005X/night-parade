import test from 'node:test'
import assert from 'node:assert/strict'
import {inside, roads} from '../src/map.mjs'
import {slide} from '../src/game/geo.mjs'
import {houses} from '../src/world/layout.mjs'
import {round} from '../src/input/corners.mjs'
import {createPose, follow, createWalls, houseBoxes} from '../src/input/follow.mjs'

const DT = 1 / 60, boxes = houseBoxes(houses), walls = createWalls(boxes)
const view = more => ({yaw: 0, pitch: 0, zoom: .4, recenter: false, hands: false, ...more})

// --- corners
function push(x, y, ix, iy, help, seconds = 1.2, vx = 0, vy = 0) {
  const out = {x: 0, y: 0}
  for (let t = 0; t < seconds; t += DT) {
    if (help) round(x, y, ix, iy, vx, vy, out); else { out.x = ix; out.y = iy }
    const to = slide(x, y, out.x * 150 * DT, out.y * 150 * DT)
    assert.ok(inside(to.x, to.y)); vx = (to.x - x) / DT; vy = (to.y - y) / DT; x = to.x; y = to.y
  }
  return {x, y}
}
test('pushing beside the mouth of Copper Bridge leads onto it', () => {
  for (const x of [-310, -285, -275, -196, -180, -155]) {
    assert.ok(push(x, 835, 0, -1, false).y > 829, 'the wall alone stops her')
    assert.ok(push(x, 835, 0, -1, true).y < 760, 'from ' + x)
  }
})
test('turning into a side street a step early carries on to the corner', () => {
  // Up Wick Lane at a walk, then left 80 units before the side street opens.
  assert.ok(push(-150, 1660, -1, 0, true, 1.4, 0, -150).x < -200)
  assert.equal(push(-150, 1660, -1, 0, true, 1.4, 0, 0).x, -155, 'standing still that far away is a wall')
})
test('an ordinary wall stays a wall and open ground changes nothing', () => {
  const out = {x: 0, y: 0}
  assert.equal(round(100, 835, 0, -1, 0, 0, out), false); assert.deepEqual(out, {x: 0, y: -1})
  assert.equal(round(0, 1300, .6, -.2, 0, 0, out), false); assert.deepEqual(out, {x: .6, y: -.2})
})
test('help never changes how hard the player pushes', () => {
  const out = {x: 0, y: 0}
  for (const p of [1, .5]) { assert.equal(round(-275, 832, 0, -p, 0, 0, out), true); assert.ok(Math.abs(Math.hypot(out.x, out.y) - p) < .01) }
})

// --- camera
function trip(steps, more = {}) {
  const pose = createPose(steps[0][0], steps[0][1], 0), frames = []
  let [x, y] = steps[0], v = view()
  for (const [dx, dy, seconds, change] of steps.slice(1)) {
    v = view({...v, ...change})
    for (let t = 0; t < seconds; t += DT) {
      const n = Math.hypot(dx, dy), to = n ? slide(x, y, dx / n * 150 * DT, dy / n * 150 * DT) : {x, y}
      const speed = Math.hypot(to.x - x, to.y - y) / DT
      x = to.x; y = to.y
      if (n) pose.face = [dx / n, dy / n]
      const was = pose.heading
      follow(pose, {x, y, dx: pose.face?.[0] ?? 0, dy: pose.face?.[1] ?? -1, speed, crowd: 0, band: 0, aspect: 1.6, view: v, ...more}, DT, walls)
      frames.push({x, y, cx: pose.x, cy: pose.y, cz: pose.z, heading: pose.heading, spin: Math.abs(pose.heading - was) / DT, dist: pose.dist, tilt: pose.tilt, lx: pose.lx, ly: pose.ly})
    }
  }
  return frames
}
test('a turn into a side street brings the view round within a second and a half, smoothly', () => {
  const f = trip([[0, 1600], [0, -1, .7], [-1, 0, 2.6]]), from = Math.round(.7 / DT)
  assert.ok(Math.abs(f[from + 6].heading) < .02, 'no jerk on the first step')
  assert.ok(f[from + 90].heading < -1.3); assert.ok(Math.abs(f.at(-1).heading + Math.PI / 2) < .08)
  assert.ok(Math.max(...f.map(p => p.spin)) < 2.1)
  for (let i = 1; i < f.length; i++) assert.ok(Math.abs(f[i].spin - f[i - 1].spin) < .35)
})
test('one step aside or two steps back do not turn the view', () => {
  assert.ok(Math.max(...trip([[0, 1300], [0, -1, .5], [-1, 0, .12], [0, -1, .6]]).map(p => Math.abs(p.heading))) < .12)
  assert.ok(Math.max(...trip([[0, 1300], [0, -1, .5], [0, 1, .6], [0, -1, .6]]).map(p => Math.abs(p.heading))) < .02)
  assert.ok(Math.abs(Math.abs(trip([[0, 1100], [0, -1, .2], [0, 1, 4]]).at(-1).heading) - Math.PI) < .1, 'walking on toward the camera does')
})
test('the view the player chose stays while their hand is on it and returns only on a walk', () => {
  const held = trip([[0, 1300], [0, 0, .1], [0, -1, .6, {yaw: .9, hands: true}]]).at(-1).heading
  assert.ok(Math.abs(held - .9) < .01)
  const idle = trip([[0, 1300], [0, 0, .1], [0, 0, 3, {yaw: .9}]]).at(-1).heading
  assert.ok(Math.abs(idle - .9) < .01)
  assert.ok(Math.abs(trip([[0, 1700], [0, 0, .1], [0, -1, 3, {yaw: .9}]]).at(-1).heading) < .08)
})
test('V looks where she faces in under half a second', () => {
  const pose = createPose(0, 1300, 1.8), now = {x: 0, y: 1300, dx: 0, dy: -1, speed: 0, crowd: 0, aspect: 1.6}
  for (let i = 0; i < 28; i++) follow(pose, {...now, view: view({recenter: i === 0, hands: true})}, DT, walls)
  assert.ok(Math.abs(pose.heading) < .08, String(pose.heading))
})
test('the camera never enters a house and always has a clear line to Mara', () => {
  const inHouse = p => boxes.some(b => p.cx > b[0] + 10 && p.cx < b[2] - 10 && p.cy > b[1] + 10 && p.cy < b[3] - 10 && p.cz < b[4] - 10)
  let checked = 0, hidden = 0
  for (const zoom of [0, .4, 1]) for (const pitch of [0, .62]) for (const [l, t, r, b] of roads) {
    const x = (l + r) / 2, y = (t + b) / 2, along = r - l > b - t
    for (const f of trip([[x, y], [0, 0, .1, {zoom, pitch}], [along ? 1 : 0, along ? 0 : 1, 1.4], [along ? 0 : -1, along ? -1 : 0, 1]])) {
      checked++
      assert.ok(Number.isFinite(f.cx + f.cy + f.cz))
      if (inHouse(f)) hidden++
    }
  }
  assert.ok(hidden / checked < .004, `${hidden} of ${checked} frames inside a wall`)
})
test('a crowd widens the view and lifts it over their heads', () => {
  const alone = trip([[0, 1700], [0, -1, 3]]).at(-1), led = trip([[0, 1700], [0, -1, 5]], {crowd: .8, band: 3}).at(-1)
  assert.ok(led.dist > alone.dist * 1.2); assert.ok(led.tilt > .3 && alone.tilt < .25)
  // The sight line passes over an 80 unit person walking 138 behind her and reaches her waist.
  assert.ok(60 - 18 + Math.tan(led.tilt) * 138 > 80)
})
test('a long step, such as a new night, cuts instead of flying', () => {
  const pose = createPose(0, 1650, 0); follow(pose, {x: 5100, y: -2300, dx: 1, dy: 0, speed: 0, aspect: 1.6, view: view()}, DT, walls)
  assert.ok(Math.hypot(pose.x - 5100, pose.y + 2300) < 700); assert.ok(Math.abs(pose.heading - Math.PI / 2) < .01)
})
