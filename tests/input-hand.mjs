import test from 'node:test'
import assert from 'node:assert/strict'
import {createPage, memory} from './input-rig.mjs'
import {createInput, createSettings, bindings, controls, labels} from '../src/input/index.mjs'
import {alongStreet, turn} from '../src/input/aim.mjs'

const DT = 1 / 60
function hand(options = {}) {
  const page = createPage(options), storage = options.storage ?? memory(), settings = createSettings(storage)
  const input = createInput(page.element, {win: page.win, settings, pads: () => options.pads?.() ?? [], ...options.input})
  const now = {heading: 0, beat: 0}
  const run = (frames = 1, each) => { let r; const presses = []; for (let i = 0; i < frames; i++) { each?.(i, now); page.pass(DT * 1000); now.beat += DT * 112 / 60; r = input.read(DT, now); presses.push(...r.presses) } return {...r, presses} }
  return {page, input, now, run, settings, storage}
}
const deg = m => Math.round(Math.atan2(m.x, -m.y) * 180 / Math.PI)

test('a key answers on the next frame and lets go on the next frame', () => {
  const {page, run} = hand()
  page.down('KeyW')
  let m = run().move
  assert.equal(deg(m), 0); assert.ok(Math.hypot(m.x, m.y) > .999)
  page.up('KeyW')
  m = run().move
  assert.equal(Math.hypot(m.x, m.y), 0)
})

test('a quarter turn bends instead of jumping, a reversal is immediate', () => {
  const {page, run} = hand()
  page.down('KeyW'); run(20)
  page.up('KeyW'); page.down('KeyD')
  const first = deg(run().move)
  assert.ok(first > 15 && first < 60, 'starts to bend at once: ' + first)
  assert.ok(deg(run(9).move) > 85)
  page.up('KeyD'); page.down('KeyA')
  assert.equal(deg(run().move), -90)
})

test('of two opposite keys the last one wins and the first one comes back', () => {
  const {page, run} = hand()
  page.down('KeyA'); run(20); page.down('KeyD')
  assert.equal(deg(run(12).move), 90)
  page.up('KeyD')
  assert.equal(deg(run(12).move), -90)
  page.down('ArrowLeft'); page.up('KeyA')
  assert.equal(deg(run(12).move), -90, 'an arrow and a letter for one way are one way')
})

test('a held key walks a straight line while the camera comes round', () => {
  const {page, run} = hand()
  page.down('KeyA'); run(10)
  run(120, (i, now) => { now.heading = Math.max(-Math.PI / 2, now.heading - .03) })
  assert.equal(deg(run().move), -90)
  // Once the view has settled the same key means the new left.
  page.up('KeyA'); run(3); page.down('KeyA')
  assert.equal(Math.abs(deg(run(20).move)), 180)
})

test('rolling from one key to the next through a corner keeps the old meaning of the held one', () => {
  const {page, run} = hand()
  page.down('KeyW'); run(20); page.down('KeyA')
  run(60, (i, now) => { now.heading = Math.max(-.78, now.heading - .02) })
  page.up('KeyW')
  assert.equal(deg(run(30).move), -90)
})

test('a key pressed while the view is still swinging follows the street she is on', () => {
  const {page, run} = hand()
  page.down('KeyA'); run(10)
  run(26, (i, now) => { now.heading -= .04 })
  page.down('KeyW'); run(2, (i, now) => { now.heading -= .04 }); page.up('KeyA')
  assert.equal(deg(run(20).move), -90)
})

test('when the player turns the view, a held key turns with it', () => {
  const {page, run, now} = hand()
  page.down('KeyW'); run(5)
  page.press(1000, 400, {button: 2})
  let x = 1000
  run(40, () => { x += 8.2; page.move(x, 400) })
  const r = run(30)
  assert.ok(Math.abs(r.view.yaw - 39 * 8.2 * .0048) < .05, 'yaw ' + r.view.yaw)
  assert.equal(deg(r.move), 90)
  assert.equal(now.heading, 0)
})

test('letters work on other layouts, and where only the letter is known', () => {
  const {page, run} = hand()
  page.down('KeyW', {key: 'ц'}); assert.equal(deg(run().move), 0); page.up('KeyW', {key: 'ц'})
  page.win.send('keydown', {code: '', key: 'ф', target: page.element}); assert.equal(deg(run(20).move), -90)
  page.win.send('keyup', {code: '', key: 'ф', target: page.element}); assert.equal(Math.hypot(run().move.x, run().move.y), 0)
})

