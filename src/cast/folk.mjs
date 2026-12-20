// The people of Bellwater. Everyone is one body plan, one garment, a head and
// the thing you know them by. Meshes are light: ninety of them dance at once.
import {plan, J} from './rig.mjs'
import {ink, head, neck, mass} from './face.mjs'
import {dye, torso, bust, sleeves, plume, wearHat, visor, crescent, sides, button} from './wear.mjs'
import {paint, blend, ball, egg, pill, join, clamp, mix, ease, add, sub, mul, unit, tau} from './clay.mjs'

const skins = ['#f3c7a0', '#e8ad7f', '#c98558', '#a4623f', '#7d4532', '#5f3226']
const hairs = {black: '#1c1534', brown: '#4a2430', red: '#b5482e', fair: '#e8bb6c', grey: '#cfc8e4', white: '#f4eefa'}
const c1 = (hex, o) => dye(hex, {r: .78, ...o})
const own = hex => dye(hex, {r: .82, dye: 1})      // takes each person's own colour

// Arms, legs and hands in one go. Simple shapes, few rings.
function limbs(c, s, o) {
  const skin = paint(o.skin, {r: .5, skin: 1}), U = s.upper, F = s.fore, bare = o.bare ?? 0
  const r = o.arm ?? 3
  const cut = bare ? U * (1.6 - bare) : U + F - .3
  sleeves(c, s, [[-1, cut, r + .25, (o.cuff ?? r * .86), o.sleeve, {step: 3.2}]])
  if (o.trim) sleeves(c, s, [[cut - 1.5, cut + .2, (o.cuff ?? r * .86) + .3, (o.cuff ?? r * .86) + .35, o.trim, {step: 3}]])
  for (const [d, i, n] of sides) {
    const A = s.at('arm' + n), D = s.armDir[i], W = s.at('hand' + n), fr = s.armRest[i], Z = fr.slice(6, 9)
    if (bare) c.loft(add(A, D, cut - 1), add(W, D, .8), [[0, 2.1], [.5, 1.9], [1, 1.5]], {nu: 12, nv: 5, paint: skin, skin: p => { const t = ease(U - 2, U + 2, (p[0] - A[0]) * D[0] + (p[1] - A[1]) * D[1] + (p[2] - A[2]) * D[2]); return [[J['arm' + n], 1 - t], [J['fore' + n], t]] }})
    const tone = o.glove || skin, at = (a, z) => add(add(W, D, a), Z, z)
    c.nets(join(.9, pill(at(-.3, 0), at(2.6, 0), 1.7, 2.05), pill(at(1, 1.1), at(2.4, 2.9), .95, .85)), sub(W, [4, 6.4, 3.6]), add(W, [4, 2.6, 4.6]), 1.15, {paint: tone, skin: J['hand' + n]})
  }
  if (o.legs) for (const [d, , n] of sides) {
    const x = d * s.hipX, top = s.hip + 1, end = o.legEnd ?? s.ankle + .4, w = o.leg ?? 3.5
    c.loft([x, top, 0], [x, end, 0], [[0, w * 1.08], [.25, w], [.55, w * .82], [1, o.hem ?? w * .84]], {nu: 12, nv: 7, paint: typeof o.legs === 'function' ? o.legs : () => o.legs, skin: p => { const t = ease(s.knee + 3, s.knee - 3, p[1]), h = ease(s.hip - 4, s.hip + 1, p[1]); return t > 0 ? [[J['leg' + n], 1 - t], [J['shin' + n], t]] : [[J.hips, h * .6], [J['leg' + n], 1 - h * .6]] }})
  }
  if (o.shin) for (const [d, , n] of sides) c.loft([d * s.hipX, s.knee - 1, .1], [d * s.hipX, 2.6, 0], [[0, 2.5], [.5, 2.2], [1, 1.7]], {nu: 10, nv: 4, paint: o.shin === true ? skin : o.shin, skin: J['shin' + n]})
  shoes(c, s, o)
}
function shoes(c, s, o) {
  const k = o.shoeSize ?? 1, high = o.boot ?? 0
  for (const [d, , n] of sides) {
    const X = d * s.hipX, f = J['foot' + n], at = (z, y, x = 0) => [X + x + d * z * .12, y, z]
    const parts = [pill(at(-1.2, 2.2 * k), at(1.4, 2.1 * k), 2.1 * k), pill(at(1.2, 1.9 * k), at(4.4, 1.8 * k), 2 * k, 2.35 * k)]
    if (high) parts.push(pill(at(-.3, 2.6), at(-.1, high), 2.2 * k, 2.6 * k))
    const body = join(1.6, ...parts)
    c.nets(p => Math.max(body(p), .1 - p[1], high ? p[1] - high : -99), [X - 4.6 * k, -.6, -4.6 * k], [X + 4.6 * k, Math.max(5.2, high + .8), 8 * k], 1.35 * k, {paint: p => p[1] < 1.05 ? o.sole || ink.night : o.shoe, skin: high ? p => { const t = ease(3.6, 6.4, p[1]); return [[f, 1 - t], [J['shin' + n], t]] } : f})
    if (o.pom) c.blob(X + d * .5, 3.9 * k, 4 * k, 1.3, 1.2, 1.3, {paint: o.pom, skin: f, nu: 9, nv: 6})
  }
}
// One piece from collar to hem: nightshirts, gowns, coats, aprons.
function gown(c, s, rows, o) {
  const y1 = rows[0][0], y0 = rows[rows.length - 1][0], L = y1 - y0, folds = o.folds ?? 0
  const skin = p => {
    const y = p[1]
    if (y > s.waist + 3) return J.chest
    if (y > s.hip) { const t = ease(s.waist - 3, s.waist + 3, y); return [[J.hips, 1 - t], [J.chest, t]] }
    const t = clamp((s.hip - y) / (s.hip - y0 + .01)), side = clamp(Math.abs(p[0]) / 5), lead = .62 * t * (.35 + .65 * side), k = p[0] >= 0
    const low = y < s.knee ? ease(s.knee, s.knee - 10, y) * .55 : 0
    return [[J.hips, Math.max(0, 1 - lead - t * .3)], [J.skirt, t * .3], [k ? J.legL : J.legR, lead * (1 - low)], [k ? J.shinL : J.shinR, lead * low]]
  }
  c.loft([0, y0, 0], [0, y1, 0], rows.slice().reverse().map(r => [(r[0] - y0) / L, ...r.slice(1)]), {
    nu: o.nu ?? 26, nv: o.nv ?? 16, knots: true, round: .3, fold: folds ? (a, t) => (o.deep ?? .05) * Math.sin(a * folds) * ease(.55, 0, t) : null,
    hem: o.hem, paint: typeof o.paint === 'function' ? (a, t) => o.paint(a, y0 + t * L, t) : o.paint, skin})
  return {on: c.on, at: (a, y, l) => c.on(a, clamp((y - y0) / L), l), skin}
}
const shape = (s, hem, o = {}) => {           // a loose outline over the plan
  const w = o.w ?? 1, d = o.d ?? 1, S = s.shoulder
  const r = [[S + 2, 3.5, 3.2, 0, -.2], [S + .8, 5.6 * w, 4 * d], [S - 1.2, 7.2 * w, 4.7 * d, 0, 0, 2.2], [S - 5, 6.7 * w, 5.3 * d, 0, .3], [s.waist, (o.waist ?? 5.9) * w, (o.belly ?? 5.1) * d, 0, .2], [s.hip - 1, (o.hip ?? 6.9) * w, (o.seat ?? 5.9) * d]]
  if (hem < s.hip - 3) r.push([mix(s.hip, hem, .55), (o.mid ?? 7.4) * w, (o.mid ?? 7.4) * .9 * d], [hem, (o.foot ?? 8.4) * w, (o.foot ?? 8.4) * .92 * d])
  else if (hem < s.hip - 1) r.push([hem, (o.foot ?? 7) * w, (o.foot ?? 7) * .88 * d])
  return r
}
const hair = (tone, list, skin = J.head) => (c, s) => { const k = s.headR / 9; mass(c, list.map(b => [b[0] * k, s.head + b[1] * k, ...b.slice(2).map(v => v * k)]), 1.6 * k, 1.15 * k, paint(tone, {r: .6}), skin) }
const cropped = [[0, 2.2, -1.6, 8.9, 7.7, 8.2]]
const locks = {
  bed: t => hair(t, [[0, 3, -1.6, 8.9, 7.5, 8.1], [-3, 10.4, 1, 2.6], [2, 11, -1, 2.8], [5.5, 9.4, -2, 2.4], [-6.4, 7.8, -2.6, 2.4], [0, 9.6, 4, 2.6], [3.4, 8.6, 4.6, 2.1]]),
  short: t => hair(t, cropped),
  bun: t => hair(t, [[0, 2.6, -1.4, 9, 7.6, 8.3], [0, 9.4, -5.6, 3.9]]),
  bob: t => hair(t, [[0, 2.4, -1.6, 9.2, 7.8, 8.4], [7.4, -3, -1.6, 2.6, 4.6, 4.4], [-7.4, -3, -1.6, 2.6, 4.6, 4.4], [0, -3, -6.4, 6.4, 4.8, 3.2]]),
  long: t => hair(t, [[0, 2.4, -1.6, 9.2, 7.8, 8.4], [0, -6, -7, 6.6, 8.4, 3.2], [7, -4, -2.6, 2.4, 5.4, 3.6], [-7, -4, -2.6, 2.4, 5.4, 3.6]]),
  tails: t => hair(t, [[0, 2.6, -1.4, 9, 7.6, 8.3], [9.6, -1, -2.6, 2.7], [10.8, -5, -2.4, 2.2], [-9.6, -1, -2.6, 2.7], [-10.8, -5, -2.4, 2.2]]),
  fringe: t => hair(t, [[8.2, -.6, -2, 1.7, 3.8, 3.6], [-8.2, -.6, -2, 1.7, 3.8, 3.6], [0, -1.6, -7.6, 6.4, 4.2, 2]]),
  curlers: t => (c, s) => {
    hair(t, [[0, 2.4, -1.4, 8.9, 7.6, 8.2]])(c, s)
    const k = s.headR / 9, pink = [c1('#ff9a8c'), c1('#8fe3cf')]
    for (const [x, y, z, r] of [[-4.6, 9.2, 2.6, 0], [0, 10.6, 2.8, 1], [4.6, 9.2, 2.6, 0], [-7.4, 6.4, -1.4, 1], [7.4, 6.4, -1.4, 1], [0, 10.2, -3.6, 0], [-5.6, 7.6, -5.6, 1], [5.6, 7.6, -5.6, 1]])
      c.tube([[(x - 2) * k, s.head + y * k, z * k], [(x + 2) * k, s.head + y * k, z * k]], 1.9 * k, {nv: 2, nu: 9, paint: pink[r], skin: J.head})
  },
  beard: t => (c, s) => { const k = s.headR / 9; mass(c, [[0, -8.4, 4.4, 5, 3.4, 3.4], [5, -5.6, 3.2, 2.5, 3.2, 3], [-5, -5.6, 3.2, 2.5, 3.2, 3], [0, -11, 4.2, 3.4, 2.4, 2.6]].map(b => [b[0] * k, s.head + b[1] * k, ...b.slice(2).map(v => v * k)]), 2 * k, 1.1 * k, paint(t, {r: .75}), J.head) },
  tash: (t, w = 1) => (c, s, f) => { const k = s.headR / 9; for (const [d] of sides) c.tube([[.2, -3.5], [1.9, -3.4], [3.8, -4.1], [4.9, -3.1]].map(([x, y]) => f.on(d * x * k * w, s.head + y * k, .55)), q => 1 * k * (1 - .7 * q) + .1, {nv: 6, nu: 6, paint: paint(t, {r: .7}), skin: J.head}) }
}
// A soft cap that falls over with a pompom: the uniform of the sleeping city.
const nightcap = (tone, pom = ink.ivory, stripe) => (c, s) => wearHat(c, s, {y: 4.6, z: -.8, pitch: -.1}, () => {
  c.turn([[8.8, -.8], [9.6, 0], [9.5, 1.6], [8.9, 1.9]], {nu: 22, paint: pom, skin: J.hat})
  const path = [[0, 1.4, 0], [1, 6.6, -1], [4.4, 10, -3], [8.6, 9, -5.6], [11.4, 4.2, -7], [12, -1, -7.4]]
  c.tube(path, t => 8.7 * (1 - t) ** .8 + .5, {nv: 12, nu: 14, paint: stripe ? t => Math.floor(t * 9) % 2 ? stripe : tone : tone, skin: p => { const q = ease(3, 10, p[0] / (s.headR / 9)); return [[J.plumeA, 1 - q], [J.plumeB, q]] }})
  c.blob(12, -2, -7.4, 2.3, 2.3, 2.3, {paint: pom, skin: J.plumeB, nu: 12, nv: 8})
  const k = s.headR / 9, y = s.head + 4.6 * k
  s.put('plumeA', 0, y, 0); s.put('plumeB', 6 * k, y + 9 * k, -4 * k)
})
const flatcap = tone => (c, s) => wearHat(c, s, {y: 4.4, z: -.2, pitch: .04}, () => {
  c.turn([[8.7, -.8], [9.3, .4], [10.6, 2.6], [10.4, 4.4], [7.4, 6], [1e-3, 6.4]], {nu: 24, smooth: 8, sz: 1.05, lift: (a, r) => r > 3 ? -.6 * Math.cos(a) * (r / 10) : 0, paint: tone, skin: J.hat})
  visor(c, 8.9, 4.2, {y: -.2, drop: 1.6, paint: tone, angle: 1})
})
const kepi = (tone, band, badge) => (c, s) => wearHat(c, s, {y: 4.8, z: -.4, pitch: -.06}, () => {
  c.turn([[8.7, -1], [9, 0], [8.9, 2.2], [8.7, 2.3], [9, 6.4], [8.4, 7.2], [1e-3, 7]], {nu: 24, paint: (a, j) => j < 2 ? band : tone, skin: J.hat})
  visor(c, 8.7, 4.4, {y: -.6, drop: 1.8, paint: ink.patent, angle: 1.05})
  if (badge) c.blob(0, 4.4, 9, 1.7, 1.7, .6, {paint: badge, skin: J.hat, nu: 10, nv: 6})
})
const brim = (tone, o = {}) => (c, s) => wearHat(c, s, {y: o.y ?? 4.8, z: o.z ?? -.4, pitch: o.pitch ?? 0, roll: o.roll ?? 0}, () => {
  const h = o.h ?? 6, r = o.r ?? 8.5, t = o.t ?? 8.3, w = o.w ?? 13
  c.turn([[r, -.3], [r + .1, 1.8], [r + .1, 1.9], [t, h - .8], [t - 1, h], [1e-3, h + (o.dome ?? .4)]], {nu: 24, paint: (a, j) => j < 1 ? o.band || tone : tone, skin: J.hat})
  c.turn([[r - .6, -.4], [w, o.droop ?? .4], [w + .2, (o.droop ?? .4) + .5], [w - 1, (o.droop ?? .4) + .7], [r, .5]], {nu: 26, lift: o.lift, paint: tone, skin: J.hat})
})
const scarfRing = tone => (c, s) => c.ring(4.3, 1.5, {y: s.shoulder + 1.8, lift: a => -.8 * Math.cos(a), nv: 18, nu: 7, paint: tone, skin: J.chest})
const specs = tone => (c, s) => {
  const k = s.headR / 9, z = s.eye.z + s.eye.r + .4 * k
  for (const [d] of sides) c.at(c.pose(d * 3.5 * k, s.eye.y, z, 0, d * .18, 0), () => c.tube(Array.from({length: 12}, (_, i) => [Math.sin(i / 12 * tau) * 3 * k, Math.cos(i / 12 * tau) * 3 * k, 0]), .38 * k, {closed: true, nv: 16, nu: 5, paint: tone, skin: J.head}))
}
const bag = (tone, d = -1) => (c, s) => {
  c.blob(d * 8.4, s.hip - 2, 1, 2.4, 4, 4.4, {square: 4, paint: tone, skin: J.hips, nu: 12, nv: 8})
  c.tube([[d * 7.4, s.hip + 1, 2.4], [0, s.waist + 5.6, 6.6], [-d * 5.4, s.shoulder + 1.6, 2], [-d * 4, s.shoulder - 2, -4.8], [d * 7.4, s.hip + 1, -1.6]], .62, {nv: 14, nu: 5, flat: .5, paint: tone, skin: p => { const t = ease(s.waist - 3, s.waist + 3, p[1]); return [[J.hips, 1 - t], [J.chest, t]] }})
}
const apronFront = (tone, o = {}) => (c, s, f, g) => {
  c.cloth(10, 10, (u, v) => { const y = mix(s.shoulder - 3.5, o.to ?? s.knee, v), w = v < .3 ? .55 : .95; return g.at((u - .5) * 2 * w, y, .45) }, .35, {paint: o.ink || tone, flip: true, skin: p => g.skin(p), bead: .25})
  c.tube(Array.from({length: 10}, (_, i) => g.at(i / 10 * tau, s.waist - 1, .5)), .7, {closed: true, nv: 22, nu: 5, flat: .4, face: (t, p) => [p[0], 0, p[2]], paint: tone, skin: p => g.skin(p)})
}

