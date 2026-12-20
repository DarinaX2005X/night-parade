// Drums and what hits them. Every shell is built around its own centre with
// the skin facing up, so any of them hangs from the same strap.
import {J} from './rig.mjs'
import {ink} from './face.mjs'
import {dye, crescent, star, sides} from './wear.mjs'
import {paint, clamp, mix, ease, add, sub, mul, unit, cross, tau} from './clay.mjs'

const B = J.prop
const band = (c, r, y, w, tone, o = {}) => c.ring(r, w, {y, nv: 44, nu: 8, paint: tone, skin: B, ...o})

function hoops(c, r, h, tone, w = .72) {
  for (const y of [h / 2, -h / 2]) c.turn([[r + .05, y - 1], [r + .75, y - .95], [r + .95, y - .6], [r + .95, y + .45], [r + .75, y + .8], [r - .1, y + .82], [r - .3, y + .45]], {nu: 40, paint: tone, skin: B})
}
function skinTop(c, r, h, tone, edge) {
  c.turn([[1e-3, h / 2 + .16], [r * .45, h / 2 + .16], [r * .86, h / 2 + .14], [r * .985, h / 2 + .05], [r, h / 2 - .5]], {nu: 36, paint: (a, j, y) => j >= 2 ? edge : tone, skin: B})
  c.turn([[1e-3, -h / 2 - .1], [r, -h / 2 + .05], [r, -h / 2 + .4]], {nu: 30, paint: tone, skin: B})
}
function lugs(c, n, r, h, o) {
  const N = c.detail < .75 ? Math.ceil(n * .7) : n
  for (let i = 0; i < N; i++) {
    const a = (i + .5) / N * tau, s = Math.sin(a), z = Math.cos(a)
    c.tube([[s * (r + .55), h / 2 - 1, z * (r + .55)], [s * (r + .45), -h / 2 + 1, z * (r + .45)]], .17, {nv: 2, nu: 5, paint: o.rod, skin: B})
    for (const y of [h / 2 - 1.9, -h / 2 + 1.9]) c.tube([[s * (r + .5), y - .95, z * (r + .5)], [s * (r + .6), y + .95, z * (r + .6)]], .42, {nv: 3, nu: 8, paint: o.lug, skin: B})
  }
}
// Zigzag tension cord.
function cords(c, n, r, h, tone, w = .24) {
  const N = c.detail < .75 ? Math.ceil(n * .7) : n, pts = []
  for (let i = 0; i < N * 2; i++) {
    const a = i / (N * 2) * tau, y = (i % 2 ? -1 : 1) * (h / 2 - 1.2)
    for (const k of [-.06, .06]) pts.push([Math.sin(a + k / n * 2) * (r + .34), y, Math.cos(a + k / n * 2) * (r + .34)])
  }
  for (let i = 0; i < pts.length; i += 2) {
    const a = pts[i + 1], b = pts[(i + 2) % pts.length], m = i / 2, mid = []
    for (let k = 0; k <= 3; k++) { const q = add(mul(a, 1 - k / 3), b, k / 3), l = Math.hypot(q[0], q[2]); mid.push([q[0] / l * (r + .34), q[1], q[2] / l * (r + .34)]) }
    c.tube(mid, w, {nv: 5, nu: 5, paint: tone, skin: B})
  }
}
function badge(c, r, y, size, fn, lift = .25) {
  c.at(c.pose(0, y, r + lift), () => fn(c, size))
}
const disc = (c, r, tone, rim, w = .34) => {
  c.at(c.pose(0, 0, 0, Math.PI / 2, 0, 0), () => c.turn([[1e-3, .22], [r * .9, .2], [r, -.25], [r, -1.2]], {nu: 30, paint: tone, skin: B}))
  c.at(c.pose(0, 0, .08, Math.PI / 2, 0, 0), () => c.ring(r, w, {paint: rim, skin: B, nv: 34}))
}

const shells = {
  'drum-moon'(c) {
    const r = 9.1, h = 10.2
    c.turn([[r - .05, -h / 2], [r, 0], [r - .05, h / 2]], {nu: 44, paint: ink.petrol, skin: B})
    cords(c, 11, r, h, ink.mint, .2)
    hoops(c, r, h, ink.gold); skinTop(c, r, h, ink.ivory, dye('#ffcf86', {r: .6}))
    band(c, r + .98, h / 2 - .1, .2, ink.navy); band(c, r + .98, -h / 2 - .1, .2, ink.navy)
    lugs(c, 9, r, h, {rod: ink.butter, lug: dye('#f07a3c', {r: .4})})
    badge(c, r, 0, 1, () => {
      disc(c, 3.6, ink.navy, ink.gold)
      c.at(c.pose(-.25, 0, .35, 0, 0, .25), () => crescent(c, 2.9, {paint: ink.butter, skin: B, flat: .5}))
      c.at(c.pose(1.25, .5, .42, 0, 0, .1), () => star(c, 1.15, {paint: ink.gold, skin: B}))
    }, .75)
    return {r, h}
  }
}
export function drum(c, s, id = 'drum-moon') {
  const P = s.drumAt || [4.4, 30.4, 12.8]
  s.put('prop', ...P)
  const make = shells[id] || shells['drum-moon']
  let d
  c.at(c.pose(...P, s.drumPitch ?? .1, 0, s.drumRoll ?? -.17), () => { d = make(c) })
  // Centre and facing of the head, in the rest pose, for the sticks to find.
  const m = c.pose(...P, s.drumPitch ?? .1, 0, s.drumRoll ?? -.17).elements
  s.drumHead = {p: [P[0] + m[4] * d.h / 2, P[1] + m[5] * d.h / 2, P[2] + m[6] * d.h / 2], n: [m[4], m[5], m[6]], x: [m[0], m[1], m[2]], z: [m[8], m[9], m[10]], r: d.r}
}
export {shells}

// Sticks sit in the fist: thumb side forward, a little along the forearm.
export function sticks(c, s, o = {}) {
  s.stick = []
  for (const [d, i, n] of sides) {
    const W = s.at('hand' + n), D = s.armDir[i], fr = s.armRest[i], Z = [fr[6], fr[7], fr[8]], X = [fr[0], fr[1], fr[2]]
    const inward = X[0] * d < 0 ? X : mul(X, -1)
    const grip = add(add(W, D, 2.9), inward, 1.0), dir = unit(add(mul(Z, .86), D, .5)), L = o.len ?? 11.8
    const a = add(grip, dir, -3.2), b = add(grip, dir, L)
    s.put('stick' + n, ...grip)
    c.tube([a, add(grip, dir, 4), b], t => .48 - .16 * t, {nv: 8, nu: 8, paint: o.paint || dye('#ffc66a', {r: .42}), skin: J['stick' + n]})
    c.blob(...b, .95, .95, .95, {nu: 12, nv: 8, paint: o.tip || ink.ivory, skin: J['stick' + n]})
    s.stick[i] = {grip, dir, tip: b, L}
  }
}