test('losing the window, the tab or the street never leaves a key down', () => {
  const {page, run} = hand()
  const still = () => { const {move} = run(); assert.equal(Math.hypot(move.x, move.y), 0); assert.equal(move.hurry, false) }
  page.down('ShiftLeft'); page.down('KeyD'); assert.equal(run().move.hurry, true)
  page.win.send('blur'); still()
  page.down('KeyD'); run(); page.doc.hidden = true; page.doc.send('visibilitychange'); still(); page.doc.hidden = false
  page.down('KeyD'); run(); page.up('Meta', {key: 'Meta'}); still()
})

test('a key still held after a dialog works again without being pressed twice', () => {
  let open = true
  const {page, run} = hand({input: {live: () => open}})
  page.down('KeyW'); run(); open = false
  assert.equal(run().move.y, 0)
  open = true
  page.down('KeyW', {repeat: true})
  assert.equal(deg(run().move), 0)
})

test('typing is not walking, and browser shortcuts stay with the browser', () => {
  const {page, run} = hand()
  const field = {closest: s => s.includes('input') ? field : null}
  const e = page.down('KeyW', {target: field}); assert.equal(e.defaultPrevented, false)
  assert.equal(page.down('KeyD', {ctrlKey: true}).defaultPrevented, false)
  const r = run(); assert.equal(Math.hypot(r.move.x, r.move.y), 0)
})

test('the drum carries the beat it was struck on', () => {
  const {page, run, now} = hand()
  run(10); const at = now.beat
  page.pass(8); page.down('Space')
  const r = run()
  assert.equal(r.presses.length, 1); assert.equal(r.presses[0].type, 'drum')
  assert.ok(Math.abs(r.presses[0].beat - (at + .008 * 112 / 60)) < 1e-9)
  page.down('Space', {repeat: true}); assert.equal(run().presses.length, 0)
})

test('onPress hears a hit inside the event itself and can keep it', () => {
  const heard = []
  const {page, run} = hand({input: {onPress: p => { heard.push(p.type); return true }}})
  page.down('Space'); assert.deepEqual(heard, ['drum'])
  assert.equal(run().presses.length, 0)
})

for (const pointerType of ['mouse', 'touch']) for (const x of [300, 1000]) test(`${pointerType} at ${x}: a tap drums and turns nothing, a drag never drums`, () => {
  const {page, run} = hand(), more = {pointerType}
  page.press(x, 500, more); run(3); page.move(x + 3, 502, more); run(2); page.lift(x + 3, 502, more)
  let r = run()
  assert.deepEqual(r.presses.map(p => p.type), ['drum'])
  assert.equal(r.view.yaw, 0); assert.equal(Math.hypot(r.move.x, r.move.y), 0)
  // quick flick, short drag, long drag, and a drag that comes home again
  for (const path of [[40], [12], [60, 120, 180], [60, 0]]) {
    page.press(x, 500, more)
    for (const d of path) { page.move(x + d, 500, more); r = run(); assert.equal(r.presses.length, 0) }
    page.lift(x + path.at(-1), 500, more); assert.equal(run(3).presses.length, 0)
  }
  page.press(x, 500, more); run(40); page.lift(x, 500, more); assert.equal(run().presses.length, 0, 'a long rest is not a tap')
  page.press(x, 500, more); run(2); page.cancel(x, 500, more); assert.equal(run().presses.length, 0)
})

test('the stick keeps the feel of the first build', () => {
  const {page, run} = hand()
  page.press(300, 500); page.move(300, 483)
  let r = run(); assert.ok(Math.abs(Math.hypot(r.move.x, r.move.y) - 13 / 30) < 1e-9)
  page.move(306, 456); r = run()
  assert.equal(deg(r.move), 0, 'a 6 px drift does not leave the street')
  assert.equal(r.move.hurry, false)
  for (let y = 456; y > 200; y -= 8) { page.move(300, y); r = run() }
  assert.equal(Math.round(r.stick.dy), -44); assert.ok(Math.abs(r.stick.x - 300) < .01)
  page.move(300, 320); r = run(); assert.equal(Math.abs(deg(r.move)), 180)
  page.lift(300, 320); r = run(); assert.equal(r.stick, null); assert.equal(r.move.y, 0)
})

test('a still thumb walks straight while the view swings, and a moving one catches up with it', () => {
  const {page, run} = hand()
  page.press(300, 500); for (let i = 1; i <= 4; i++) page.move(300 - i * 10, 500)
  run(5); run(60, (i, now) => { now.heading = Math.max(-Math.PI / 2, now.heading - .03); page.move(260 + i % 2 * 2, 500 + i % 3) })
  assert.equal(deg(run().move), -90)
  // Through the middle to the right: the view looks west, so right is north.
  for (let x = 260; x <= 345; x += 5) { page.move(x, 500); run() }
  assert.equal(deg(run().move), 0)
})