// --- props held in the left fist, modelled around the grip ------------------------
export const lanterns = {
  'lantern-paper'(c) {
    c.tube([[0, .6, 0], [0, -3, 0]], .2, {nv: 1, nu: 4, paint: ink.night, skin: J.extra})
    c.turn([[1.2, -11.4], [3.4, -10.2], [4.7, -7.2], [3.4, -4.2], [1.2, -3]], {nu: 16, smooth: 9, wave: (a, y) => .02 * Math.sin(y * 7), paint: dye('#ffb04a', {r: .9, g: 1}), skin: J.extra})
    for (const y of [-3, -11.4]) c.ring(1.4, .32, {y, sides: 8, nv: 10, nu: 5, paint: ink.night, skin: J.extra})
  },
  'lantern-tin'(c) {
    c.tube([[-2, -3.4, 0], [-1.4, .2, 0], [1.4, .2, 0], [2, -3.4, 0]], .26, {nv: 8, nu: 5, paint: ink.brass, skin: J.extra})
    c.turn([[1e-3, -2.4], [1.2, -2.6], [2.9, -4.4]], {nu: 12, paint: ink.copper, skin: J.extra})
    c.turn([[2.4, -4.4], [2.4, -10]], {nu: 12, paint: a => Math.floor(a / tau * 12) % 3 ? dye('#ffd27a', {r: .5, g: 1}) : ink.copper, skin: J.extra})
    c.turn([[2.8, -10], [3, -11], [1e-3, -11.2]], {nu: 12, paint: ink.copper, skin: J.extra})
  },
  'lantern-moon'(c) {
    c.tube([[0, .6, 0], [0, -2.4, 0]], .2, {nv: 1, nu: 4, paint: ink.night, skin: J.extra})
    c.at(c.pose(0, -7.2, 0, 0, 0, .4), () => crescent(c, 5.6, {paint: dye('#ffe3a0', {r: .7, g: 1}), skin: J.extra, flat: .62}))
  },
  'lantern-boat'(c) {
    c.tube([[0, .6, 0], [0, -4, 0]], .2, {nv: 1, nu: 4, paint: ink.night, skin: J.extra})
    c.cloth(12, 4, (u, v) => { const x = (u - .5) * 13, q = 1 - (Math.abs(u - .5) * 2) ** 2; return [x, -8.6 + Math.abs(u - .5) * 5 - (1 - v) * 0, (v - .5) * 5.6 * q] }, .3, {paint: dye('#fff3d6', {r: .9, g: .4}), skin: J.extra})
    c.loft([0, -10.6, 0], [0, -7, 0], [[0, 3, .8], [1, 6, 2.6]], {nu: 12, nv: 3, paint: dye('#8fe8d4', {r: .8, g: .7}), skin: J.extra})
    c.at(c.pose(0, -4.6, 0), () => c.turn([[3.2, -2.6], [1.5, .6], [1e-3, 3]], {nu: 4, sz: .3, paint: dye('#ffd27a', {r: .8, g: 1}), skin: J.extra}))
  },
  'lantern-fish'(c) {
    c.tube([[0, .6, 0], [0, -3.6, 0]], .2, {nv: 1, nu: 4, paint: ink.night, skin: J.extra})
    c.loft([0, -7, 6.8], [0, -7, -5], [[0, .5, .7], [.2, 2, 3], [.5, 2.3, 3.5], [.85, 1, 1.4], [1, .4, .6]], {front: [0, 1, 0], nu: 12, nv: 9, paint: (a, t) => Math.floor(t * 8) % 2 ? dye('#ff9a5a', {r: .7, g: 1}) : dye('#ffd27a', {r: .7, g: 1}), skin: J.extra})
    for (const d of [1, -1]) c.tube([[0, -7, -4.6], [0, -7 + d * 1.8, -6.6], [0, -7 + d * 3.8, -8.6]], t => .7 + 1 * t, {nv: 4, nu: 6, flat: .3, face: () => [1, 0, 0], paint: dye('#f4703f', {r: .7, g: .8}), skin: J.extra})
  }
}
const held = {
  lantern: c => lanterns['lantern-tin'](c),
  candle(c) { c.turn([[1e-3, -1.6], [3, -1.4], [3.4, -.6], [2.4, -.9], [1.1, -.8]], {nu: 14, paint: ink.brass, skin: J.extra}); c.tube([[0, -1, 0], [0, 4, 0]], .85, {nv: 2, nu: 8, paint: ink.ivory, skin: J.extra}); c.blob(0, 6, 0, .75, 1.7, .75, {paint: dye('#ffb44d', {g: 1}), skin: J.extra, nu: 8, nv: 6}) },
  pole(c) { c.tube([[0, -34, 0], [0, 44, 0]], .62, {nv: 2, nu: 6, paint: c1('#7a3f34'), skin: J.extra}); c.tube([[0, 42, 0], [0, 47, 0], [2.6, 48, 0], [3, 45.6, 0]], .5, {nv: 6, nu: 5, paint: ink.brass, skin: J.extra}); c.blob(0, 49.4, 0, 1.2, 2, 1.2, {paint: dye('#ffb44d', {g: 1}), skin: J.extra, nu: 8, nv: 6}) },
  rod(c) { c.tube([[0, -8, -2], [0, 20, 5], [0, 44, 14], [0, 58, 25]], t => .62 - .46 * t, {nv: 10, nu: 5, paint: c1('#c98a4a'), skin: J.extra}); c.tube([[0, 58, 25], [0, 20, 30], [0, -34, 31]], .1, {nv: 4, nu: 3, paint: ink.ivory, skin: J.extra}) },
  umbrella(c) { c.tube([[0, -5, 0], [0, 27, 0]], .45, {nv: 1, nu: 5, paint: ink.night, skin: J.extra}); c.turn([[17.5, 19], [15.6, 22.6], [10, 26], [1e-3, 28]], {nu: 24, smooth: 6, wave: (a, y) => .05 * Math.cos(a * 8) * (y < 22 ? 1 : 0), paint: a => Math.floor(a / tau * 8) % 2 ? c1('#f4523f') : c1('#ffe9b1'), skin: J.extra}); c.turn([[17.3, 18.8], [15.2, 22], [9.6, 25.2], [1e-3, 27]], {nu: 24, smooth: 5, paint: ink.wine, skin: J.extra}) },
  teddy(c) { const t = c1('#c98a4a'); mass(c, [[0, -3, 0, 2.2, 2.6, 2], [0, .8, .4, 2, 1.9, 1.9], [1.5, 2.4, 0, .8], [-1.5, 2.4, 0, .8], [2.2, -2, .6, .9], [-2.2, -2, .6, .9], [1.2, -5.4, .8, 1.1], [-1.2, -5.4, .8, 1.1]], .7, .95, t, J.extra) },
  ledger(c) { c.at(c.pose(0, 1, 0, .35, 0, 0), () => { c.loft([0, -5.4, 0], [0, 5.4, 0], [[0, 4.2, 1, 0, 0, 6], [1, 4.2, 1, 0, 0, 6]], {nu: 16, nv: 1, round: .2, paint: ink.ivory, skin: J.extra}); for (const z of [1.15, -1.15]) c.loft([0, -5.8, z], [0, 5.8, z], [[0, 4.6, .26, 0, 0, 6], [1, 4.6, .26, 0, 0, 6]], {nu: 16, nv: 1, round: .2, paint: c1('#8c2443', {r: .4}), skin: J.extra}); c.tube([[1.6, 5, 0], [1.8, -8, .4]], .5, {nv: 2, nu: 5, flat: .3, paint: ink.gold, skin: J.extra}) }) },
  board(c) { c.loft([0, -4.6, 0], [0, 6, 0], [[0, 3.8, .35, 0, 0, 6], [1, 3.8, .35, 0, 0, 6]], {nu: 12, nv: 1, round: .15, paint: c1('#a86a44'), skin: J.extra}); c.loft([0, -4, .5], [0, 5, .5], [[0, 3.2, .15, 0, 0, 6], [1, 3.2, .15, 0, 0, 6]], {nu: 12, nv: 1, round: .05, paint: ink.ivory, skin: J.extra}) },
  rolling(c) { c.tube([[-6, 0, 0], [-4, 0, 0]], .6, {nv: 1, nu: 7, paint: c1('#8a4f3a'), skin: J.extra}); c.tube([[-4, 0, 0], [4, 0, 0]], 1.5, {nv: 2, nu: 9, paint: c1('#d8a06a'), skin: J.extra}); c.tube([[4, 0, 0], [6, 0, 0]], .6, {nv: 1, nu: 7, paint: c1('#8a4f3a'), skin: J.extra}) }
}

