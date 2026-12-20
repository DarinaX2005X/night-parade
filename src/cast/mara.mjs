// Mara. One body, one face, and everything she owns.
import {plan, J} from './rig.mjs'
import {ink, head, neck, hands, mass} from './face.mjs'
import {dye, trousers, boots, torso, bust, collar, sleeves, epaulettes, button, ribbon, skirt, belt, plume, wearHat, visor, hoop, crescent, star, onto, sides} from './wear.mjs'
import {spring} from './act.mjs'
import {closet} from './closet.mjs'
import {paint, blend, ball, egg, clamp, mix, ease, add, sub, mul, unit, tau, span} from './clay.mjs'

export const maraSkin = '#b2643e', curlTone = '#2c1736'
const hairInk = paint(curlTone, {r: .5}), hairLight = paint('#6b3a72', {r: .4})

export function maraBody() { return plan({head: 59.4, headR: 9.3, skull: 51}) }

export function maraHead(c, s, o = {}) {
  const f = head(c, s, {
    skin: maraSkin, flush: '#ef4a3c', blush: .62, lips: '#dc4038', lid: '#8c3f34', hair: curlTone, browTone: '#24122a',
    freckles: '#ffc870', iris: '#6a3418', irisLow: '#e09040', lash: 1, eye: 2.95, eyeX: 3.5, open: 27, tilt: 7, low: 38,
    shape: {jaw: .97, chin: .96, cheek: 1.04, nose: {size: .98, wing: 1.08, up: .15}, ear: .9},
    brows: {y: 4.35, tilt: .5, arch: .8, w: .5, in: 1.6, out: 6.2}, mouth: {w: 3.05, y: -4.7, down: 2.1, lipU: .72, lipD: .86}, ...o.face
  })
  neck(c, s, maraSkin, 2.65)
  return f
}

// Curls: a smooth cap close to the skull that breaks into a cloud behind.
export function curls(c, s, o = {}) {
  const H = s.head, k = s.headR / 9, tone = p => {
    const t = ease(-2, 7, (p[1] - H) / k) * .35 + ease(-8, -16, p[2] / k) * .18
    return blend(hairInk, hairLight, t)
  }
  const skin = p => { const t = ease(-7 * k, -11.5 * k, p[2]); return [[J.head, 1 - t], [J.hair, t]] }
  s.put('hair', 0, H - 1 * k, -8 * k)
  const list = []
  const put = (x, y, z, r) => list.push([x * k, H + y * k, z * k, r * k])
  // close to the head
  for (const d of [1, -1]) { put(d * 7.1, 2.2, -3, 2.2); put(d * 7.3, -1.6, -4, 2.5); put(d * 5.6, -4.2, -5.8, 2.7); put(d * 7.4, 4.4, -.6, 1.7) }
  for (const d of [1, -1]) { put(d * 4.6, 4.6, -6.6, 3.2); put(d * 3, -5.4, -7.2, 2.8) }
  if (o.crown) { for (let i = 0; i < 26; i++) { const a = i * 2.4, v = .12 + .8 * i / 26, q = Math.sqrt(1 - (1 - v) ** 2); put(Math.sin(a) * q * 8.2, 2.6 + (1 - v) * 7.6, Math.cos(a) * q * 7.6 - 1.1, 2.2 + (i * 7 % 5) * .16) } }
  list.push([0, H + 1.2 * k, -3 * k, 8.75 * k, 8 * k, 7.1 * k])
  // The mass behind the neck, dressed with rolled curls.
  const mid = (o.up ? [0, 3, -11] : [0, -2.2, -11.2]).map((v, i) => v * k + (i === 1 ? H : 0)), R = (o.puff ?? 7) * k
  list.push([...mid, R * 1.18, R, R * .84])
  mass(c, list, 1.5 * k, (o.cell ?? 1.05) * k, tone, skin)
  const n = c.detail < .75 ? 12 : 30
  for (let i = 0; i < n; i++) {
    const y = 1 - 2 * (i + .5) / n, q = Math.sqrt(1 - y * y), a = i * 2.39996 + .4
    const dir = unit([Math.sin(a) * q, y, Math.cos(a) * q])
    if (dir[2] > .62) continue
    const at = [mid[0] + dir[0] * R * 1.12, mid[1] + dir[1] * R * .96, mid[2] + dir[2] * R * .8]
    curl(c, at, dir, (2.15 + ((i * 13) % 7) * .14) * k, i % 2 ? 1 : -1, i * 1.7, blend(hairInk, hairLight, .18 + .5 * ease(-.4, 1, y)), skin)
  }
  for (const d of [1, -1]) for (const [x, y, z, r, t] of [[7.9, 3.6, 1.3, 1.35, 0], [8.05, 1.5, .35, 1.1, 0], [8.2, 1, -3.6, 1.8, 1], [7.6, -2.6, -4.6, 1.8, 1], [6.9, 3.4, -5.2, 2, 2]])
    curl(c, [d * x * k, H + y * k, z * k], unit([d, .1, t ? -.35 : .45]), r * k, d, t * 2 + 1, blend(hairInk, hairLight, .25), skin)
}
// One rolled curl: a fat cord winding in to its own centre.
export function curl(c, at, n, r, spin, phase, tone, skin) {
  const x = unit(Math.abs(n[1]) > .9 ? [1, 0, 0] : [n[2], 0, -n[0]]), y = [n[1] * x[2] - n[2] * x[1], n[2] * x[0] - n[0] * x[2], n[0] * x[1] - n[1] * x[0]]
  const pts = []
  for (let i = 0; i <= 12; i++) {
    const t = i / 12, a = phase + spin * t * 9.2, q = r * (1 - t * .92) * .82
    pts.push(add(add(add(at, x, Math.cos(a) * q), y, Math.sin(a) * q), n, r * (-.25 + .62 * t)))
  }
  c.tube(pts, t => r * (.52 * ease(-.15, .2, t) - .17 * t), {nv: 26, nu: 7, paint: tone, skin})
}

