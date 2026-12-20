import {bounds} from './districts.mjs'
// All positions refer to feet in Bellwater. Pixel measurements are CSS pixels.
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v))
const mix = (a, b, t) => a + (b - a) * t
function ramp(lo, hi, v) {
  const t = clamp((v - lo) / (hi - lo), 0, 1)
  return t * t * (3 - 2 * t)
}

// Only the nearby procession influences composition. A stopped queue on the
// far bank should never pull the view away from someone crossing the bridge.
function train(lead, actors) {
  let weight = 0, x = 0, y = 0, spread = 0
  for (const a of actors) {
    if (a === lead || !a.joined || a.arrived) continue
    const dx = a.x - lead.x, dy = a.y - lead.y
    const distance = Math.hypot(dx, dy)
    const w = 1 - ramp(270, 420, distance)
    weight += w
    x += dx * w
    y += dy * w
    spread = Math.max(spread, w * ramp(75, 265, distance))
  }
  const pull = .36 / Math.max(4, weight)
  return {x: x * pull, y: y * pull, spread: spread * Math.min(1, weight / 5)}
}

function compose(lead, actors, w, h, reduced, depth) {
  const {x, y} = lead
  const crowd = reduced ? {x: 0, y: 0, spread: 0} : train(lead, actors)
  const base = Math.min(w / 510, h / 586, Math.max(w / 1100, h / 710))
  const moving = clamp((lead.speed || 0) / 125, 0, 1) * (1 - .4 * crowd.spread) * (depth ? .78 : 1)
  const home = ramp(1500, 1640, y) * (1 - ramp(140, 330, Math.abs(x)))
  let aimX = reduced ? 0 : (lead.dx || 0) * 92 * moving + crowd.x
  let aimY = reduced ? -92 : -42 + (lead.dy || 0) * 78 * moving + crowd.y
  aimY = mix(aimY, Math.min(aimY, -103), home)

  // Hold the street mouths and both soloists together, releasing the wide
  // framing over the first steps down either branch.
  const fork = depth
    ? ramp(735, 970, y) * (1 - ramp(1270, 1530, y)) *
      (1 - ramp(15, x < 0 ? 280 : 355, Math.abs(x)))
    : ramp(805, 980, y) * (1 - ramp(1230, 1490, y)) *
      (1 - ramp(45, x < 0 ? 235 : 310, Math.abs(x)))
  const apron = 1 - ramp(310, 615, y)
  const normal = base / (1 + .13 * crowd.spread)
  const wide = Math.min(normal, w / 814)
  const zoom = reduced ? wide : mix(normal, wide, Math.max(fork, .68 * apron))
  const narrow = 1 - ramp(850, 1160, w / zoom)
  aimX = mix(aimX, 96 - x * (depth ? .25 : 1), fork * narrow)
  aimY = mix(aimY, -105, fork)
  aimX = mix(aimX, clamp(-x, -130, 130), apron * .86)
  aimY = mix(aimY, -85, apron * .68)
  return {aimX, aimY, zoom}
}

// Critically damped tracking, solved over the actual time between draws.
// Retaining velocity keeps a turn or stop from instantly reversing the pan.
function track(state, axis, velocity, target, elapsed) {
  const rate = 11
  const decay = Math.exp(-rate * elapsed)
  const error = state[axis] - target
  const step = (state[velocity] + rate * error) * elapsed
  state[axis] = target + (error + step) * decay
  state[velocity] = (state[velocity] - rate * step) * decay
}

// Let the camera coast for a fraction of the braking step. During a long
// straight pull it must not race ahead and push Mara backwards on screen.
function pace(shot, lead, dt, x, y, width) {
  const speed = clamp(lead.speed || 0,0,125)
  const edge = ramp(.23,.35,Math.abs(x-lead.x) * shot.z / width)
  const limit = speed * (1.19 - .27 * Math.abs(lead.dx || 0) + .45 * edge)
  // A corner can produce one stationary tick. Shorten the coast only if
  // the lead actually stays put, including stops against a wall.
  shot.rest = speed < 1 ? shot.rest + dt : 0
  const coast = mix(.05,.016,ramp(.016,.05,shot.rest))
  shot.pace = mix(shot.pace,limit,1 - Math.exp(-dt/coast))
  const d = Math.hypot(shot.x-x,shot.y-y)
  const k = Math.min(1, shot.pace * dt / Math.max(d,1e-8))
  shot.x = mix(x,shot.x,k)
  shot.y = mix(y,shot.y,k)
  shot.vx *= k
  shot.vy *= k
}

