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
  },

  // The ferry from the quay: a cream hull, dark water and four warm windows.
  'drum-windows'(c) {
    const r = 9.1, h = 10.6, hull = dye('#fff0cf', {r: .5}), sea = dye('#123a6a', {r: .4}), lamp = dye('#ffbe4a', {r: .4, g: .9}), red = ink.coral
    c.turn([[r, -h / 2], [r, -2.6], [r + .02, -2.5], [r, h / 2]], {nu: 48, paint: (a, j, y) => y < -2.5 ? red : hull, skin: B})
    hoops(c, r, h, sea, .8); skinTop(c, r, h, ink.ivory, hull)
    for (const y of [-2.6, 4]) band(c, r + .2, y, .3, ink.gold)
    for (let i = 0; i < 8; i++) {               // four to each side, rounded like a saloon's
      const a = (i + .5) / 8 * tau
      c.at(c.pose(Math.sin(a) * (r + .1), .75, Math.cos(a) * (r + .1), 0, a, 0), () => {
        c.blob(0, 0, 0, 2.35, 2.5, .62, {square: 3.4, nu: 18, nv: 10, paint: sea, skin: B})
        c.blob(0, 0, .34, 1.85, 2, .55, {square: 3.4, nu: 16, nv: 9, paint: lamp, skin: B})
        c.tube([[0, -1.9, .95], [0, 1.9, .95]], .17, {nv: 1, nu: 5, paint: sea, skin: B}); c.tube([[-1.8, .2, .95], [1.8, .2, .95]], .17, {nv: 1, nu: 5, paint: sea, skin: B})
      })
    }
    for (let i = 0, N = c.q(14, 8); i < N; i++) { const a = i / N * tau; c.at(c.pose(Math.sin(a) * (r + .05), -3.75, Math.cos(a) * (r + .05), 0, a, 0), () => c.blob(0, 0, 0, 1.5, .42, .34, {nu: 8, nv: 5, paint: i % 2 ? ink.mint : hull, skin: B})) }
    return {r, h}
  },

  // Staves, iron hoops and a fish branded on the front.
  'drum-barrel'(c) {
    const r = 8.6, h = 13, oak = [dye('#b8743c', {r: .7}), dye('#a4602f', {r: .72}), dye('#c98748', {r: .7})], iron = dye('#4a5480', {r: .35, m: .6}), brand = dye('#4a2430', {r: .8})
    const belly = y => r + 2 * (1 - (2 * y / h) ** 2), n = 18
    c.turn(Array.from({length: 11}, (_, i) => { const y = mix(-h / 2, h / 2, i / 10); return [belly(y), y] }), {nu: 72, wave: a => { const x = (a / tau * n) % 1; return x < .12 || x > .88 ? -.018 : .004 }, paint: a => oak[Math.floor(a / tau * n) * 7 % 3], skin: B})
    for (const y of [-5.4, -2.6, 2.6, 5.4]) c.turn([[belly(y - .7) + .1, y - .75], [belly(y - .7) + .5, y - .6], [belly(y + .7) + .5, y + .6], [belly(y + .7) + .1, y + .75]], {nu: 40, paint: iron, skin: B})
    skinTop(c, r, h, dye('#ffe9c8', {r: .7}), oak[0])
    c.ring(r + .1, .85, {y: h / 2 - .1, nv: 46, nu: 8, paint: dye('#eccf94', {r: .9}), skin: B}); c.ring(r - .2, .7, {y: -h / 2 + .2, nv: 40, nu: 7, paint: oak[1], skin: B})
    for (let i = 0, N = c.q(12, 7); i < N; i++) { const a = i / N * tau; c.blob(Math.sin(a) * (r + .7), h / 2 - 1.5, Math.cos(a) * (r + .7), .62, .62, .62, {nu: 8, nv: 6, paint: ink.gold, skin: B}) }
    c.at(c.pose(0, 0, belly(0) + .1), () => {
      c.blob(-.5, 0, 0, 3.4, 1.55, .5, {nu: 16, nv: 9, paint: brand, skin: B}); c.tube([[2.2, 0, 0], [3.6, 1, 0], [4.6, 2, 0]], t => .5 + .9 * t, {nv: 5, nu: 6, flat: .3, face: () => [0, 0, 1], paint: brand, skin: B}); c.tube([[2.2, 0, 0], [3.6, -1, 0], [4.6, -2, 0]], t => .5 + .9 * t, {nv: 5, nu: 6, flat: .3, face: () => [0, 0, 1], paint: brand, skin: B})
      c.blob(-2.5, .4, .5, .36, .36, .2, {nu: 7, nv: 5, paint: ink.ivory, skin: B})
    })
    return {r, h}
  },

  // Twice as deep, roped end to end with leather ears.
  'drum-field'(c) {
    const r = 8.1, h = 17.5, red = dye('#e0442f', {r: .34}), navy = dye('#22357e', {r: .4}), rope = dye('#fff0cf', {r: .85}), hide = dye('#b8622e', {r: .6})
    c.turn([[r, -h / 2], [r, -3.4], [r + .01, -3.3], [r + .01, 3.3], [r, 3.4], [r, h / 2]], {nu: 44, paint: (a, j, y) => Math.abs(y) < 3.3 ? navy : red, skin: B})
    hoops(c, r, h, ink.gold); skinTop(c, r, h, ink.ivory, dye('#ffcf86', {r: .6}))
    for (const y of [-3.4, 3.4]) band(c, r + .15, y, .36, ink.gold)
    cords(c, 9, r, h, rope, .34)
    for (let i = 0; i < 9; i++) { const a = (i * 2 + .5) / 18 * tau, y = 1.6; c.at(c.pose(Math.sin(a) * (r + .55), y, Math.cos(a) * (r + .55), 0, a, 0), () => c.blob(0, 0, 0, 1, 1.5, .5, {square: 2.6, nu: 10, nv: 7, paint: hide, skin: B})) }
    c.at(c.pose(0, 0, r + .5), () => { c.blob(0, 0, 0, 2.9, 2.9, .5, {nu: 20, nv: 8, paint: ink.gold, skin: B}); c.at(c.pose(0, 0, .45), () => star(c, 2.5, {paint: red, skin: B, waist: .44})) })
    return {r, h}
  },

  // A platform clock laid on its side: the face is what the street sees.
  'drum-clock'(c) {
    const r = 9.3, h = 9.6, green = dye('#0f5a52', {r: .3}), face = dye('#fff6dc', {r: .4, g: .35}), black = ink.night, brass = ink.brass
    c.turn([[r - .4, -h / 2], [r, -h / 2 + 1], [r, h / 2 - 1], [r - .4, h / 2]], {nu: 44, paint: green, skin: B})
    hoops(c, r, h, brass); skinTop(c, r, h, ink.ivory, brass)
    for (let i = 0; i < 12; i++) { const a = i / 12 * tau; if (Math.cos(a) < .62) c.tube([[Math.sin(a) * (r + .1), -h / 2 + 1, Math.cos(a) * (r + .1)], [Math.sin(a) * (r + .1), h / 2 - 1, Math.cos(a) * (r + .1)]], .5, {nv: 2, nu: 7, paint: brass, skin: B}) }
    for (const [a, size] of [[0, 1], [Math.PI * .62, .74], [-Math.PI * .62, .74]]) c.at(c.pose(Math.sin(a) * (r + .4), 0, Math.cos(a) * (r + .4), 0, a, 0, size), () => {
      c.at(c.pose(0, 0, 0, Math.PI / 2), () => c.turn([[1e-3, .9], [4.9, .85], [5, .8], [5.1, 1.3], [5.9, 1.2], [6.1, .3], [5.9, -1.4]], {nu: 36, paint: (q, j) => j < 2 ? face : brass, skin: B}))
      for (let i = 0; i < 12; i++) { const q = i / 12 * tau, l = i % 3 ? .55 : 1.1; c.tube([[Math.sin(q) * 4.4, Math.cos(q) * 4.4, .98], [Math.sin(q) * (4.4 - l), Math.cos(q) * (4.4 - l), .98]], i % 3 ? .2 : .32, {nv: 1, nu: 5, paint: black, skin: B}) }
      c.tube([[0, -.7, 1.15], [-1.7, 2, 1.15]], .36, {nv: 2, nu: 6, flat: .5, paint: black, skin: B}); c.tube([[0, -.9, 1.3], [2.1, 3.2, 1.3]], [.34, .16], {nv: 2, nu: 6, flat: .5, paint: ink.coral, skin: B}); c.blob(0, 0, 1.3, .6, .6, .35, {nu: 10, nv: 6, paint: brass, skin: B})
    })
    // Two alarm bells ride on the hoop, out of reach of the sticks.
    for (const d of [1, -1]) c.at(c.pose(d * 3.6, h / 2 + .2, r + 1.5, .5, 0, -d * .35), () => { c.turn([[1e-3, 2.1], [1.3, 1.8], [2.1, .7], [2.3, -.2]], {nu: 18, paint: brass, skin: B}); c.blob(0, 2.3, 0, .45, .45, .45, {nu: 7, nv: 5, paint: ink.coral, skin: B}) })
    return {r, h}
  },

  // Wide, shallow copper with a rolled lip and two ring handles.
  'drum-tub'(c) {
    const r = 10.2, h = 8.2, copper = dye('#e8743a', {r: .2, m: .78}), pale = dye('#ffb27a', {r: .22, m: .7}), suds = dye('#f4fdff', {r: .3}), zinc = ink.silver
    c.turn([[r * .78, -h / 2], [r * .86, -h / 2 + .5], [r * .95, -.6], [r * .955, -.5], [r, h / 2 - .4]], {nu: 56, wave: (a, y) => y < -.5 ? .018 * Math.cos(a * 22) : 0, paint: copper, skin: B})
    c.ring(r + .1, .85, {y: h / 2 - .2, nv: 50, nu: 8, paint: pale, skin: B}); c.ring(r * .94, .4, {y: -.5, nv: 44, nu: 6, paint: pale, skin: B}); c.ring(r * .8, .5, {y: -h / 2 + .3, nv: 40, nu: 6, paint: pale, skin: B})
    c.turn([[1e-3, h / 2 + .16], [r * .7, h / 2 + .16], [r * .95, h / 2 + .1], [r, h / 2 - .3]], {nu: 36, paint: ink.ivory, skin: B}); c.turn([[1e-3, -h / 2], [r * .78, -h / 2]], {nu: 24, paint: copper, skin: B})
    for (const d of [1, -1]) { c.blob(d * (r + .1), .9, 0, .9, 1.3, 1.8, {square: 3, nu: 10, nv: 7, paint: zinc, skin: B}); c.at(c.pose(d * (r + 1.2), -.9, 0, 0, Math.PI / 2, 0), () => c.tube(Array.from({length: 10}, (_, i) => [Math.sin(i / 10 * tau) * 2, Math.cos(i / 10 * tau) * 2, 0]), .45, {closed: true, nv: 22, nu: 6, paint: zinc, skin: B})) }
    // Suds over the front lip, and a peg that came along.
    for (const [a, y, s] of [[-.62, .2, 1.7], [-.42, -.8, 2.1], [-.16, .1, 2], [.1, -1.2, 1.6], [-.3, -2.4, 1.3], [.3, .3, 1.5], [-.8, 1, 1.2], [.02, -3.2, .9]]) c.blob(Math.sin(a) * (r + .5), h / 2 - .8 + y, Math.cos(a) * (r + .5), s, s, s * .8, {nu: 12, nv: 8, paint: suds, skin: B})
    c.at(c.pose(Math.sin(.72) * (r + .9), h / 2 - .6, Math.cos(.72) * (r + .9), 0, .72, .1), () => { for (const x of [-.5, .5]) c.tube([[x * .6, 2, 0], [x, -2.4, 0]], .5, {nv: 2, nu: 6, paint: dye('#ffd79a', {r: .7}), skin: B}) })
    return {r, h}
  },

  // Paper panels on a bamboo frame, with the lamp burning inside.
  'drum-lantern'(c) {
    const r = 8.5, h = 12.4, paper = dye('#ff8a3a', {r: .8, g: .85}), warm = dye('#ffc65a', {r: .8, g: 1}), frame = dye('#3a1f4a', {r: .5}), n = 8
    const swell = y => r + 1.7 * Math.cos(y / h * Math.PI * .92)
    c.turn(Array.from({length: 13}, (_, i) => { const y = mix(-h / 2, h / 2, i / 12); return [swell(y) + (i % 2 ? .22 : -.1), y] }), {nu: 48, paint: (a, j) => Math.abs(j - 5.5) < 3 ? warm : paper, skin: B})
    for (let i = 0; i < n; i++) { const a = (i + .5) / n * tau; c.tube([-.5, -.25, 0, .25, .5].map(t => [Math.sin(a) * (swell(t * h) + .35), t * h, Math.cos(a) * (swell(t * h) + .35)]), .34, {nv: 9, nu: 6, paint: frame, skin: B}) }
    hoops(c, r, h, frame); skinTop(c, r, h, dye('#fff3d6', {r: .8, g: .35}), frame)
    for (const y of [h / 2 - .1, -h / 2 - .1]) band(c, r + 1, y, .24, ink.gold)
    c.at(c.pose(0, .2, swell(0) + .3), () => { c.at(c.pose(0, 0, 0, 0, 0, .3), () => crescent(c, 3.6, {paint: frame, skin: B, flat: .3})) })
    // Three tassels from the lower hoop.
    for (const a of [-.9, 0, .9]) { const x = Math.sin(a) * (r + .6), z = Math.cos(a) * (r + .6), y = -h / 2 - .4; c.blob(x, y - .8, z, .7, .7, .7, {nu: 9, nv: 6, paint: ink.gold, skin: B}); c.tube([[x, y - 1.2, z], [x, y - 4.4, z]], [.6, 1], {nv: 3, nu: 8, paint: ink.coral, skin: B}) }
    return {r, h}
  },

  // A scallop closed round a drum, fluted like the stage it is named after.
  'drum-tide'(c) {
    const r = 8.9, h = 10.8, shell = [dye('#ff9a8a', {r: .28}), dye('#ffe0d0', {r: .26})], teal = dye('#128a92', {r: .3}), pearl = dye('#fff4f4', {r: .1}), n = 14
    const flare = y => r + .2 + 2.6 * ease(h / 2, -h / 2, y) ** 1.6
    c.turn(Array.from({length: 9}, (_, i) => { const y = mix(-h / 2 - 1.2, h / 2 - .6, i / 8); return [flare(y), y] }), {nu: n * 6, wave: (a, y) => .075 * Math.abs(Math.sin(a * n / 2)) * ease(h / 2, -h / 2, y) , lift: (a, q, y) => y < -h / 2 + 1 ? .9 * (1 - Math.abs(Math.sin(a * n / 2))) : 0, paint: (a) => shell[Math.abs(Math.sin(a * n / 2)) > .55 ? 1 : 0], skin: B})
    c.turn([[1e-3, -h / 2 + .4], [r + 1.8, -h / 2 + .2]], {nu: 30, paint: teal, skin: B})
    c.turn([[r + .05, h / 2 - 1.2], [r + 1, h / 2 - 1], [r + 1.2, h / 2 - .2], [r + .6, h / 2 + .7], [r - .2, h / 2 + .6]], {nu: 44, paint: teal, skin: B}); skinTop(c, r, h, pearl, teal)
    for (let i = 0, N = c.q(20, 10); i < N; i++) { const a = i / N * tau; c.blob(Math.sin(a) * (r + 1.3), h / 2 - .9, Math.cos(a) * (r + 1.3), .85, .85, .85, {nu: 8, nv: 6, paint: pearl, skin: B}) }
    c.at(c.pose(0, -.4, flare(0) + 1), () => { c.blob(0, 0, 0, 2.2, 2.2, 1.7, {nu: 18, nv: 12, paint: pearl, skin: B}); c.at(c.pose(0, 0, -.2, Math.PI / 2), () => c.ring(2.4, .5, {nv: 26, paint: ink.gold, skin: B})) })
    for (const d of [1, -1]) c.at(c.pose(Math.sin(d * .62) * (flare(-.4) + .8), -.4, Math.cos(d * .62) * (flare(-.4) + .8), 0, d * .62, 0), () => star(c, 2, {paint: ink.gold, skin: B, waist: .46}))
    return {r, h}
  }
}
export function drum(c, s, id = 'drum-moon') {
  const P = s.drumAt || [4.4, 30.4, 12.8]
  s.put('prop', ...P)
  const make = shells[id]
  if (!make) throw new Error('No such drum: ' + id)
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