function shako(c, o = {}) {
  const body = o.body || ink.coral, dark = o.band || ink.navy, trim = o.trim || ink.gold
  // Taller at the front, like the cover: the top plane leans back.
  const lift = (a, r, y) => Math.max(0, y) * .10 * Math.cos(a) * Math.min(1, r / 8.5), R = 8.5, T = 9.1, H = 8.4
  c.turn([[R - .3, -1.4], [R + .1, -1.2], [R + .12, .9], [R + .12, 1.1], [R + .05, 1.15], [R + .3, 3], [R + .85, 5.8], [T, H - .5], [T + .05, H], [T - .5, H + .55], [T - 1.8, H + .5], [T * .5, H + .1], [1e-3, H]], {
    nu: 44, lift, skin: J.hat, paint: (a, j, y) => j < 3 ? dark : y > H - .4 && j > 7 ? (o.top || dye('#c93543', {r: .66})) : body})
  c.ring(R + .28, .38, {y: 1.25, paint: trim, skin: J.hat, nv: 44})
  c.ring(T + .1, .55, {y: H - .1, lift: a => (H) * .10 * Math.cos(a), paint: trim, skin: J.hat, nv: 48})
  c.ring(R + .2, .26, {y: -1.1, paint: trim, skin: J.hat, nv: 40})
  visor(c, R - .15, 5.6, {y: -.8, drop: 1.1, angle: 1.22, paint: o.visor || ink.patent, lining: dark, edge: trim, bead: .36})
  // Chin cord slung across the front.
  const cord = []
  for (let i = 0; i <= 10; i++) { const a = mix(-1.5, 1.5, i / 10), y = 2.2 - .6 * Math.cos(a) + .5 * Math.abs(Math.sin(a)); cord.push([Math.sin(a) * (R + .62), y, Math.cos(a) * (R + .62)]) }
  if (o.cord !== false) c.tube(cord, .34, {nv: 26, nu: 6, paint: trim, skin: J.hat})
}
const rosette = (c, x, y, z, yaw, o = {}) => c.at(c.pose(x, y, z, 0, yaw, 0), () => {
  c.at(c.pose(0, 0, 0, Math.PI / 2, 0, 0), () => c.turn([[1e-3, .5], [1.7, .45], [2, .1], [2, -.6]], {nu: 22, paint: o.disc || ink.navy, skin: J.hat}))
  c.at(c.pose(0, 0, .25, Math.PI / 2, 0, 0), () => c.ring(1.95, .36, {paint: o.rim || ink.gold, skin: J.hat, nv: 24}))
  c.at(c.pose(0, 0, .65, 0, 0, .3), () => crescent(c, 1.65, {paint: o.moon || ink.butter, skin: J.hat, flat: .5}))
})