// --- the looks ---------------------------------------------------------------------
// plan, skin tone, face, garment, hair, hat, extras, what they hold, sizes and
// the colours their clothes come in.
const slim = {}, stout = {shoulderX: 8, hipX: 4.4}, tall = {hip: 34, knee: 18.4, waist: 39.5, shoulder: 50, neck: 52.5, skull: 54, head: 62, upper: 10.2, fore: 9.8}
const little = {hip: 22, knee: 12, waist: 26.5, shoulder: 34, shoulderX: 5.8, hipX: 3.3, neck: 36, skull: 37.6, head: 45.6, headR: 9.2, upper: 6.9, fore: 6.6}
const pastel = [[1, .78, .74], [.72, .92, .86], [.82, .78, 1], [1, .9, .62], [.66, .84, 1], [1, .72, .84]]
const wool = [[.96, .36, .28], [1, .72, .28], [.16, .62, .6], [.42, .3, .72], [.92, .56, .6], [.3, .4, .74], [.6, .2, .32]]
const softFace = {lash: .7, brows: {w: .42}, mouth: {w: 2.3, lipU: .5, lipD: .62}}
const stripes = (a, b, n = 2.6) => (q, y) => Math.floor(y / n) % 2 ? a : b

export const looks = {
  nightshirt: {plan: slim, skin: 0, size: .9, colours: pastel, eye: '#4a6a8a', hair: [locks.fringe(hairs.white), locks.tash(hairs.white, 1.1)], blush: .7, nose: 1.35, hat: nightcap(own('#f2f2f6'), ink.ivory, c1('#e8604c')),
    build(c, s, o) { const g = gown(c, s, shape(s, 12, {foot: 8.8, w: 1.04}), {folds: 7, paint: own('#f5f5f8')}); limbs(c, s, {...o, sleeve: own('#f5f5f8'), arm: 3.2, shin: true, shoe: c1('#e8604c'), shoeSize: 1.05}); for (let i = 0; i < 3; i++) button(c, g.at(0, s.shoulder - 1 - i * 2.6, .1), .6, ink.coral, g.skin); return g }, held: 'candle', hold: 'carry'},
  curlers: {plan: stout, skin: 1, size: .86, colours: pastel, hair: [locks.curlers(hairs.red)], lash: .8, blush: .6, lips: '#e0485a',
    build(c, s, o) { const g = gown(c, s, shape(s, 8.5, {w: 1.1, waist: 6, foot: 9.6}), {folds: 6, paint: (a, y) => Math.min(a, tau - a) < .22 ? ink.ivory : own('#f4eef2')}); limbs(c, s, {...o, sleeve: own('#f4eef2'), arm: 3.5, cuff: 3.8, trim: ink.ivory, shin: true, shoe: c1('#ff9a8c'), pom: ink.ivory}); belt(c, s, g, c1('#e8506a')); return g }},
  stripes: {plan: tall, skin: 2, size: .84, colours: pastel, hair: [locks.bed(hairs.black)], nose: 1.15, brow: 1.2,
    build(c, s, o) { const a = own('#ffffff'), b = own('#8f97c8'); const g = gown(c, s, shape(s, s.hip - 4, {foot: 7.2}), {paint: stripes(a, b)}); limbs(c, s, {...o, sleeve: (q, t) => Math.floor(t * 8) % 2 ? a : b, legs: (q, t) => Math.floor(t * 9) % 2 ? a : b, leg: 3.5, shoe: c1('#5a4fa0')}); return g }},
  bonnet: {plan: slim, skin: 4, size: .85, colours: pastel, lash: 1, blush: .4, lips: '#c0405a', hair: [locks.short(hairs.black)], hat: (c, s) => wearHat(c, s, {y: 2.6, z: -1.2}, () => { mass(c, [[0, 3.6, -1, 9.8, 7.4, 8.6]], 1, 1.3, own('#f4e6ff'), J.hat); c.ring(9.3, 1.1, {y: .4, sz: .98, lift: a => 2.6 * Math.cos(a), nv: 24, nu: 6, paint: ink.ivory, skin: J.hat}) }),
    build(c, s, o) { const a = own('#fbf4ff'); const g = gown(c, s, shape(s, 5, {foot: 10.4, waist: 5.2}), {folds: 9, paint: (q, y) => y < 8 ? ink.ivory : a}); limbs(c, s, {...o, sleeve: a, arm: 3.6, cuff: 2.8, trim: ink.ivory, shoe: ink.ivory}); return g }},
  bear: {plan: little, skin: 1, size: .9, kid: 1, colours: [[1, .72, .42], [.92, .78, .6], [.78, .62, 1]], blush: .8, hair: [], hat: (c, s) => { const k = s.headR / 9, H = s.head; c.nets(p => Math.max(egg(0, H + .6 * k, -1.2 * k, 10.2 * k, 10 * k, 9.8 * k)(p), -egg(0, H - .8 * k, 9 * k, 7 * k, 7.4 * k, 6.4 * k)(p)), [-11.4 * k, H - 11 * k, -12.4 * k], [11.4 * k, H + 12 * k, 10 * k], 1.4 * k, {paint: own('#e8c8a0'), skin: J.head}); for (const [d] of sides) { c.blob(d * 7 * k, H + 9.2 * k, -.6, 3 * k, 3 * k, 1.8 * k, {paint: own('#e8c8a0'), skin: J.head, nu: 12, nv: 8}); c.blob(d * 7 * k, H + 9.2 * k, .8, 1.8 * k, 1.8 * k, .9 * k, {paint: ink.ivory, skin: J.head, nu: 10, nv: 6}) } },
    build(c, s, o) { const a = own('#e8c8a0'); const g = gown(c, s, shape(s, s.hip - 2, {w: .95, waist: 7.2, belly: 6.6, hip: 7.2}), {paint: (q, y) => Math.min(q, tau - q) < .75 && y < s.shoulder - 3 ? ink.ivory : a}); limbs(c, s, {...o, sleeve: a, arm: 3, legs: a, leg: 3.6, shoe: a, sole: ink.ivory}); return g }, held: 'teddy', hold: 'carry'},
  blanket: {plan: little, skin: 3, size: .95, kid: 1, colours: wool, hair: [locks.tails(hairs.black)], lash: .7, blush: .6,
    build(c, s, o) { const a = ink.ivory, b = own('#f4f0f4'); const g = gown(c, s, shape(s, 6, {w: .86, foot: 8}), {folds: 5, paint: stripes(a, c1('#8fc8f0'), 2)}); limbs(c, s, {...o, sleeve: a, arm: 2.7, shin: true, shoe: c1('#f0a0b0')})
      c.cloth(20, 8, (u, v) => { const q = .75 + u * (tau - 1.5), r = mix(4.6, 11.4, v ** .6); return [Math.sin(q) * r, s.shoulder + 2.4 - v * 27, Math.cos(q) * r * .92 - 1.6 * v] }, .6, {paint: (u, v) => (Math.floor(u * 9) + Math.floor(v * 6)) % 2 ? b : c1('#ffd98a'), lining: ink.ivory, flip: true, skin: p => { const t = clamp((s.shoulder + 2 - p[1]) / 24); return [[J.chest, 1 - t * .8], [J.skirt, t * .8]] }}); return g }},
  baker: {plan: stout, skin: 1, size: .9, blush: .85, colours: [[1, 1, 1]], hair: [locks.short(hairs.brown), locks.tash(hairs.brown, 1.1)], nose: 1.3, hat: (c, s) => wearHat(c, s, {y: 5.2, pitch: -.1, roll: .1}, () => { c.turn([[8.6, -1], [8.9, 4.2], [8.7, 4.4]], {nu: 20, paint: ink.ivory, skin: J.hat}); mass(c, [[0, 8.4, 0, 8.4, 4.6, 8.2], [5.4, 9.4, 3, 4.4], [-5.4, 9.4, 3, 4.4], [0, 10, -5, 4.6], [0, 10.6, 4, 4.2]], 1.6, 1.4, ink.ivory, J.hat) }),
    build(c, s, o) { const g = gown(c, s, shape(s, s.hip - 5, {w: 1.18, belly: 7, waist: 6.8, seat: 6.6, foot: 7.8}), {paint: c1('#f2e4d4')}); limbs(c, s, {...o, sleeve: c1('#f2e4d4'), bare: 1, arm: 3.6, trim: ink.ivory, legs: (q, t) => (Math.floor(q * 4) + Math.floor(t * 8)) % 2 ? c1('#5a6ab0') : c1('#e8ecf8'), leg: 4, shoe: c1('#8a4f3a')}); apronFront(ink.ivory, {to: s.knee + 1})(c, s, null, g); return g }},
  lamplighter: {plan: tall, skin: 3, size: .88, colours: [[1, 1, 1], [.9, .95, 1]], hair: [locks.short(hairs.black)], hat: flatcap(c1('#2f4a8a')), nose: 1.1, stubble: '#3a2430',
    build(c, s, o) { const a = c1('#324f96'); const g = gown(c, s, shape(s, 16, {w: 1.06, foot: 8.8}), {paint: (q, y) => Math.min(q, tau - q) < .12 ? ink.gold : a}); limbs(c, s, {...o, sleeve: a, arm: 3.5, trim: c1('#ffb43f'), legs: c1('#2a2450'), shoe: c1('#5a3442'), boot: 9}); scarfRing(c1('#f4703f'))(c, s); return g }, held: 'pole', hold: 'carry', grip: 'up'},
  ferryman: {plan: {...stout, shoulderX: 9, hipX: 4.8}, skin: 1, size: .96, colours: [[1, 1, 1]], blush: .8, nose: 1.5, hair: [locks.short(hairs.red), locks.beard(hairs.red), locks.tash(hairs.red, 1.2)], hat: kepi(c1('#1f3f7a'), ink.gold, ink.gold),
    build(c, s, o) { const g = gown(c, s, shape(s, s.hip - 4, {w: 1.28, d: 1.22, belly: 6.6, waist: 6.6, foot: 6.6}), {paint: stripes(ink.ivory, c1('#1f4f96'), 2.4)}); limbs(c, s, {...o, sleeve: (q, t) => Math.floor(t * 8) % 2 ? ink.ivory : c1('#1f4f96'), bare: .9, arm: 4, legs: c1('#24306a'), leg: 4.4, shoe: ink.coral, boot: 10, sole: ink.ivory}); return g }},
  oarsman: {plan: tall, skin: 4, size: .92, colours: [[1, 1, 1]], nose: 1.3, hair: [locks.short(hairs.grey)], brow: 1.3, hat: (c, s) => wearHat(c, s, {y: 3.4, z: -1}, () => { c.turn([[9, -.8], [9.7, .2], [9.5, 2.6], [9.2, 2.8], [8.8, 6], [6, 8.6], [1e-3, 9.2]], {nu: 22, smooth: 10, paint: (a, j, y) => y < 2.6 ? c1('#ffb43f') : c1('#e0583c'), skin: J.hat}) }),
    build(c, s, o) { const a = c1('#1f9b94'); const g = gown(c, s, shape(s, s.hip - 4, {foot: 6.8}), {paint: (q, y) => Math.abs(Math.atan2(Math.sin(q), Math.cos(q))) > .5 || y < s.waist ? (y < s.waist + 1 ? c1('#ffb43f') : a) : ink.ivory}); limbs(c, s, {...o, sleeve: ink.ivory, arm: 3, legs: c1('#ffb43f', {r: .45}), leg: 4, shoe: c1('#2a3560'), boot: 8}); return g }},
  oilskin: {plan: stout, skin: 0, size: .92, colours: [[1, 1, 1], [1, .84, .6]], nose: 1.45, blush: .9, hair: [locks.beard(hairs.white), locks.tash(hairs.white)], hat: brim(dye('#ffc22e', {r: .35}), {h: 7, w: 12.4, droop: -2.4, t: 7, dome: 1.4, lift: (a, r) => r > 9 ? -2.4 * Math.max(0, -Math.cos(a)) : 0}),
    build(c, s, o) { const a = dye('#ffc22e', {r: .35}); const g = gown(c, s, shape(s, 11, {w: 1.12, foot: 9.8}), {paint: (q, y) => Math.min(q, tau - q) < .07 ? c1('#d98a1a') : a}); for (let i = 0; i < 4; i++) button(c, g.at(.2, s.shoulder - 3 - i * 5, .1), .8, ink.night, g.skin); limbs(c, s, {...o, sleeve: a, arm: 3.8, cuff: 3.6, legs: ink.night, shoe: c1('#2f6f5a', {r: .3}), boot: 10}); return g }},
  angler: null,
  widow: {plan: slim, skin: 0, size: .92, colours: [[1, 1, 1]], lash: 1, lips: '#a02a48', blush: .25, hair: [locks.bun(hairs.grey)], hat: (c, s) => { brim(ink.night, {h: 4, w: 14, r: 7.4, t: 6.8, y: 7.4, roll: .16, pitch: .14, band: c1('#8c2443')})(c, s); wearHat(c, s, {y: 7.4, roll: .16, pitch: .14}, () => { const p = [[-6, 1.4, 4], [-8, 5, 2], [-8.6, 8.4, -2], [-7, 9.6, -7]]; c.tube(p, t => 1.9 * Math.sin(Math.PI * clamp(t * .8 + .15)), {nv: 10, nu: 7, flat: .4, paint: c1('#8c2443'), skin: J.hat}) }) },
    build(c, s, o) { const a = dye('#2a1c48', {r: .55}); const g = gown(c, s, shape(s, 1.4, {waist: 4.9, belly: 4.3, hip: 6.8, mid: 8, foot: 12}), {folds: 10, deep: .06, paint: a}); limbs(c, s, {...o, sleeve: a, arm: 3.3, cuff: 2.2, trim: c1('#b9a8e0'), glove: ink.night, shoe: ink.night}); c.ring(4, .8, {y: s.shoulder + 1.8, nv: 16, nu: 6, paint: c1('#b9a8e0'), skin: J.chest}); c.blob(...g.at(0, s.shoulder - .6, .5), 1.1, 1.3, .6, {paint: ink.gold, skin: J.chest, nu: 10, nv: 6}); return g }},
  conductor: {plan: slim, skin: 3, size: .9, colours: [[1, 1, 1]], lash: .8, hair: [locks.bob(hairs.black)], hat: kepi(c1('#1c8a86'), ink.gold, ink.gold),
    build(c, s, o) { const a = c1('#178781'); const g = gown(c, s, shape(s, s.hip - 8, {waist: 5.3, foot: 8}), {paint: (q, y) => y < s.hip - 6 ? ink.gold : a}); for (const [d] of sides) for (let i = 0; i < 3; i++) button(c, g.at(d * .38, s.waist + 1 + i * 3, .1), .75, ink.gold, J.chest); belt(c, s, g, c1('#5a2f2a')); limbs(c, s, {...o, sleeve: a, trim: ink.gold, legs: c1('#1d2a62'), shoe: ink.patent, boot: 7}); bag(c1('#b8622e'))(c, s); return g }},
  docker: {plan: {...stout, shoulderX: 8.8}, skin: 2, size: .95, colours: [[1, 1, 1], [.75, .85, 1], [1, .8, .7]], nose: 1.35, brow: 1.4, stubble: '#4a2a30', hair: [locks.short(hairs.brown)], hat: flatcap(c1('#8a5a3a')),
    build(c, s, o) { const v = own('#ffffff'), den = c1('#3a62b0'); const g = gown(c, s, shape(s, s.hip - 3, {w: 1.2, d: 1.08, belly: 5.6}), {paint: (q, y) => { const f = Math.abs(Math.atan2(Math.sin(q), Math.cos(q))); return y < s.waist + 1 || (y < s.shoulder - 3 && f < .8) || Math.abs(f - .62) < .14 ? den : v }}); limbs(c, s, {...o, sleeve: v, bare: 1.15, arm: 3.9, legs: den, leg: 4.2, hem: 4, shoe: c1('#c8803a'), boot: 6}); return g }},
  laundress: {plan: stout, skin: 2, size: .88, colours: wool, lash: .7, blush: .7, hair: [locks.short(hairs.brown)], hat: (c, s) => wearHat(c, s, {y: 2, z: -.6}, () => { mass(c, [[0, 3.6, -1.2, 9.7, 7.6, 8.7]], 1, 1.3, own('#fff4f4'), J.hat); for (const d of [1, -1]) c.blob(d * 1.9, 10.6, 3.4, 2.2, 1.1, 1.3, {paint: own('#fff4f4'), skin: J.hat, nu: 9, nv: 6}) }),
    build(c, s, o) { const a = c1('#7fb4e0'); const g = gown(c, s, shape(s, 8, {w: 1.1, waist: 5.8, foot: 10.6}), {folds: 8, paint: a}); limbs(c, s, {...o, sleeve: a, bare: 1.05, arm: 3.6, trim: ink.ivory, shin: c1('#e8604c'), shoe: c1('#7a3f34')}); apronFront(ink.ivory, {to: 13})(c, s, null, g); return g }},
  nurse: {plan: slim, skin: 4, size: .88, colours: [[1, 1, 1]], lash: 1, lips: '#c83a50', hair: [locks.bun(hairs.black)], hat: (c, s) => wearHat(c, s, {y: 6.6, z: 1, pitch: -.2}, () => { c.cloth(12, 4, (u, v) => { const a = (u - .5) * 2.5; return [Math.sin(a) * 8.2, v * 4.6, Math.cos(a) * 7.4 - 1 - v] }, .4, {paint: (u, v) => v > .35 && v < .62 ? ink.coral : ink.ivory, skin: J.hat}) }),
    build(c, s, o) { const a = ink.ivory; const g = gown(c, s, shape(s, 9, {waist: 5, foot: 9.4}), {folds: 6, paint: a}); limbs(c, s, {...o, sleeve: a, arm: 3, shin: a, shoe: a}); c.cloth(22, 7, (u, v) => { const q = .5 + u * (tau - 1), r = mix(4.4, 11, v ** .6); return [Math.sin(q) * r, s.shoulder + 2 - v * 21, Math.cos(q) * r * .86 - 1.4 * v] }, .5, {paint: c1('#2a3f96'), lining: ink.coral, flip: true, skin: p => { const t = clamp((s.shoulder + 2 - p[1]) / 22); return [[J.chest, 1 - t * .8], [J.skirt, t * .8]] }}); c.blob(0, s.shoulder + .8, 4.8, 1, 1, .6, {paint: ink.gold, skin: J.chest, nu: 8, nv: 5}); return g }},
  porter: {plan: slim, skin: 5, size: .86, colours: [[1, 1, 1]], hair: [locks.short(hairs.black)], blush: .3, hat: (c, s) => wearHat(c, s, {y: 6.6, roll: -.2}, () => { c.turn([[7.2, -.6], [7.5, 0], [7.4, 4.4], [6.8, 5], [1e-3, 5]], {nu: 20, paint: (a, j) => j < 1 ? ink.gold : ink.coral, skin: J.hat}); c.ring(7.5, .36, {y: 4.4, nv: 18, nu: 5, paint: ink.gold, skin: J.hat}) }),
    build(c, s, o) { const a = ink.coral; const g = gown(c, s, shape(s, s.hip - 1.4, {waist: 5.2, hip: 6}), {paint: a}); for (const [d] of sides) for (let i = 0; i < 4; i++) button(c, g.at(d * (.2 + i * .07), s.waist - 1 + i * 2.8, .1), .7, ink.gold, g.skin); limbs(c, s, {...o, sleeve: a, trim: ink.gold, legs: (q, t) => Math.abs(Math.sin(q)) > .94 ? ink.gold : c1('#24306a'), leg: 3.3, glove: ink.ivory, shoe: ink.patent}); return g }},
  overcoat: {plan: tall, skin: 0, size: .9, colours: wool, nose: 1.2, hair: [locks.bed(hairs.fair)], blush: .55,
    build(c, s, o) { const a = own('#ffffff'), p = c1('#d8e4ff'), q2 = c1('#7f90d8'); const g = gown(c, s, shape(s, 13, {w: 1.1, foot: 9.6}), {paint: (q, y) => Math.min(q, tau - q) < .34 ? (Math.floor(y / 2.4) % 2 ? p : q2) : a}); limbs(c, s, {...o, sleeve: a, arm: 3.7, cuff: 3.4, legs: (q, t) => Math.floor(t * 9) % 2 ? p : q2, leg: 3.4, shoe: c1('#f0a03c')}); scarfRing(ink.ivory)(c, s); return g }},
  umbrella: {plan: slim, skin: 2, size: .9, colours: wool, lash: .9, hair: [locks.long(hairs.red)], lips: '#d84a4a',
    build(c, s, o) { const a = own('#ffffff'); const g = gown(c, s, shape(s, 9, {waist: 4.9, belly: 4.4, foot: 10.6}), {folds: 5, paint: (q, y) => Math.min(q, tau - q) < .1 ? ink.ivory : a}); belt(c, s, g, ink.night); limbs(c, s, {...o, sleeve: a, arm: 3.3, trim: ink.ivory, shin: ink.ivory, shoe: ink.coral, boot: 8}); return g }, held: 'umbrella', hold: 'carry', grip: 'up'},
  professor: {plan: tall, skin: 1, size: .86, colours: [[1, 1, 1]], nose: 1.4, hair: [locks.fringe(hairs.grey), locks.beard(hairs.grey), specs(ink.gold)], brow: 1.3,
    build(c, s, o) { const a = c1('#8a6a3c'), b = c1('#6d4f36'); const g = gown(c, s, shape(s, s.hip - 6, {foot: 7.4}), {paint: (q, y) => { const f = Math.min(q, tau - q); return f < .05 + Math.max(0, y - s.waist) * .045 ? c1('#1f7f86') : (Math.floor(q * 5) + Math.floor(y / 2.2)) % 2 ? a : b }}); limbs(c, s, {...o, sleeve: a, legs: c1('#4a3a58'), shoe: c1('#5a2f2a')}); c.blob(0, s.shoulder + 1, 5, 2.2, 1, .8, {paint: ink.coral, skin: J.chest, nu: 8, nv: 5}); return g }},
  player: {plan: stout, skin: 5, size: .86, colours: [[1, 1, 1]], lash: .9, lips: '#c8485a', hair: [], hat: (c, s) => wearHat(c, s, {y: 2.6, z: -1}, () => { mass(c, [[0, 4.2, -1, 9.9, 7.4, 8.8], [2, 11, 1, 5.4, 3.6, 5], [-3, 10.6, -2, 4.4, 3.2, 4.4]], 1.4, 1.3, c1('#ffb43f'), J.hat); c.ring(9.7, .9, {y: 2.4, lift: a => 1.6 * Math.cos(a), nv: 22, nu: 6, paint: ink.coral, skin: J.hat}) }),
    build(c, s, o) { const g = gown(c, s, shape(s, 5, {w: 1.14, waist: 6.2, foot: 10.6}), {folds: 5, paint: (q, y) => { const k = (Math.floor(q * 3) + Math.floor(y / 4)) % 3; return k === 0 ? ink.coral : k === 1 ? ink.gold : c1('#1c8a86') }}); limbs(c, s, {...o, sleeve: c1('#1c8a86'), arm: 3.8, cuff: 4.2, trim: ink.gold, shoe: c1('#8a3f2a')}); c.cloth(20, 5, (u, v) => { const q = .3 + u * (tau - .6), r = mix(4.2, 9.6, v ** .7); return [Math.sin(q) * r, s.shoulder + 2 - v * 9, Math.cos(q) * r * .84] }, .5, {paint: c1('#8c2443'), edge: ink.gold, flip: true, skin: J.chest}); return g }},
  dyer: {plan: stout, skin: 3, size: .9, colours: [[1, 1, 1]], lash: .6, hair: [locks.bun('#e8486a')], hat: (c, s) => { const k = s.headR / 9; for (const [d] of sides) c.at(c.pose(d * 3.4 * k, s.head + 5.4 * k, 7.6 * k, -.5, d * .3), () => c.blob(0, 0, 0, 2.6 * k, 2.6 * k, 1.1 * k, {paint: dye('#62d6c8', {r: .1}), skin: J.head, nu: 10, nv: 6})); c.ring(8.9 * k, .6, {y: s.head + 5 * k, lift: a => .8 * Math.cos(a), nv: 20, nu: 5, paint: ink.night, skin: J.head}) },
    build(c, s, o) { const g = gown(c, s, shape(s, 12, {w: 1.1, foot: 9.4}), {folds: 5, paint: c1('#efe4d2')}); const spots = [ink.coral, ink.gold, c1('#2fb6b0'), c1('#7a4fc0'), c1('#e83f86')]; limbs(c, s, {...o, sleeve: c1('#efe4d2'), bare: 1, glove: c1('#e83f86', {r: .4}), legs: c1('#5a4fa0'), shoe: c1('#2fb6b0', {r: .35}), boot: 10}); apronFront(c1('#4a2f7c'), {to: 13, ink: (u, v) => { const n = Math.sin(Math.floor(u * 5) * 12.9 + Math.floor(v * 7) * 78.2) * 43758; const f = n - Math.floor(n); return f > .62 ? spots[Math.floor(f * 50) % 5] : c1('#4a2f7c') }})(c, s, null, g); return g }},
  ropemaker: {plan: {...slim, shoulderX: 7.6}, skin: 1, size: .9, colours: [[1, 1, 1], [.7, .95, .8]], lash: .7, hair: [locks.tails(hairs.fair)], blush: .7,
    build(c, s, o) { const g = gown(c, s, shape(s, s.hip - 3, {waist: 5.4}), {paint: stripes(ink.ivory, own('#e0603c'), 2.2)}); limbs(c, s, {...o, sleeve: ink.ivory, bare: 1, legs: c1('#4f6a4a'), leg: 3.8, hem: 3.8, shoe: c1('#8a4f3a'), boot: 7}); for (let i = 0; i < 3; i++) c.tube(Array.from({length: 10}, (_, j) => { const a = j / 10 * tau, v = .5 + .42 * Math.sin(a + .2); const p = g.at(a, mix(s.hip, s.shoulder + 1.6, v), .7 + i * .25); return [p[0], p[1] + i * 1.2 - 1.2, p[2]] }), .72, {closed: true, nv: 22, nu: 5, paint: c1(i % 2 ? '#e8cf9a' : '#d0a866'), skin: g.skin}); return g }},
  sailor: {plan: slim, skin: 0, size: .9, colours: [[1, 1, 1]], hair: [locks.short(hairs.red)], blush: .8, nose: .9, hat: (c, s) => wearHat(c, s, {y: 6.4, roll: .24, z: .4}, () => { c.turn([[7.6, -.4], [8.4, 0], [8.7, 2.8], [7.8, 3], [7.4, 1.6], [6.4, 4.6], [1e-3, 5.6]], {nu: 22, paint: ink.ivory, skin: J.hat}) }),
    build(c, s, o) { const g = gown(c, s, shape(s, s.hip - 2, {waist: 5.4, hip: 6.2}), {paint: ink.ivory}); limbs(c, s, {...o, sleeve: ink.ivory, trim: c1('#2a4fa8'), legs: ink.ivory, leg: 3.5, hem: 4.6, shoe: ink.patent}); c.cloth(22, 4, (u, v) => { const q = .16 + u * (tau - .32), back = Math.max(0, -Math.cos(q)), r = mix(3.8, 7.6, v); return [Math.sin(q) * r, s.shoulder + 2 - v * (3.4 + 3 * back + 2.6 * Math.max(0, Math.cos(q)) ** 4), Math.cos(q) * r * .78 - .2] }, .4, {paint: c1('#2a4fa8'), edge: ink.ivory, flip: true, skin: J.chest}); c.blob(0, s.shoulder - 2.6, 5.9, 1.5, 1.2, .8, {paint: ink.coral, skin: J.chest, nu: 8, nv: 6}); return g }},
  stoker: {plan: {...stout, shoulderX: 8.6}, skin: 4, size: .92, colours: [[1, 1, 1], [1, .8, .6]], brow: 1.2, hair: [locks.short(hairs.black)], hat: (c, s) => wearHat(c, s, {y: 3.2, z: -.8}, () => { mass(c, [[0, 3, -.8, 9.6, 6.6, 8.8]], 1, 1.3, c1('#e0453a'), J.hat); c.tube([[0, 2, -9.2], [2.4, -1.6, -11], [3.6, -5, -10.4]], t => 1.6 - .4 * t, {nv: 5, nu: 6, flat: .4, paint: c1('#e0453a'), skin: J.hat}) }),
    build(c, s, o) { const g = gown(c, s, shape(s, s.hip - 3, {w: 1.14}), {paint: (q, y) => y < s.waist + 1 ? c1('#3a3560') : Math.abs(Math.abs(Math.atan2(Math.sin(q), Math.cos(q))) - .6) < .13 ? c1('#b8622e') : own('#fff0dc')}); limbs(c, s, {...o, sleeve: own('#fff0dc'), bare: 1.2, arm: 3.8, legs: c1('#3a3560'), leg: 4, shoe: c1('#2a2048'), boot: 9}); return g }},
  mayor: {plan: {...stout, shoulderX: 8.2}, skin: 0, size: .9, colours: [[1, 1, 1]], nose: 1.4, blush: .9, hair: [locks.fringe(hairs.white), locks.tash(hairs.white, 1.15)], hat: nightcap(c1('#e8d8ff'), ink.gold, c1('#8c5ad0')),
    build(c, s, o) { const g = gown(c, s, shape(s, 9, {w: 1.2, belly: 7.4, waist: 7, foot: 9.8}), {folds: 7, paint: (q, y) => y < 12 ? ink.ivory : c1('#e8d8ff')}); limbs(c, s, {...o, sleeve: c1('#e8d8ff'), arm: 3.8, shin: true, shoe: c1('#8c5ad0'), pom: ink.gold}); c.tube(Array.from({length: 12}, (_, i) => { const a = -1.5 + i / 11 * 3; return g.at(a, s.shoulder - .4 - 8.4 * Math.cos(a) ** 2, .7) }), .8, {nv: 22, nu: 6, paint: ink.gold, skin: J.chest}); const m = g.at(0, s.shoulder - 9.4, 1); c.blob(...m, 2.2, 2.2, .8, {paint: ink.gold, skin: J.chest, nu: 14, nv: 7}); return g }, hold: null},
  statue: {plan: {...tall}, skin: 1, size: 1, stone: 1, colours: [[1, 1, 1]], nose: 1.3, hair: [locks.beard(hairs.white)], hat: (c, s) => wearHat(c, s, {y: 5}, () => { c.cloth(20, 4, (u, v) => { const q = (u - .5) * 3, z = v < .5 ? 1 : -1; return [Math.sin(q) * 14, 1 + 8 * Math.cos(q) * (1 - Math.abs(v - .5)) - Math.abs(q), z * 0 + (v - .5) * 9] }, .7, {paint: c1('#24306a'), skin: J.hat}); c.turn([[8.6, -1], [8.6, 4], [5, 8], [1e-3, 8.6]], {nu: 18, paint: c1('#24306a'), skin: J.hat}) }),
    build(c, s, o) { const a = c1('#24306a'); const g = gown(c, s, shape(s, 14, {w: 1.1, foot: 8.8}), {paint: (q, y) => Math.min(q, tau - q) < .2 ? ink.ivory : a}); for (const [d] of sides) { for (let i = 0; i < 4; i++) button(c, g.at(d * .34, s.waist + i * 3, .1), .8, ink.gold, J.chest); c.blob(d * 8.6, s.shoulder + 1.8, 0, 3.6, 1, 3, {paint: ink.gold, skin: J.chest, nu: 12, nv: 6}) } limbs(c, s, {...o, sleeve: a, trim: ink.gold, legs: ink.ivory, shoe: ink.patent, boot: 11}); return g }},
  clerk: {plan: tall, skin: 1, size: .95, colours: [[1, 1, 1], [.86, .9, 1.04], [1.04, .92, .9]], nose: 1.5, stern: 1, hair: [locks.short(hairs.black), specs(ink.silver)], hat: brim(dye('#23284a', {r: .5}), {h: 7.4, w: 11.4, t: 7, r: 8.3, dome: 1.2, band: c1('#c8473a'), lift: (a, r) => r > 9 ? .7 * Math.abs(Math.sin(a)) : 0}),
    build(c, s, o) { const a = dye('#4a5484', {r: .8, dye: 1}), dark = c1('#23284a'); const g = gown(c, s, shape(s, 13, {w: .98, waist: 5.2, foot: 8}), {paint: (q, y) => { const f = Math.min(q, tau - q); return f < .05 ? dark : y > s.waist + 4 && f < (y - s.waist - 4) * .04 ? ink.ivory : a }}); for (let i = 0; i < 4; i++) button(c, g.at(.14, s.waist - 5 + i * 3.6, .1), .7, ink.silver, g.skin); c.tube([g.at(0, s.shoulder + .8, .7), g.at(0, s.waist + 5, .7)], t => .5 + .4 * t, {nv: 3, nu: 6, flat: .4, face: () => [0, 0, 1], paint: c1('#c8473a'), skin: J.chest}); limbs(c, s, {...o, sleeve: a, arm: 2.9, trim: c1('#c8473a'), legs: dark, leg: 3.1, shoe: ink.patent}); return g }, held: 'lantern', hold: 'carry'}
}
looks.angler = {...looks.oilskin, held: 'rod', grip: 'up'}
function belt(c, s, g, tone) { c.tube(Array.from({length: 12}, (_, i) => g.at(i / 12 * tau, s.waist - .8, .25)), 1, {closed: true, nv: 24, nu: 6, flat: .4, face: (t, p) => [p[0], 0, p[2]], paint: tone, skin: p => g.skin(p)}) }