test('two fingers walk and look at once, two on the street pinch', () => {
  const {page, run, settings} = hand(), a = {pointerType: 'touch', pointerId: 1}, b = {pointerType: 'touch', pointerId: 2}
  page.press(200, 500, a); page.move(200, 460, a); run(20)
  page.press(1000, 400, b); page.move(1050, 400, b); page.move(1090, 400, b)
  let r = run(20)
  assert.ok(r.stick && r.view.yaw > .2 && r.device === 'touch')
  page.lift(1090, 400, b); page.lift(200, 460, a); run(40)
  const far = settings.values.distance, yaw = run().view.yaw
  page.press(600, 400, a); page.press(680, 400, b); page.move(560, 400, a); page.move(740, 400, b)
  r = run(4); page.lift(560, 400, a); page.lift(740, 400, b)
  assert.ok(settings.values.distance < far); assert.equal(run(5).presses.length, 0); assert.equal(run().view.yaw, yaw)
})

test('Q and F turn an eighth, C steps through three views, V looks ahead', () => {
  const {page, run} = hand()
  page.down('KeyF'); run(4); page.up('KeyF')
  let r = run(40); assert.ok(Math.abs(r.view.yaw - Math.PI / 4) < .01); assert.equal(r.view.hands, true)
  r = run(300); assert.equal(r.view.hands, true, 'the view stays where it was put')
  const names = []
  for (let i = 0; i < 3; i++) { page.down('KeyC'); page.up('KeyC'); r = run(60); names.push(r.view.name) }
  assert.deepEqual(names, ['high', 'close', 'street'])
  page.down('KeyV'); r = run(); assert.equal(r.view.recenter, true); assert.equal(run().view.recenter, false)
})

test('a turned view survives a walk into it and returns after a corner', () => {
  const {page, run, now} = hand()
  page.down('KeyF'); run(2); page.up('KeyF'); now.heading = .6
  page.down('KeyW'); assert.equal(run(400).view.follow, false)
  page.up('KeyW'); page.down('KeyA'); run(10); assert.equal(run().view.follow, false)
  const r = run(60); assert.equal(r.view.follow, true); assert.equal(r.view.hands, false)
})

test('the player’s camera comes back on the next visit', () => {
  const storage = memory(), one = hand({storage})
  one.page.element.send('wheel', {deltaY: 120, deltaMode: 0}); one.page.element.send('wheel', {deltaY: 120, deltaMode: 0}); one.run(60)
  one.settings.set('follow', false); assert.equal(one.run(300).view.hands, true)
  const two = hand({storage}); assert.equal(two.settings.values.distance, one.settings.values.distance); assert.ok(two.settings.values.distance > .5)
  assert.equal(two.settings.values.follow, false)
  storage.setItem('bellwater.hand', '{"distance":"far","turn":99,"x":1}')
  const three = createSettings(storage); assert.equal(three.values.distance, .4); assert.equal(three.values.turn, 2)
})

test('gamepad: left stick walks, A drums once, right stick looks, B changes the view', () => {
  const pad = {connected: true, mapping: 'standard', timestamp: 0, axes: [0, 0, 0, 0], buttons: Array.from({length: 17}, () => ({pressed: false, value: 0}))}
  const {run} = hand({pads: () => [null, pad]})
  pad.axes[1] = -1; let r = run(); assert.equal(deg(r.move), 0); assert.equal(r.device, 'pad')
  pad.buttons[0].pressed = true; assert.equal(run(10).presses.length, 1); pad.buttons[0].pressed = false
  pad.buttons[7].value = 1; assert.equal(run().move.hurry, true)
  pad.axes[1] = .1; pad.axes[2] = 1; r = run(20); assert.equal(r.move.y, 0); assert.ok(r.view.yaw > .3)
  pad.buttons[4].pressed = true; assert.deepEqual(run().presses.map(p => p.kind), ['bass'])
})

test('directions near a street join it without a jump anywhere in the circle', () => {
  let last = alongStreet(-4)
  for (let a = -4; a < 4; a += .002) { const b = alongStreet(a); assert.ok(b >= last - 1e-9 && b - last < .012); assert.ok(Math.abs(turn(b - a)) < .4); last = b }
  assert.equal(alongStreet(.2), 0)
})

test('every binding is unique, every setting has a default, destroy lets go of the page', async () => {
  const codes = bindings.flatMap(b => [...b.codes, ...(b.also ?? [])])
  assert.equal(new Set(codes).size, codes.length)
  const {page, input, settings} = hand()
  for (const c of controls) assert.ok(c.id in settings.values)
  const french = await labels(bindings, {getLayoutMap: async () => new Map([['KeyW', 'z'], ['KeyA', 'q']])})
  assert.deepEqual(french[0].keys, ['Z', 'Q', 'S', 'D'])
  input.destroy()
  assert.equal(page.win.listeners + page.doc.listeners + page.element.listeners, 0)
})