const looks = {
  'mara-ferry'(c, s) {
    const navy = ink.navy, gold = ink.gold, coral = ink.coral, stripe = [[gold, .95, 0], [dye('#1f9b94', {r: .6}), .42, .1]]
    trousers(c, s, {paint: dye('#2b3f86', {r: .74}), stripe, r: {seat: 5.7, deep: 5, thigh: 3.75, knee: 2.85, cuff: 2.5, end: 8.4}})
    boots(c, s, {paint: ink.ivory, sole: dye('#e0472f', {r: .6}), top: 10.4, shaft: 3.15, band: gold})
    const t = torso(c, s, bust(s, {hem: s.hip - .4, hemW: 7.2, hemD: 6}), {paint: (a, v) => {
      const f = Math.min(a, tau - a)
      return v < .06 ? gold : v < .135 ? navy : f < .5 - .18 * v ? dye('#ff6a4e', {r: .62}) : coral
    }})
    const skin = t.skin
    for (const d of [1, -1]) {                       // piping and the double row of buttons
      const line = []
      for (let i = 0; i <= 12; i++) { const y = mix(s.hip + 1.8, s.shoulder + 1.4, i / 12), v = i / 12; line.push(t.on(d * (.5 - .18 * v + (v > .75 ? (v - .75) * 1.1 : 0)), y, .06)) }
      c.tube(line, .34, {nv: 24, nu: 6, paint: gold, skin})
      for (let i = 0; i < 4; i++) button(c, t.on(d * .33, s.waist - .6 + i * 2.75, .05), .82, gold, skin)
      for (let i = 0; i < 4; i++) { const y = s.waist - .6 + i * 2.75; c.tube([t.on(d * .33, y, .2), t.on(d * .16, y - .55, .25), t.on(0, y - .75, .25)], .16, {nv: 6, nu: 5, paint: gold, skin}) }
    }
    c.ring(1, .01, {y: -50, nv: 8, nu: 3, sides: 6, paint: gold, skin: J.hips})
    // Behind: long split tails with a gold edge, so the back has its own shape.
    for (const d of [1, -1]) c.cloth(9, 14, (u, v) => {
      const a = Math.PI - d * mix(.03, 1.25, u), w = 1 + .34 * v
      return [Math.sin(a) * 7.1 * w, s.hip + 2.2 - v * (15.5 - 8.5 * u ** 1.3), Math.cos(a) * 6 * w - v * 1.8]
    }, .5, {paint: (u, v) => v < .5 ? coral : dye('#ff6a4e', {r: .62}), lining: ink.gold, edge: gold, flip: d < 0, bead: .46, skin: p => { const t = clamp((s.hip + 2.2 - p[1]) / 8); return [[J.hips, 1 - t], [d > 0 ? J.tailL : J.tailR, t]] }})
    for (const d of [1, -1]) button(c, [d * 2.4, s.hip + 2.6, -6.2].concat(), .95, gold, J.hips)
    s.put('tailL', 3, s.hip + 1, -5.4); s.put('tailR', -3, s.hip + 1, -5.4)
    collar(c, s, {paint: coral, lining: navy, edge: gold, h: 3.3, r: 3.75, flare: .9, gap: .5})
    const U = s.upper, F = s.fore
    sleeves(c, s, [[-.9, U + F - 4.4, 3.5, 2.75, coral, {mid: 3.02}], [U + F - 4.6, U + F - 3.7, 3.15, 3.25, gold], [U + F - 3.8, U + F - 2.5, 3.2, 3.35, navy], [U + F - 2.6, U + F - 1.9, 3.35, 3.42, gold], [U + F - 2, U + F - .4, 3.35, 3.5, navy], [U + F - .5, U + F + .25, 3.5, 3.45, gold]])
    epaulettes(c, s, {paint: gold, trim: dye('#ffcf6a', {r: .3, m: .6}), fringe: 3.3, fringeA: ink.ivory, fringeB: dye('#ffc46a', {r: .6})})
    strap(c, s, t)
    scarf(c, s, {a: dye('#b3243f', {r: .62}), b: ink.gold})
    wearHat(c, s, {y: 6.6, pitch: -.17, roll: -.1, z: .5}, () => {
      shako(c); rosette(c, 6.9, 2.3, 5.6, .9)
      const b = [6.6, 2.9, 5.3]
      feather(c, s, b, [[0, 0, 0], [2.4, 6.4, -.4], [4.8, 13, -2.6], [7.4, 17.6, -7.4], [10, 18.2, -13.6], [12, 14.6, -19.6]], 8.8)
    })
    hoop(c, s, 2.5, {paint: gold, w: .42})
  }
}
// The drum sling. One band across the front as on the poster, two crossing
// behind with a moon plate where they meet.
export function strap(c, s, t, o = {}) {
  const H = t.y1 - t.y0, dark = o.b || ink.night, edge = o.a || ink.gold
  const band = pts => { for (const [tone, w, l] of [[edge, 1.85, 0], [dark, 1.45, .16]]) c.tube(pts.map(p => add(p, p.n, l)), w, {nv: 30, nu: 8, flat: .2, square: 3, face: (q, p) => [p[0], .2, p[2]], paint: tone, skin: t.skin}) }
  const at = (a, v) => t.on(a, t.y0 + H * v, .3)
  band(Array.from({length: 11}, (_, i) => at(mix(Math.PI * .5, -Math.PI * .5, i / 10), mix(.9, .2, ease(0, 1, i / 10)))))
  if (o.back === false) return
  for (const d of [1, -1]) band(Array.from({length: 11}, (_, i) => at(Math.PI - d * mix(-.5, .5, i / 10) * Math.PI, mix(.9, .2, i / 10))))
  const m = at(Math.PI, .55)
  c.at(c.pose(m[0], m[1], m[2] - .5, 0, Math.PI, 0), () => {
    c.at(c.pose(0, 0, 0, Math.PI / 2, 0, 0), () => c.turn([[1e-3, .55], [2.5, .45], [2.9, .05], [2.9, -.7]], {nu: 26, paint: dark, skin: J.chest}))
    c.at(c.pose(0, 0, .2, Math.PI / 2, 0, 0), () => c.ring(2.85, .42, {paint: edge, skin: J.chest, nv: 28}))
    c.at(c.pose(-.1, 0, .75, 0, 0, .3), () => crescent(c, 2.5, {paint: o.moon || ink.butter, skin: J.chest, flat: .5}))
  })
}
export function scarf(c, s, o) {
  const y = s.shoulder + 2
  c.ring(4.15, 1.35, {y, sz: .95, lift: a => -1 * Math.cos(a), nv: 34, nu: 10, paint: o.a, skin: J.chest})
  c.ring(4.35, 1.0, {y: y - 1.3, sz: .98, lift: a => -1.2 * Math.cos(a), nv: 30, nu: 9, paint: o.b, skin: J.chest})
  const root = [-2.6, y - .4, -4.2], A = [-4.4, y - 2.6, -9], B2 = [-6.2, y - 6, -14], C = [-7.6, y - 9, -19.5]
  s.put('scarfA', ...root); s.put('scarfB', ...A); s.put('scarfC', ...B2)
  for (const [tone, dx, w, e] of [[o.a, 0, 2.5, 1], [o.b, 2.2, 2.1, .78]]) {
    const pts = [root, A, B2, C].map((p, i) => [p[0] + dx * (.4 + i * .5), p[1] - dx * .3 * i, p[2] * 1 + (1 - e) * i * 1.4])
    ribbon(c, pts, w, {paint: tone, bones: [J.scarfA, J.scarfB, J.scarfC], up: [.25, 1, .35], flat: .2, taper: t => w * mix(.55, 1.12, ease(0, .8, t))})
  }
}
export function feather(c, s, root, path, size, o = {}) {
  const k = s.headR / 9, pts = path.map(p => add(root, p))
  const hat = s.at('hat'), put = (n, p) => { const v = c.matrix ? p3(c, p) : p; s.put(n, ...v) }
  put('plumeA', pts[0]); put('plumeB', pts[2])
  const inv = pts.map(p => p3(c, p))
  plume(c, pts, size, {paint: o.paint || ink.ivory, tip: o.tip, quill: ink.gold, up: o.up || [1, .12, 0], droop: o.droop, barbs: o.barbs, skin: p => {
    let best = 0, q = 1e9
    for (let i = 0; i < inv.length - 1; i++) for (let j = 0; j < 4; j++) { const t = j / 4, e = Math.hypot(...sub(add(mul(inv[i], 1 - t), inv[i + 1], t), p)); if (e < q) { q = e; best = (i + t) / (inv.length - 1) } }
    const t = ease(.2, .65, best); return [[J.plumeA, 1 - t], [J.plumeB, t]]
  }})
}
const p3 = (c, p) => { const e = c.matrix.elements; return [e[0] * p[0] + e[4] * p[1] + e[8] * p[2] + e[12], e[1] * p[0] + e[5] * p[1] + e[9] * p[2] + e[13], e[2] * p[0] + e[6] * p[1] + e[10] * p[2] + e[14]] }