export function createCamera({depth = false} = {}) {
  let last
  let shot
  return {
    update({lead, actors = [], width, height, dt, phase = 'play', reduced = false, tour = false}) {
      const w = Math.max(1, width), h = Math.max(1, height)
      const top = Math.min(76, h * .25)
      const bottom = phase === 'finale' ? Math.min(70, h * .22) : 0
      const usable = h - top - bottom
      const show = (phase === 'grace' || phase === 'finale') &&
        Math.abs(lead.x) <= 210 && lead.y <= 255
      const target = show
        ? {aimX: -lead.x, aimY: 121 - lead.y, zoom: Math.min(w / 684, usable / 539)}
        : compose(lead, actors, w, usable, reduced, depth && !reduced)

      // The reference shot follows position directly and filters its offset.
      // The depth variant also eases the resulting world-space camera pose.
      const reset = !last || last.w !== w || last.h !== h || reduced || last.reduced
      const elapsed = Math.max(0, dt || 0)
      const pan = reset ? 1 : 1 - Math.exp(-elapsed / (show ? .33 : .22))
      const lens = reset ? 1 : 1 - Math.exp(-elapsed / .31)
      const aimX = mix(last?.aimX ?? 0, target.aimX, pan)
      const aimY = mix(last?.aimY ?? 0, target.aimY, pan)
      const zoom = Math.max(w / 3200, h / 3400, mix(last?.zoom ?? 0, target.zoom, lens))
      const inset = mix(last?.inset ?? 0, (top - bottom) / 2, pan)
      last = {w, h, reduced, aimX, aimY, zoom, inset}

      let x = lead.x + aimX, y = lead.y + aimY - inset / zoom, z = zoom
      if (depth && !reduced) {
        if (reset) shot = {x, y, z, vx:0, vy:0, vz:0, pace:lead.speed || 0, rest:0}
        else {
          const ox = shot.x, oy = shot.y
          track(shot,'x','vx',x,elapsed)
          track(shot,'y','vy',y,elapsed)
          if (phase === 'play' && elapsed > 0) pace(shot, lead, elapsed, ox, oy, w)
          const lensTime = phase === 'play' ? elapsed * Math.min(1,shot.pace/85) : elapsed
          track(shot,'z','vz',z,lensTime)
        }
        x = shot.x
        y = shot.y
        z = shot.z
      }
      const rx = w / (2 * z), ry = h / (2 * z)
      if(tour)return {x:clamp(x,bounds[0],bounds[2]),y:clamp(y,bounds[1],bounds[3]),zoom:z}
      return {x:clamp(x,-1600+rx,1600-rx), y:clamp(y,-800+ry,2600-ry), zoom:z}
    }
  }
}

const directions = new Set(['ArrowUp','KeyW','ArrowDown','KeyS','ArrowLeft','KeyA','ArrowRight','KeyD'])
const fallback = new Map([
  ['w','KeyW'], ['ц','KeyW'], ['a','KeyA'], ['ф','KeyA'],
  ['s','KeyS'], ['ы','KeyS'], ['d','KeyD'], ['в','KeyD']
])
function physicalKey(e) {
  return e.code && e.code !== 'Unidentified' ? e.code : fallback.get(e.key?.toLowerCase()) || e.key
}

export function createInput(canvas) {
  const held = new Set()
  let pointer = null, stick = null
  const previousTouch = canvas.style.touchAction
  canvas.style.touchAction = 'none'
  function down(e) {
    const code = physicalKey(e)
    if (!directions.has(code) || e.altKey || e.metaKey || e.ctrlKey || e.isComposing ||
        e.target?.isContentEditable || e.target?.matches?.('input, textarea, select')) return
    e.preventDefault()
    if (!e.repeat) held.add(code)
  }
  function up(e) { held.delete(physicalKey(e)) }
  function start(e) {
    if (pointer !== null || e.button !== 0) return
    const box = canvas.getBoundingClientRect()
    pointer = e.pointerId
    stick = {x: e.clientX - box.left, y: e.clientY - box.top, dx: 0, dy: 0}
    canvas.setPointerCapture(pointer)
    e.preventDefault()
  }
  function move(e) {
    if (pointer !== e.pointerId) return
    const box = canvas.getBoundingClientRect()
    const x = clamp(e.clientX - box.left, 0, box.width)
    const y = clamp(e.clientY - box.top, 0, box.height)
    const dx = x - stick.x, dy = y - stick.y
    // Let the base travel with a long drag. A turn then takes at most one
    // stick diameter, even after dragging the entire length of the phone.
    const k = 44 / Math.max(44, Math.hypot(dx, dy))
    stick = {x: x - dx * k, y: y - dy * k, dx: dx * k, dy: dy * k}
  }
  function release() {
    const id = pointer
    pointer = stick = null
    if (id !== null && canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id)
  }
  function end(e) { if (pointer === e.pointerId) release() }
  function clear() { held.clear(); release() }
  function read() {
    if (stick) {
      const {dx, dy} = stick
      const length = Math.hypot(dx, dy)
      if (length > 4) {
        // A 6 px thumb drift at full extension would otherwise take Mara
        // across nearly the entire width of Copper Bridge in one crossing.
        const x = dx * ramp(.14, .30, Math.abs(dx) / length)
        const y = dy * ramp(.14, .30, Math.abs(dy) / length)
        const magnitude = Math.min(1, (length - 4) / 30) / Math.hypot(x,y)
        return {ix: x * magnitude, iy: y * magnitude, stick}
      }
    }
    const x = +(held.has('ArrowRight') || held.has('KeyD')) - (held.has('ArrowLeft') || held.has('KeyA'))
    const y = +(held.has('ArrowDown') || held.has('KeyS')) - (held.has('ArrowUp') || held.has('KeyW'))
    const length = Math.max(1, Math.hypot(x, y))
    return {ix: x / length, iy: y / length, stick}
  }
  const events = [
    [window, 'keydown', down], [window, 'keyup', up], [window, 'blur', clear],
    [canvas, 'pointerdown', start], [canvas, 'pointermove', move],
    [canvas, 'pointerup', end], [canvas, 'pointercancel', end], [canvas, 'lostpointercapture', end]
  ]
  for (const [target, name, handler] of events) target.addEventListener(name, handler)
  function destroy() {
    clear()
    for (const [target, name, handler] of events) target.removeEventListener(name, handler)
    canvas.style.touchAction = previousTouch
  }
  return {read, clear, destroy}
}
