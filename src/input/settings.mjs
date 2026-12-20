// What a player may change about the hand and the camera. `controls` describes
// each one so that the settings page can draw it; the page owns the words it
// shows around them.
import {clamp} from './aim.mjs'

export const defaults = {distance: .4, tilt: 0, turn: 1, invert: false, follow: true, split: true, lefty: false}
export const controls = [
  {id: 'distance', label: 'Camera distance', min: 0, max: 1, step: .05},
  {id: 'turn', label: 'Turning speed', min: .4, max: 2, step: .1},
  {id: 'follow', label: 'Camera follows Mara', detail: 'It swings round behind her as she walks'},
  {id: 'invert', label: 'Look up by dragging down'},
  {id: 'split', label: 'Walk with the mouse', detail: 'Drag on the left half to walk, on the right half to look'}
]
const KEY = 'bellwater.hand'

export function createSettings(storage) {
  if (storage === undefined) try { storage = globalThis.localStorage } catch {}
  const values = {...defaults}
  const put = (id, v) => {
    if (typeof defaults[id] === 'boolean') values[id] = !!v
    else if (Number.isFinite(+v) && id in defaults) {
      const c = controls.find(c => c.id === id)
      values[id] = c ? clamp(+v, c.min, c.max) : clamp(+v, -.3, 1)
    }
  }
  try { for (const [id, v] of Object.entries(JSON.parse(storage?.getItem(KEY)) ?? {})) if (id in defaults) put(id, v) } catch {}
  const save = () => { try { storage?.setItem(KEY, JSON.stringify(values)) } catch {} }
  return {values, save, set(id, v) { put(id, v); save(); return values[id] }, reset() { Object.assign(values, defaults); save() }}
}