Object.assign(looks, closet)

export function mara(c, s, id = 'mara-ferry') {
  const cut = looks[id]
  if (!cut) throw new Error('Mara owns nothing called ' + id)
  maraHead(c, s)
  curls(c, s, {crown: id === 'mara-copper-moon'})
  hands(c, s, {skin: maraSkin, size: 1.12})
  cut(c, s)
  s.hold = 'drum'
  // What swings: the hair always, and whichever of these the look is sewn to.
  // `tips` says which way a piece hangs when it is not the usual one.
  const used = new Set(), tip = (bone, way) => add(s.at(bone), s.tips?.[bone] || way), hair = s.at('hair')
  for (let i = 0; i < c.si.length; i++) if (c.sw[i] > .02) used.add(c.si[i])
  s.springs = [
    spring(s, 'hair', add(hair, [0, -5, -4]), {k: 130, damp: 9, lim: .3}),
    spring(s, 'plumeA', 'plumeB', {k: 170, damp: 8, lim: .42}), spring(s, 'plumeB', tip('plumeB', [-2, 3, -15]), {k: 80, damp: 5.5, lim: .6}),
    spring(s, 'scarfA', 'scarfB', {k: 60, damp: 6, g: 60, lim: .8}), spring(s, 'scarfB', 'scarfC', {k: 46, damp: 5, g: 70, lim: .9}),
    spring(s, 'scarfC', tip('scarfC', [-1.4, -3, -5.5]), {k: 36, damp: 4.4, g: 70, lim: 1}),
    spring(s, 'tailL', tip('tailL', [0, -10, -2]), {k: 90, damp: 7, lim: .7}), spring(s, 'tailR', tip('tailR', [0, -10, -2]), {k: 90, damp: 7, lim: .7})
  ].filter(g => used.has(g.bone))
}
export {looks, shako, rosette}
