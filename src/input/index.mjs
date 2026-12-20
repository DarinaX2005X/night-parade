// Keys, mouse, touch and gamepad, read once per frame as one hand:
//   move   a direction on the map, ready for game.step
//   view   what the player wants from the camera, ready for world.setView
//   presses  the verbs since the last read, each with the beat and time it really fell on
//   stick  where to draw the touch stick, or null
// Nothing here draws, and a frame without a press allocates nothing.
import {createWalk, placeOf, actionOf, bindings, labels} from './keys.mjs'
import {createStick, createFrame, steer} from './stick.mjs'
import {createLook} from './look.mjs'
import {createPad} from './pad.mjs'
import {createSettings, controls} from './settings.mjs'
import {turn} from './aim.mjs'

export {bindings, labels, controls, createSettings}

const BEATS = 112 / 60000 // per millisecond
const SLOP = {mouse: 5, pen: 7, touch: 9} // px a finger may wander and still be tapping
const TAP = 320 // ms
const POWERS = {bass: 1, brass: 1, keys: 1}
const typing = t => !!t?.closest?.('input,textarea,select,[contenteditable]')
const idle = {yaw: 0}

export function createInput(element, {settings = createSettings(), live = () => true, onPress = null, win = globalThis.window, pads = () => globalThis.navigator?.getGamepads?.() ?? []} = {}) {
  const s = settings.values, doc = win.document
  const walk = createWalk(), stick = createStick(), look = createLook(settings)
  const padFrame = createFrame(), padOut = {x: 0, y: 0}
  const move = {x: 0, y: 0, hurry: false}
  const result = {move, view: look.view, presses: [], stick: null, device: 'keys'}
  let shift = false, padSeen = false, heading = 0, travel = 0, walking = false, swing = 0
  let beat = null, readAt = 0, waiting = []
  const claimed = new Set()

  // --- verbs
  function press(id, at = win.performance.now()) {
    if (id === 'view') look.next()
    else if (id === 'recenter') look.recenter()
    // Judge the moment the hand came down, not the frame that noticed it.
    const when = beat === null ? null : beat + Math.max(-60, Math.min(60, at - readAt)) * BEATS
    const p = POWERS[id] ? {type: 'power', kind: id, beat: when, at} : {type: id, beat: when, at}
    if (id === 'view') p.name = look.view.name
    if (!onPress?.(p, {timeStamp: at})) waiting.push(p)
  }
  const pad = createPad((id, at) => { if (live()) press(id, at) })

  // --- keys
  // While the camera is still swinging round behind her, a new key is meant for
  // the street she is already walking down, where the view is about to settle.
  function frame() {
    if (walking && Math.abs(swing) > .25 && !look.busy) {
      const left = turn(travel - heading)
      if (Math.abs(left) < 1.05 && left * swing > 0) return travel
    }
    return heading
  }
  function keydown(e) {
    if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing || typing(e.target)) return
    const code = placeOf(e)
    if (!live()) return
    if (walk.is(code)) {
      e.preventDefault()
      // A repeat is also news: it brings back a key that is still held after a
      // dialog or a lost window made us let go of everything.
      if (walk.down(code, frame())) result.device = 'keys'
      return
    }
    if (code === 'ShiftLeft' || code === 'ShiftRight') { shift = true; return }
    const id = actionOf.get(code)
    if (!id) return
    // A control reached with Tab keeps its own Space and Escape keeps its dialog.
    const button = e.target?.closest?.('button,a,[role=button]')
    if (id === 'drum' && button?.matches(':focus-visible') && !button.hasAttribute('data-drum')) return
    e.preventDefault()
    claimed.add(code)
    if (e.repeat) return
    result.device = 'keys'
    if (id === 'look') look.side(code === 'KeyF' ? 1 : -1, true)
    else press(id, e.timeStamp)
  }
  function keyup(e) {
    const code = placeOf(e)
    walk.up(code)
    if (code === 'ShiftLeft' || code === 'ShiftRight') shift = false
    if (code === 'KeyF' || code === 'KeyQ') look.side(code === 'KeyF' ? 1 : -1, false)
    // macOS swallows the release of any key let go while Command is down.
    if (e.key === 'Meta') { walk.clear(); shift = false }
    if (claimed.delete(code)) e.preventDefault()
  }

  // --- mouse, pen and fingers
  // One rule for all of them: the left half walks, the right half looks, and a
  // touch that has not travelled is a tap on the drum. Nothing turns or walks
  // until the pointer has left the tapping distance, so the two cannot mix.
  const hands = []
  let pinch = 0
  function pointerdown(e) {
    if (!live() || e.target?.closest?.('button,a,input,textarea,select') || hands.length > 1) return
    const mouse = e.pointerType === 'mouse'
    if (mouse && hands.length) return
    const box = element.getBoundingClientRect()
    const left = e.clientX - box.left < box.width / 2
    let job = 'look'
    if (e.button === 0 && left !== s.lefty && !(mouse && (walk.held || !s.split))) job = 'walk'
    if (job === 'walk' && hands.some(h => h.job === 'walk')) job = 'look'
    const h = {id: e.pointerId, job, x: e.clientX, y: e.clientY, at: e.timeStamp, far: false, slop: SLOP[e.pointerType] ?? 9, taps: e.button === 0, box}
    const first = hands[0]
    hands.push(h)
    // Two fingers that land together, or two on the looking side, are a pinch.
    if (first && (first.job === 'look' && job === 'look' || !first.far && h.at - first.at < 260)) {
      first.job = h.job = 'pinch'; first.taps = h.taps = false; pinch = span(); stick.drop()
    }
    result.device = mouse ? 'keys' : 'touch'
    const focus = doc?.activeElement
    if (focus && focus !== doc.body && focus.matches?.('button,a')) focus.blur()
    try { element.setPointerCapture?.(e.pointerId) } catch {}
    e.preventDefault()
  }
  const span = () => Math.hypot(hands[0].x - hands[1].x, hands[0].y - hands[1].y)
  function pointermove(e) {
    const h = hands.find(h => h.id === e.pointerId)
    if (!h) return
    if (h.job === 'pinch') {
      h.x = e.clientX; h.y = e.clientY
      const now = span()
      if (pinch > 0 && now > 0) look.zoom(Math.log2(pinch / now) * .55)
      pinch = now
      return
    }
    if (!h.far) {
      if (Math.hypot(e.clientX - h.x, e.clientY - h.y) <= h.slop) return
      h.far = true
      // A stick starts where the thumb landed. A look starts here, so the view
      // does not jump by the distance it took to tell a drag from a tap.
      if (h.job === 'walk') stick.grab(h.x - h.box.left, h.y - h.box.top)
      else { h.x = e.clientX; h.y = e.clientY; return }
    }
    if (h.job === 'walk') stick.move(e.clientX - h.box.left, e.clientY - h.box.top)
    else {
      look.drag(e.clientX - h.x, e.clientY - h.y, e.pointerType === 'mouse' ? .0048 : .0068)
      h.x = e.clientX; h.y = e.clientY
    }
  }
  function letGo(e) {
    const i = hands.findIndex(h => h.id === e.pointerId)
    if (i < 0) return
    const [h] = hands.splice(i, 1)
    if (h.job === 'walk') stick.drop()
    if (h.job === 'pinch' && hands[0]) { hands[0].job = 'look'; hands[0].far = true }
    if (e.type === 'pointerup' && h.taps && !h.far && e.timeStamp - h.at < TAP && live()) press('drum', h.at)
  }
  function wheel(e) {
    if (!live() || e.target?.closest?.('input,textarea,select')) return
    e.preventDefault()
    const px = e.deltaY * (e.deltaMode === 1 ? 18 : e.deltaMode === 2 ? 300 : 1)
    look.zoom(Math.max(-.16, Math.min(.16, px * (e.ctrlKey ? .006 : .0011))))
  }
  const still = e => e.preventDefault()

  function clear() {
    walk.clear(); stick.drop(); look.release(); padFrame.lift()
    hands.length = 0; claimed.clear()
    shift = walking = false
    move.x = move.y = 0; move.hurry = false
  }
  const hidden = () => { if (doc.hidden) clear() }
  const plugged = () => { padSeen = true }

  const events = [
    [win, 'keydown', keydown], [win, 'keyup', keyup], [win, 'blur', clear], [win, 'gamepadconnected', plugged],
    [doc, 'visibilitychange', hidden],
    [element, 'pointerdown', pointerdown], [element, 'pointermove', pointermove], [element, 'pointerup', letGo],
    [element, 'pointercancel', letGo], [element, 'lostpointercapture', letGo], [element, 'contextmenu', still],
    [element, 'wheel', wheel, {passive: false}]
  ]
  for (const [t, name, fn, o] of events) t?.addEventListener(name, fn, o)
  const touchAction = element.style?.touchAction
  if (element.style) element.style.touchAction = 'none'
  // A pad that was already in use when the page opened.
  try { const list = pads(); for (let i = 0; i < list.length; i++) if (list[i]) padSeen = true } catch {}

  let taken = []
  function read(dt, now = idle) {
    const h = now.heading ?? now.yaw ?? 0
    if (dt > 0) {
      const seen = turn(h - heading) / dt
      swing += (seen - swing) * Math.min(1, dt * 12)
    }
    heading = h
    beat = Number.isFinite(now.beat) ? now.beat : null
    readAt = win.performance.now()

    const open = live()
    if (!open && (walk.held || stick.on || hands.length)) clear()
    const p = padSeen ? pad.read(pads()) : pad.state
    if (p.active) result.device = 'pad'
    if (open && p.zoom) look.zoom(p.zoom * dt * .8)
    for (let i = 0; i < hands.length; i++) if (hands[i].job === 'look' && hands[i].far) look.hold()
    look.read(dt, open ? p.lookX : 0, open ? p.lookY : 0, walking ? Math.abs(turn(travel - heading)) : 0)
    if (look.turned) { walk.turned(look.turned); stick.frame.turned(look.turned); padFrame.turned(look.turned) }

    let from = walk.read(dt), hurry = shift
    if (stick.on) { from = stick.read(dt, heading); hurry ||= stick.view.hurry }
    else if (!from.on && open && p.push > 0) {
      padFrame.follow(Math.atan2(p.x, -p.y), heading)
      from = steer(padOut, p.x, p.y, p.push, padFrame.angle)
      hurry ||= p.hurry
    } else padFrame.lift()
    if (!open) { move.x = move.y = 0; move.hurry = false }
    else { move.x = from.x; move.y = from.y; move.hurry = hurry && !!(from.x || from.y) }
    walking = !!(move.x || move.y)
    if (walking) travel = Math.atan2(move.x, -move.y)

    result.stick = stick.on ? stick.view : null
    // Two lists take turns, so a frame without a press makes no garbage.
    const full = waiting
    if (full.length || result.presses.length) { taken.length = 0; waiting = taken; taken = full; result.presses = full }
    return result
  }

  return {
    read, clear, settings,
    // For buttons drawn by the interface: call it from pointerdown.
    press(id, e) { if (e && 'pointerType' in e) result.device = e.pointerType === 'mouse' ? 'keys' : 'touch'; press(id, e?.timeStamp) },
    get device() { return result.device },
    get moving() { return walking },
    destroy() {
      clear()
      for (const [t, name, fn, o] of events) t?.removeEventListener(name, fn, o)
      if (element.style) element.style.touchAction = touchAction ?? ''
    }
  }
}
