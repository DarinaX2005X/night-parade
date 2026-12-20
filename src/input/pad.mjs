// A standard gamepad, read once per frame and only when one is plugged in.
import {clamp} from './aim.mjs'

const buttons = [[0, 'drum'], [2, 'call'], [4, 'bass'], [5, 'brass'], [3, 'keys'], [1, 'view'], [11, 'recenter'], [8, 'map'], [9, 'pause']]
const DEAD = .16

export function createPad(press) {
  const was = new Uint8Array(20)
  const state = {on: false, x: 0, y: 0, push: 0, lookX: 0, lookY: 0, hurry: false, zoom: 0, active: false}
  let dash = false
  return {
    state,
    read(pads) {
      state.x = state.y = state.push = state.lookX = state.lookY = state.zoom = 0
      state.active = state.on = false
      let pad = null
      for (let i = 0; i < pads.length; i++) if (pads[i]?.connected) { pad = pads[i]; if (pad.mapping === 'standard') break }
      if (!pad) { was.fill(0); return state }
      state.on = true
      const x = pad.axes[0] ?? 0, y = pad.axes[1] ?? 0, r = Math.hypot(x, y)
      if (r > DEAD) { state.x = x; state.y = y; state.push = clamp((r - DEAD) / (.9 - DEAD)) }
      const u = pad.axes[2] ?? 0, v = pad.axes[3] ?? 0, l = Math.hypot(u, v)
      if (l > DEAD) { const k = Math.min(1, (l - DEAD) / (.95 - DEAD)) ** 1.6 / l; state.lookX = u * k; state.lookY = v * k }
      const down = i => !!pad.buttons[i] && (pad.buttons[i].pressed || pad.buttons[i].value > .4)
      for (const [i, id] of buttons) {
        const d = down(i) ? 1 : 0
        if (d && !was[i]) { press(id, pad.timestamp); state.active = true }
        was[i] = d
      }
      if (down(10) && !was[10]) dash = !dash
      was[10] = down(10) ? 1 : 0
      if (!state.push) dash = false
      state.hurry = dash || down(7) || down(6)
      state.zoom = (down(13) ? 1 : 0) - (down(12) ? 1 : 0)
      state.active ||= !!(state.push || l > DEAD || state.zoom)
      return state
    }
  }
}