// The order the game's numbers refer to: pick by look, 0 to 23.
export const order = ['nightshirt', 'curlers', 'stripes', 'bonnet', 'bear', 'blanket', 'baker', 'lamplighter', 'ferryman', 'oarsman', 'oilskin', 'widow',
  'conductor', 'docker', 'laundress', 'nurse', 'porter', 'overcoat', 'umbrella', 'professor', 'dyer', 'ropemaker', 'sailor', 'stoker']
// What the street scenes call them.
export const alias = {neighbour: 'stripes', chessplayer: 'player', fisherman: 'angler', kid: 'blanket', bruno: 'docker', pip: 'oarsman', bo: 'ferryman', guest: 'overcoat', sleeper: 'nightshirt'}
export const lookFor = v => typeof v === 'number' ? order[((v | 0) % order.length + order.length) % order.length] : looks[v] ? v : alias[v] && looks[alias[v]] ? alias[v] : order[Math.abs([...String(v)].reduce((n, q) => n * 31 + q.charCodeAt(0) | 0, 7)) % order.length]

export function person(c, name, o = {}) {
  const L = looks[name], s = plan(L.plan), tone = skins[L.skin]
  const lash = L.lash ?? 0, b = L.brow ?? 1
  const f = head(c, s, {
    skin: tone, blush: L.blush ?? .45, lips: L.lips || (L.skin > 2 ? '#a8483e' : '#d86a5c'), hair: hairs.black, browTone: o.brow || (L.hair?.length ? '#3a2036' : '#3a2036'), iris: '#3a2028', irisLow: '#6a4030', lash,
    eye: L.kid ? 3 : 2.6, eyeX: L.kid ? 3.7 : 3.4, open: 30, line: .3, glint: 1, pupil: 1.25, eyeY: L.kid ? -.6 : .2,
    shape: {ear: 1, jaw: L.kid ? 1.02 : L.stern ? .86 : 1, long: L.stern ? 1 : 0, cheek: L.kid ? 1.25 : 1.05, nose: {size: L.kid ? .8 : L.nose ?? 1, len: L.stern ? .5 : 0}},
    brows: {y: 4.4, w: .5 * b, arch: L.stern ? .1 : .7, tilt: L.stern ? .6 : -.5, in: 1.6, out: 5.6}, mouth: {w: L.kid ? 2.1 : 2.4, y: L.stern ? -5.4 : -4.8, lipU: lash ? .5 : 0, lipD: .5, down: 2}, stubble: L.stubble
  })
  neck(c, s, tone, 2.8)
  for (const h of L.hair || []) h(c, s, f)
  if (L.hat) L.hat(c, s, f)
  L.build(c, s, {skin: tone})
  if (L.held) { held[L.held](c); s.holds = L.grip === 'up' ? 'up' : L.held === 'lantern' ? 'hang' : 'up' }
  if (L.stone) for (let i = 0; i < c.c.length; i += 3) {      // painted to pass for marble
    const g = (c.c[i] * .3 + c.c[i + 1] * .5 + c.c[i + 2] * .2) ** .6 * .42 + .10
    c.c[i] = g * .92; c.c[i + 1] = g * 1.02; c.c[i + 2] = g * 1.12; c.m[i / 3 * 4] = .82; c.m[i / 3 * 4 + 1] = 0; c.x[i / 3 * 2] = c.x[i / 3 * 2 + 1] = 0
  }
  s.size = L.size; s.kid = !!L.kid; s.hold = null; s.stance = L.hold || null
  return s
}
export function lantern(c, id) {
  if (!lanterns[id]) throw new Error('No such lantern: ' + id)
  lanterns[id](c)
  return plan()
}
export {held, skins, hairs, locks, limbs, gown, shape, brim, specs}
