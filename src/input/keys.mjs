// What every key does, and how eight keys become one calm direction.
import {alongStreet, turn} from './aim.mjs'

// Key codes name a place on the keyboard, so WASD stays a cross under the hand
// on a Russian, French or Dvorak layout. UI prints `keys`; `labels()` puts the
// letters of the player's own layout on them.
export const bindings = [
  {id: 'walk', label: 'Walk', codes: ['KeyW', 'KeyA', 'KeyS', 'KeyD'], also: ['ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight'], keys: ['W', 'A', 'S', 'D'], touch: 'Left thumb', pad: 'Left stick', mouse: 'Drag on the left'},
  {id: 'hurry', label: 'Hurry', codes: ['ShiftLeft', 'ShiftRight'], keys: ['Shift'], touch: 'Push the stick further', pad: 'RT', mouse: 'Pull further'},
  {id: 'drum', label: 'Drum', codes: ['Space'], keys: ['Space'], touch: 'Drum, or tap the street', pad: 'A', mouse: 'Click'},
  {id: 'call', label: 'Talk', codes: ['KeyE'], keys: ['E'], touch: 'The prompt', pad: 'X'},
  {id: 'bass', label: 'Kai’s thump', codes: ['Digit1', 'Numpad1'], keys: ['1'], pad: 'LB'},
  {id: 'brass', label: 'Inez’s call', codes: ['Digit2', 'Numpad2'], keys: ['2'], pad: 'RB'},
  {id: 'keys', label: 'Sol’s waltz', codes: ['Digit3', 'Numpad3'], keys: ['3'], pad: 'Y'},
  {id: 'look', label: 'Look around', codes: ['KeyQ', 'KeyF'], keys: ['Q', 'F'], touch: 'Right thumb', pad: 'Right stick', mouse: 'Drag on the right, or with the right button'},
  {id: 'zoom', label: 'Closer or wider', codes: [], keys: [], touch: 'Pinch', pad: 'D-pad', mouse: 'Wheel'},
  {id: 'view', label: 'Close, street or high view', codes: ['KeyC'], keys: ['C'], pad: 'B'},
  {id: 'recenter', label: 'Look ahead again', codes: ['KeyV'], keys: ['V'], pad: 'Right stick click'},
  {id: 'journal', label: 'Journal', codes: ['KeyJ'], keys: ['J']},
  {id: 'map', label: 'City map', codes: ['KeyM'], keys: ['M'], pad: 'Back'},
  {id: 'wardrobe', label: 'Wardrobe', codes: ['KeyO'], keys: ['O']},
  {id: 'pause', label: 'Pause', codes: ['Escape', 'KeyP'], keys: ['Esc'], pad: 'Start'}
]
export const actionOf = new Map()
for (const b of bindings) for (const c of [...b.codes, ...(b.also ?? [])]) actionOf.set(c, b.id)

// Some on-screen and remote keyboards send a letter without a place.
const letters = {w: 'KeyW', a: 'KeyA', s: 'KeyS', d: 'KeyD', e: 'KeyE', q: 'KeyQ', f: 'KeyF', c: 'KeyC', v: 'KeyV', j: 'KeyJ', m: 'KeyM', o: 'KeyO', p: 'KeyP',
  ц: 'KeyW', ф: 'KeyA', ы: 'KeyS', в: 'KeyD', у: 'KeyE', й: 'KeyQ', а: 'KeyF', с: 'KeyC', м: 'KeyV', о: 'KeyJ', ь: 'KeyM', щ: 'KeyO', з: 'KeyP',
  ' ': 'Space', 1: 'Digit1', 2: 'Digit2', 3: 'Digit3'}
export const placeOf = e => e.code && e.code !== 'Unidentified' ? e.code : letters[e.key?.toLowerCase?.()] ?? e.key ?? ''

// Fills `keys` with the letters printed on this keyboard, where the browser knows.
export async function labels(list = bindings, board = globalThis.navigator?.keyboard) {
  let map
  try { map = await board?.getLayoutMap?.() } catch {}
  return list.map(b => ({...b, keys: b.keys.map((k, i) => {
    const own = /^Key/.test(b.codes[i] ?? '') ? map?.get(b.codes[i]) : null
    return own && /^[a-z]$/i.test(own) ? own.toUpperCase() : k
  })}))
}

// up, right, down, left
const wayOf = {ArrowUp: 0, KeyW: 0, ArrowRight: 1, KeyD: 1, ArrowDown: 2, KeyS: 2, ArrowLeft: 3, KeyA: 3}
const bitOf = {ArrowUp: 1, KeyW: 2, ArrowRight: 1, KeyD: 2, ArrowDown: 1, KeyS: 2, ArrowLeft: 1, KeyA: 2}
const ROLL = .045, LIFT = .08

// A key means a direction on the screen at the moment it goes down, and keeps
// that direction on the map for as long as it is held. The camera can then
// swing behind Mara without bending her path. When the player turns the view
// themselves, the held keys turn with it.
export function createWalk() {
  const held = new Uint8Array(4), order = new Float64Array(4), world = new Float64Array(4)
  let serial = 0, a = 0, on = false, count = 0, roll = ROLL
  const out = {x: 0, y: 0, angle: 0, on: false}

  const walk = {
    out,
    is: code => code in wayOf,
    get held() { return !!(held[0] | held[1] | held[2] | held[3]) },
    // frame is the heading the player is looking along as the key goes down.
    down(code, frame) {
      const w = wayOf[code]
      if (w === undefined || held[w] & bitOf[code]) return false
      if (!held[w]) { order[w] = ++serial; world[w] = turn(frame + w * Math.PI / 2) }
      held[w] |= bitOf[code]
      return true
    },
    up(code) { const w = wayOf[code]; if (w !== undefined) held[w] &= ~bitOf[code] },
    clear() { held.fill(0); on = false; count = 0; out.x = out.y = 0; out.on = false },
    turned(by) { for (let i = 0; i < 4; i++) world[i] += by },
    read(dt) {
      // Of two opposite keys the later one counts. Letting it go gives the first one back.
      const v = held[0] && held[2] ? (order[0] > order[2] ? 0 : 2) : held[0] ? 0 : held[2] ? 2 : -1
      const h = held[1] && held[3] ? (order[1] > order[3] ? 1 : 3) : held[1] ? 1 : held[3] ? 3 : -1
      if (v < 0 && h < 0) { on = false; count = 0; out.x = out.y = 0; out.on = false; return out }
      let want, n = 1
      if (v < 0 || h < 0) want = alongStreet(world[v < 0 ? h : v])
      else {
        const p = alongStreet(world[v]), q = alongStreet(world[h]), between = Math.cos(p - q)
        // Held through a turn of the street, an older key can come to oppose the new one.
        if (between < -.3) want = order[v] > order[h] ? p : q
        else { want = p + turn(q - p) / 2; n = 2 }
      }
      if (n !== count) { roll = n < count ? LIFT : ROLL; count = n }
      const gap = turn(want - a)
      // Off at once from a standstill and on a reversal, a short roll through a turn.
      if (!on || Math.abs(gap) > 2.1) a = want
      else a = turn(a + gap * (1 - Math.exp(-dt / roll)))
      on = true
      out.x = Math.sin(a); out.y = -Math.cos(a); out.angle = a; out.on = true
      return out
    }
  }
  return walk
}
