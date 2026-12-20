// Mara's closet: everything she can change into besides the ferry jacket. Each
// look has its own hat, shoulders, coat line and one part that moves, so it is
// told apart from behind and from across the street.
import {J} from './rig.mjs'
import {ink, mass} from './face.mjs'
import {dye, trousers, boots, torso, bust, collar, sleeves, epaulettes, button, ribbon, skirt, belt, wearHat, visor, hoop, crescent, star, sides} from './wear.mjs'
import {strap, feather, maraSkin} from './mara.mjs'
import {paint, clamp, mix, ease, add, sub, mul, unit, dot, tau} from './clay.mjs'

const gold = ink.gold, ivory = ink.ivory, night = ink.night, coral = ink.coral
const rel = (c, p) => { const e = c.matrix.elements; return [0, 1, 2].map(i => e[i] * p[0] + e[i + 4] * p[1] + e[i + 8] * p[2] + e[i + 12]) }
const chain = (bones, at) => p => {            // weights along a hanging run, at(p) from 0 to 1
  const f = clamp(at(p)) * (bones.length - 1), i = Math.min(bones.length - 2, Math.floor(f)), t = f - i
  return [[bones[i], 1 - t], [bones[i + 1], t]]
}
// A flat tapering piece: feather, leaf, ribbon end.
const blade = (c, pts, w, tone, skin, o = {}) => c.tube(pts, t => w * Math.sin(Math.PI * clamp(t * (o.run ?? .86) + .1)) ** .75 + .04, {nv: o.nv ?? 8, nu: 6, flat: o.flat ?? .28, up: o.up, face: o.face, paint: tone, skin})

// A cape that hangs behind the arms on three bones.
function cape(c, s, o) {
  const top = s.shoulder + (o.top ?? 1.6), len = o.len, gap = o.gap ?? 1.72, w = o.w ?? 13, tail = o.tail ?? 4
  s.put('scarfA', 0, top - len * .12, -5.4); s.put('scarfB', 0, top - len * .45, -7.6); s.put('scarfC', 0, top - len * .74, -9.4)
  s.tips = {...s.tips, scarfC: [0, -len * .26, -1.6]}
  const skin = p => { const v = clamp((top - p[1]) / len); return v < .12 ? [[J.chest, 1 - v / .12 * .6], [J.scarfA, v / .12 * .6]] : chain([J.chest, J.scarfA, J.scarfB, J.scarfC], () => .12 + v * .88)(p) }
  const f = (u, v) => {
    const a = gap + u * (tau - 2 * gap), r = mix(o.neck ?? 6.4, w, v ** .62), back = Math.max(0, -Math.cos(a)), wave = (o.folds ? (o.deep ?? .05) * Math.sin(a * o.folds) * v : 0)
    return [Math.sin(a) * r * (1.02 + wave), top - len * v + (o.hem ? o.hem(u, v) : 0) + Math.abs(Math.sin(a)) * (1 - v) * .4, Math.cos(a) * r * .84 * (1 + wave) - .6 - tail * v * v * back]
  }
  c.cloth(o.nu ?? 34, o.nv ?? 16, f, .5, {paint: o.paint, lining: o.lining, edge: o.edge, bead: o.bead ?? .4, flip: true, skin})
  return {f, skin}
}
// Lay something on a cape's back: f gives the surface, this gives the frame.
const onCape = (c, k, u, v, fn) => { const p = k.f(u, v), q = k.f(u, v + .02); c.at(c.pose(p[0], p[1], p[2] - .5, Math.atan2(q[2] - p[2], p[1] - q[1]) * 1, Math.PI, 0), () => fn(c)) }
const forearms = (c, s, from) => {
  const skin = paint(maraSkin, {r: .5, skin: 1})
  for (const [, i, n] of sides) {
    const A = s.at('arm' + n), D = s.armDir[i], U = s.upper
    c.loft(add(A, D, from), add(s.at('hand' + n), D, .7), [[0, 2.35], [.45, 2.2], [1, 1.7]], {nu: 16, nv: 9, paint: skin, skin: p => { const t = ease(U - 2, U + 2, dot(sub(p, A), D)); return [[J['arm' + n], 1 - t], [J['fore' + n], t]] }})
  }
}
const row = (c, t, s, x, y0, n, gap, r, tone) => { for (const d of x ? [1, -1] : [1]) for (let i = 0; i < n; i++) button(c, t.on(d * x, y0 + i * gap, .08), r, tone, t.skin) }
const coatTail = (c, s, d, o) => c.cloth(9, 14, (u, v) => {
  const a = Math.PI - d * mix(o.from ?? .04, o.to ?? 1.2, u), w = 1 + (o.flare ?? .3) * v
  return [Math.sin(a) * 7.1 * w, s.hip + 2.4 - v * o.len * (1 - (o.cut ?? .5) * u ** 1.3), Math.cos(a) * 6 * w - v * (o.back ?? 2)]
}, .5, {paint: o.paint, lining: o.lining, edge: o.edge, flip: d < 0, bead: o.bead ?? .36, skin: p => { const t = clamp((s.hip + 2.4 - p[1]) / (o.len * .5)); return [[J.hips, 1 - t], [d > 0 ? J.tailL : J.tailR, t]] }})
const tails = (c, s, o) => { s.put('tailL', 3, s.hip + 1, -5.4); s.put('tailR', -3, s.hip + 1, -5.4); s.tips = {...s.tips, tailL: [0, -o.len * .7, -2], tailR: [0, -o.len * .7, -2]}; for (const d of [1, -1]) coatTail(c, s, d, o) }
// A short scarf or bow end streaming from a point, on the scarf bones.
const streamer = (c, s, root, path, w, tone, o = {}) => {
  const pts = path.map(p => add(root, p)), k = c.matrix ? pts.map(p => rel(c, p)) : pts
  s.put('scarfA', ...k[0]); s.put('scarfB', ...k[1]); s.put('scarfC', ...k[2]); s.tips = {...s.tips, scarfC: sub(k[3], k[2])}
  ribbon(c, pts, w, {paint: tone, root: o.root ?? J.chest, bones: [J.scarfA, J.scarfB, J.scarfC], up: o.up || [.25, 1, .35], flat: o.flat ?? .2, taper: o.taper || (t => w * mix(.55, 1.1, ease(0, .8, t))), ...(c.matrix ? {skin: p => { let b = 0, q = 1e9; for (let i = 0; i < k.length - 1; i++) for (let j = 0; j < 6; j++) { const t = j / 6, e = Math.hypot(...sub(add(mul(k[i], 1 - t), k[i + 1], t), p)); if (e < q) { q = e; b = i + t } } return chain([o.root ?? J.hat, J.scarfA, J.scarfB, J.scarfC], () => b / 3)(p) }} : {})})
}

export const closet = {
  // ---- the four sealed editions --------------------------------------------------
  'mara-copper-moon'(c, s) {
    const sky = dye('#1e2768', {r: .5}), deep = dye('#131a48', {r: .5}), copper = ink.copper, glow = dye('#ffe0a0', {r: .5, g: .36})
    trousers(c, s, {paint: ivory, stripe: [[copper, .8, 0]], r: {seat: 5.6, deep: 4.9, thigh: 3.6, knee: 2.8, cuff: 2.5, end: 12}})
    boots(c, s, {paint: copper, sole: deep, top: 15, shaft: 3.3, band: gold})
    // A hammered breastplate over a midnight jacket.
    const t = torso(c, s, bust(s, {hem: s.hip - .6, hemW: 6.8, waistW: 5.2, chestW: 7.2, chestD: 6}), {paint: (a, v) => v > .3 && v < .84 && Math.cos(a) > -.1 ? copper : v < .1 ? gold : sky})
    c.at(c.pose(...t.on(0, s.waist + 6.2, .4), -.1), () => { crescent(c, 3.4, {paint: glow, skin: J.chest}); c.at(c.pose(1, .4, .2), () => star(c, 1.2, {paint: gold, skin: J.chest})) })
    belt(c, s, t.on, s.waist - 1.8, {paint: gold, w: 1.3, skin: t.skin})
    const U = s.upper, F = s.fore
    sleeves(c, s, [[-.9, U + .4, 3.3, 2.9, sky], [U - .4, U + F - .2, 2.9, 3.3, copper, {mid: 2.7}], [U + F - .6, U + F + .2, 3.5, 3.5, gold]])
    // Pauldrons with their tips turned up like a new moon.
    for (const [d, , n] of sides) {
      const skin = [[J.chest, .6], [J['arm' + n], .4]], x = d * (s.shoulderX + 1.2), y = s.shoulder + 1.6
      c.blob(x, y, 0, 4.3, 2.2, 4.6, {paint: copper, skin, nu: 18, nv: 10})
      c.tube([[x - d * 4, y + .6, 0], [x, y - .6, 0], [x + d * 4.6, y + .6, 0], [x + d * 6.8, y + 3.4, 0], [x + d * 6.8, y + 6.4, 0]], q => 2.1 * Math.sin(Math.PI * clamp(q * .8 + .2)) ** .8 + .06, {nv: 16, nu: 8, paint: gold, skin})
    }
    strap(c, s, t, {back: false, a: copper})
    const k = cape(c, s, {len: 40, w: 15.5, folds: 9, deep: .035, tail: 6, paint: (u, v) => v > .9 ? copper : v > .84 ? gold : mix(0, 1, v) < .45 ? sky : deep, lining: coral, edge: gold, hem: (u, v) => v > .84 ? -1.8 * Math.abs(Math.sin(u * Math.PI * 5)) * (v - .84) / .16 : 0})
    onCape(c, k, .5, .44, () => { c.at(c.pose(0, 0, .2, 0, 0, .35), () => crescent(c, 7.4, {paint: glow, skin: k.skin, flat: .2})) })
    for (const [u, v, r] of [[.39, .3, 1.1], [.62, .36, 1.4], [.4, .62, 1.5], [.6, .68, 1.1], [.5, .74, 1.3], [.28, .5, 1], [.72, .54, 1]]) onCape(c, k, u, v, () => c.at(c.pose(0, 0, .55), () => star(c, r * 1.35, {paint: glow, skin: k.skin})))
    c.ring(4.5, 1, {y: s.shoulder + 1.8, lift: a => -.8 * Math.cos(a), nv: 30, nu: 8, paint: gold, skin: J.chest})
    // The moon itself, worn behind the head, with a star swinging in it.
    wearHat(c, s, {y: 5, z: -2.4, pitch: -.06}, () => {
      const R = 11.4, Y = 15.6, pts = Array.from({length: 15}, (_, i) => { const a = -Math.PI / 2 + mix(-2.15, 2.15, i / 14); return [Math.cos(a) * R, Math.sin(a) * R + Y, 0] })
      const full = q => 4.6 * Math.sin(Math.PI * clamp(q, .02, .98)) ** .8
      c.tube(pts, full, {nv: 40, nu: 10, flat: .3, face: () => [0, 0, 1], paint: copper, skin: J.hat})
      for (const z of [1, -1]) c.tube(pts.map(p => [p[0] * .985, Y + (p[1] - Y) * .985, z * .95]), q => full(q) * .8, {nv: 34, nu: 8, flat: .16, face: () => [0, 0, 1], paint: glow, skin: J.hat})
      c.tube(Array.from({length: 11}, (_, i) => { const a = mix(-1.5, 1.5, i / 10); return [Math.sin(a) * 9.2, .6 + 1.2 * Math.cos(a), Math.cos(a) * 9 + 2.2] }), .62, {nv: 24, nu: 7, paint: gold, skin: J.hat})
      c.at(c.pose(0, 2.2, 11.3), () => star(c, 1.7, {paint: glow, skin: J.hat}))
      const a = rel(c, [0, 24, 0]); s.put('plumeA', ...a); s.put('plumeB', ...rel(c, [0, 19.6, 0])); s.tips = {...s.tips, plumeB: [0, -5, 0]}
      c.tube([[-9.4, 21.8, 0], [0, 24, 0], [9.4, 21.8, 0]], .2, {nv: 10, nu: 5, paint: gold, skin: J.hat}); c.tube([[0, 24, 0], [0, 19.6, 0]], .18, {nv: 2, nu: 5, paint: gold, skin: J.plumeA})
      c.at(c.pose(0, 17.2, 0), () => { star(c, 3.1, {paint: glow, skin: J.plumeA}); c.at(c.pose(0, 0, 0, 0, Math.PI), () => star(c, 3.1, {paint: glow, skin: J.plumeA})) })
    })
    hoop(c, s, 2.1, {paint: copper, w: .5})
  },

  'mara-admiral'(c, s) {
    const white = dye('#fff6e4', {r: .7}), navy = dye('#1f3380', {r: .6})
    trousers(c, s, {paint: navy, stripe: [[gold, 1, 0]], r: {seat: 5.6, deep: 4.9, thigh: 3.7, knee: 2.8, cuff: 2.6, end: 13}})
    boots(c, s, {paint: ink.patent, sole: coral, top: 16, shaft: 3.4, band: gold})
    const t = torso(c, s, bust(s, {hem: s.hip - .4, hemW: 7.2, hemD: 6}), {paint: (a, v) => { const f = Math.min(a, tau - a); return f < .54 - .1 * v ? navy : white }})
    for (const d of [1, -1]) c.tube(Array.from({length: 11}, (_, i) => t.on(d * (.54 - .1 * i / 10), mix(s.hip, s.shoulder + 1, i / 10), .08)), .42, {nv: 20, nu: 6, paint: gold, skin: t.skin})
    row(c, t, s, .34, s.waist - 1.2, 4, 2.9, .9, gold)
    for (let i = 0; i < 3; i++) { const y = s.waist + .4 + i * 2.9; c.tube([t.on(-.34, y, .3), t.on(0, y - .9, .5), t.on(.34, y, .3)], .3, {nv: 10, nu: 5, paint: gold, skin: t.skin}) }
    // The long white coat, turned back in navy, heavy enough to swing.
    tails(c, s, {len: 27, cut: .12, from: .04, to: 2.15, flare: .5, back: 3.6, paint: (u, v) => v > .9 ? gold : v > .86 ? navy : white, lining: navy, edge: gold, bead: .44})
    for (const d of [1, -1]) for (let i = 0; i < 2; i++) button(c, Object.assign([d * 2.6, s.hip + 1.8 + i * 3, -6 + i * .5], {n: [0, 0, -1]}), 1, gold, J.hips)
    c.tube(Array.from({length: 18}, (_, i) => { const a = i / 18 * tau; return t.on(a, s.waist - 1 + .6 * Math.sin(a), .25) }), 1.9, {closed: true, nv: 40, nu: 8, flat: .3, square: 3, face: (q, p) => [p[0], 0, p[2]], paint: coral, skin: t.skin})
    collar(c, s, {paint: white, lining: navy, edge: gold, h: 4.4, r: 3.9, flare: 1.2, gap: .45})
    const U = s.upper, F = s.fore
    sleeves(c, s, [[-.9, U + F - 4.8, 3.6, 2.9, white, {mid: 3.1}], [U + F - 5, U + F + .1, 3.8, 3.9, navy], [U + F - 5.2, U + F - 4.4, 4, 4, gold], [U + F - 3.4, U + F - 2.8, 4, 4, gold], [U + F - 1.8, U + F - 1.2, 4, 4, gold]])
    epaulettes(c, s, {paint: gold, trim: dye('#ffcf6a', {r: .3, m: .6}), fringe: 5.6, fringeA: gold, fringeB: dye('#ffd98a', {r: .4, m: .4}), w: 5.1, out: 2.6, up: 2.6, tilt: .16})
    strap(c, s, t, {a: gold, b: navy})
    // The best hat in the harbour: as wide as the boat and worn across it.
    wearHat(c, s, {y: 5.4, z: -.4, pitch: -.1, roll: -.06}, () => {
      const nav = dye('#16245e', {r: .6}), prof = x => 13.4 * Math.max(0, 1 - Math.abs(x) ** 1.7) ** .62, W = 18.5
      for (const z of [1, -1]) {
        const f = (u, v) => { const x = mix(-1, 1, u), h = prof(x); return [x * W, -1.4 + Math.abs(x) ** 2 * 2.6 + h * v, z * (9.3 * Math.sqrt(Math.max(.015, 1 - x * x)) * (1 - .45 * v) + .7 + 1.5 * v * v)] }
        c.cloth(30, 7, f, .6, {paint: nav, lining: night, edge: gold, bead: .56, flip: z < 0, skin: J.hat})
      }
      c.turn([[8.7, -1.6], [8.7, 3], [6, 8], [1e-3, 8.6]], {nu: 26, paint: nav, skin: J.hat})
      c.at(c.pose(5.2, 6, 8.6, -.3, .3), () => { c.at(c.pose(0, 0, 0, Math.PI / 2), () => c.turn([[1e-3, .6], [3, .5], [3.4, 0], [3.4, -.6]], {nu: 22, paint: coral, skin: J.hat})); c.at(c.pose(0, 0, 1), () => star(c, 2.7, {paint: gold, skin: J.hat})) })
      for (const x of [-11.5, 11.5]) for (const z of [1, -1]) c.tube([[x - 2, 1.4, z * 8.6], [x + 1.4, 8.6, z * 4.8]], .7, {nv: 4, nu: 6, flat: .4, face: () => [0, 0, z], paint: gold, skin: J.hat})
      feather(c, s, [4.6, 8.4, 4.6], [[0, 0, 0], [3, 5.6, -1.6], [5.6, 10.2, -5.4], [8.4, 12.2, -10.6], [11, 10.4, -16]], 6.4, {paint: coral, tip: dye('#ff9a6a', {r: .7}), barbs: 12})
    })
    hoop(c, s, 2.2, {paint: gold, w: .44})
  },

  'mara-firebird'(c, s) {
    const hot = [dye('#ffd23f', {r: .5, g: .12}), dye('#ff9a2e', {r: .52}), dye('#f4523f', {r: .55}), dye('#d42a5e', {r: .55}), dye('#8a1f6a', {r: .55})], plum = dye('#4a1558', {r: .5})
    trousers(c, s, {paint: plum, r: {seat: 5.3, deep: 4.7, thigh: 3.4, knee: 2.5, cuff: 2.2, end: 10}})
    boots(c, s, {paint: gold, sole: hot[3], top: 13.5, shaft: 3})
    for (const [d, , n] of sides) for (let i = 0; i < 3; i++) blade(c, [[d * (s.hipX + 2.2), 11 - i, -1 - i], [d * (s.hipX + 4), 13.4 - i, -2.6 - i * 1.2], [d * (s.hipX + 5), 17 - i * 2, -4.6 - i * 1.6]], 1.2, hot[i + 1], J['shin' + n], {face: () => [d, 0, 0], nv: 5})
    const t = torso(c, s, bust(s, {hem: s.hip, hemW: 6.4, hemD: 5.4, waistW: 4.9, waistD: 4.2}), {paint: (a, v) => { const f = Math.min(a, tau - a), z = v * 5.2 + Math.abs((f * 3.4) % 1 - .5) * 1.1; return hot[clamp(4 - Math.floor(z * .86), 0, 4)] }})
    belt(c, s, t.on, s.waist - 1.4, {paint: gold, w: 1.2, skin: t.skin})
    const U = s.upper, F = s.fore
    sleeves(c, s, [[-.9, U + F - .6, 3, 2.3, hot[3]], [U + F - 2.6, U + F + .1, 2.8, 2.9, gold]])
    for (const [d, i, n] of sides) {           // feathers along the arm, like the edge of a wing
      const A = s.at('arm' + n), D = s.armDir[i]
      for (let j = 0; j < 6; j++) { const p = add(A, D, 3 + j * 2.5), l = 7.4 - j * .7; blade(c, [add(p, [0, 0, -1.4]), add(p, [d * 1.6, -1.4, -l * .6]), add(p, [d * 2, -4.2, -l])], 1.35, hot[Math.min(4, (j >> 1) + 1)], J[(3 + j * 2.5 > U ? 'fore' : 'arm') + n], {face: () => [d, .3, 0], nv: 5}) }
    }
    strap(c, s, t, {back: false, a: gold, b: plum})
    // Three rings of feathers over the shoulders.
    for (let q = 2; q >= 0; q--) {
      const N = c.q([15, 18, 21][q], 8), y = s.shoulder + 2.6 - q * 1.2, r0 = 4.2 + q * 2.1, l = 5.2 + q * 1.6
      for (let i = 0; i < N; i++) {
        const a = (i + (q % 2) * .5) / N * tau, sx = Math.sin(a), cz = Math.cos(a), front = Math.max(0, cz), m = l * (1 - .4 * front)
        const at = (r, h) => [sx * r * 1.06, h, cz * r * .86 - .2], arm = ease(5, 11, Math.abs(sx * (r0 + m)))
        blade(c, [at(r0, y), at(r0 + m * .55, y - m * .16), at(r0 + m, y - m * (.5 + .16 * ((i * 5) % 3)))], 1.75, hot[2 - q + (i % 2 ? 1 : 0)], [[J.chest, 1 - .35 * arm], [sx > 0 ? J.armL : J.armR, .35 * arm]], {up: [0, 1, 0], nv: 6})
      }
    }
    // The tail: long plumes with an eye at the end, low behind her.
    const y = s.hip + 3
    s.put('scarfA', 0, y, -5.6); s.put('scarfB', 0, y - 9, -13.5); s.put('scarfC', 0, y - 18, -20.5); s.tips = {...s.tips, scarfC: [0, -7, -8]}; s.rootTail = true
    for (let q = 0; q < 2; q++) for (let i = 0, N = q ? 6 : 7; i < N; i++) {
      const f = (i / (N - 1) - .5) * 2, L = (q ? .72 : 1) * (1 - .16 * f * f), x = f * (q ? 11 : 15), lift = q * 1.6
      const pts = [[f * 2.6, y + lift * .4, -5], [x * .34, y - 6 * L + lift, -11.5 * L - 1], [x * .72, y - 15 * L + lift, -18.6 * L], [x, y - 23 * L + lift, -25.5 * L]]
      const skin = p => chain([J.hips, J.scarfA, J.scarfB, J.scarfC], r => .18 + .82 * clamp((-r[2] - 5) / 20))(p)
      c.tube(pts, t => (q ? 1.9 : 2.2) * (.36 + .64 * ease(.1, .8, t)), {nv: 14, nu: 7, flat: .22, up: [0, .7, -.7], paint: t => hot[clamp(Math.floor(4.2 - t * 3.6 + q * .6), 0, 4)], skin})
      const e = pts[3]
      c.at(c.pose(e[0], e[1] + .5, e[2], -.75, 0, 0), () => { c.blob(0, 0, 0, 3.1, .7, 3.5, {nu: 14, nv: 7, paint: hot[1], skin}); c.blob(0, .5, .3, 2, .55, 2.3, {nu: 12, nv: 6, paint: ink.petrol, skin}); c.blob(0, .9, .6, 1, .4, 1.2, {nu: 10, nv: 5, paint: hot[0], skin}) })
    }
    // A close cap with a crest that stands from brow to nape.
    wearHat(c, s, {y: 3.4, z: -.2, pitch: -.12}, () => {
      c.turn([[8.9, -1], [9.35, .6], [8.7, 4], [5.8, 7.2], [1e-3, 8.2]], {nu: 30, smooth: 12, paint: (a, j, h) => h < .9 ? gold : hot[3], skin: J.hat})
      c.tube([[-3.2, 2.6, 8.2], [0, 2.3, 11.4], [3.2, 2.6, 8.2]], t => 1.5 * Math.sin(Math.PI * clamp(t * .9 + .05)), {nv: 10, nu: 7, paint: gold, skin: J.hat})
      s.put('plumeA', ...rel(c, [0, 7, 0])); s.put('plumeB', ...rel(c, [0, 16, -6])); s.tips = {...s.tips, plumeB: [0, 6, -7]}
      const N = 10
      for (let i = 0; i < N; i++) {
        const t = i / (N - 1), a = mix(1.02, -1.5, t), l = 12 + 8 * Math.sin(Math.PI * clamp(t * .9 + .05)), b = [0, 8 * Math.cos(a) + .4, 8.4 * Math.sin(a)], d = [0, Math.cos(a * .8), Math.sin(a * .8) - .22]
        const tip = p => { const r = unit(p); return r }, n = unit(tip(d))
        for (const x of [-1, 1]) blade(c, [add(b, [x * .5, 0, 0]), add(add(b, n, l * .55), [x * 1.6, 0, -.6]), add(add(b, n, l), [x * 3.4, -.4, -3.4])], 1.7, hot[(i + (x > 0 ? 0 : 1)) % 3 + (t > .6 ? 1 : 0)], p => { const v = clamp(Math.hypot(...sub(p, rel(c, b))) / l / 1.05); return chain([J.hat, J.plumeA, J.plumeB], () => v)(p) }, {face: () => [x, 0, .2], nv: 7})
      }
    })
    hoop(c, s, 2.1, {paint: hot[0], w: .42})
  },

  'mara-deep-water'(c, s) {
    const brass = ink.brass, sea = dye('#0d6f8c', {r: .34}), abyss = dye('#0c3560', {r: .4}), foam = dye('#a8ffe4', {r: .4, g: .3}), jelly = dye('#4fd8cc', {r: .22, g: .16}), pearl = dye('#fff2f0', {r: .12})
    trousers(c, s, {paint: abyss, r: {seat: 5.2, deep: 4.6, thigh: 3.4, knee: 2.6, cuff: 2.4, end: 11}})
    boots(c, s, {paint: brass, sole: abyss, top: 12.5, shaft: 3.3, size: 1.06, band: foam})
    const t = torso(c, s, bust(s, {hem: s.hip, hemW: 6.2, hemD: 5.2, waistW: 5}), {paint: (a, v) => Math.sin(a * 9 + Math.floor(v * 13) * Math.PI) > .72 ? jelly : sea})
    belt(c, s, t.on, s.waist - 1, {paint: brass, w: 1.3, skin: t.skin, buckle: foam})
    const U = s.upper, F = s.fore
    sleeves(c, s, [[-.9, U + F - 3.4, 3.2, 2.6, sea], [U + F - 3.6, U + F + .1, 3.2, 3.6, brass], [U + F - .4, U + F + .4, 3.8, 3.8, foam]])
    for (const [d, i, n] of sides) { const A = s.at('arm' + n), D = s.armDir[i]; c.tube([add(add(A, D, U - 3), [d * 2.2, 0, -1]), add(add(A, D, U + 1), [d * 5.4, 2, -3.6]), add(add(A, D, U + F - 3), [d * 2.4, .4, -1])], q => 2.6 * Math.sin(Math.PI * q) + .1, {nv: 10, nu: 6, flat: .2, face: () => [0, .4, 1], paint: jelly, skin: J['fore' + n]}) }
    strap(c, s, t, {back: false, a: foam, b: abyss})
    // The diver's collar: a wide brass yoke with bolts and a rope of pearls.
    c.at(c.pose(0, s.shoulder + .4, 0), () => c.turn([[3.9, 3.8], [4.6, 3.9], [5.2, 2.9], [8, 1.5], [10.4, -1.2], [11, -3.4], [10.6, -4], [9.6, -3.4]], {nu: 40, smooth: 18, sz: .8, paint: brass, skin: p => { const q = ease(6.5, 11, Math.abs(p[0])) * .3; return [[J.chest, 1 - q], [p[0] > 0 ? J.armL : J.armR, q]] }}))
    for (let i = 0; i < 10; i++) { const a = (i + .5) / 10 * tau; c.blob(Math.sin(a) * 9.9, s.shoulder + .2, Math.cos(a) * 7.9, .95, .8, .95, {nu: 9, nv: 6, paint: gold, skin: J.chest}) }
    for (let i = 0, N = c.q(22, 10); i < N; i++) { const a = i / N * tau; c.blob(Math.sin(a) * 11.2, s.shoulder - 3.4, Math.cos(a) * 9, 1.05, 1.05, 1.05, {nu: 8, nv: 6, paint: pearl, skin: J.chest}) }
    // A jellyfish for a skirt, with arms that drift behind.
    skirt(c, s, [[s.hip + 3.4, 5.6, 4.9], [s.hip + 1.6, 8.6, 7.8], [s.hip - 2.6, 11.4, 10.6, 0, -.6], [s.hip - 7.4, 12, 11.2, 0, -.9]], {nu: 54, nv: 12, folds: 12, deep: .035, paint: (u, v) => v > .86 ? foam : Math.floor(u * 24) % 2 ? jelly : sea, lining: abyss, edge: foam, stride: .34, swing: .5, hem: (a, v) => v > .7 ? -1.5 * Math.abs(Math.sin(a * 6)) * (v - .7) / .3 : 0})
    const y = s.hip - 5
    s.put('scarfA', 0, y, -9); s.put('scarfB', 0, y - 8, -12); s.put('scarfC', 0, y - 15, -15); s.tips = {...s.tips, scarfC: [0, -6, -3]}
    for (let i = 0; i < 7; i++) { const f = (i - 3) / 3, x = f * 9.4, z = -9.6 + 5.4 * f * f, l = 20 - 5 * Math.abs(f) + (i % 2) * 3; c.tube([[x, y, z], [x * 1.1 + 1.2, y - l * .32, z - 2], [x * 1.12 - 1.2, y - l * .66, z - 3.6], [x * 1.25 + .8, y - l, z - 6]], q => (i % 2 ? .85 : 1.35) * (1 - .62 * q), {nv: 16, nu: 6, flat: .4, up: [0, 0, 1], paint: i % 2 ? foam : jelly, skin: p => chain([J.hips, J.scarfA, J.scarfB, J.scarfC], r => .2 + .8 * clamp((y - r[1]) / 22))(p)}) }
    // The helmet, worn open, its window pushed up and its air line still on.
    wearHat(c, s, {y: 3.6, z: -.6, pitch: -.1}, () => {
      c.turn([[9.2, -1.6], [10.2, -1.2], [10.4, 0], [10, .8], [10.2, 3.4], [9, 7.4], [5.6, 10.4], [1e-3, 11.4]], {nu: 40, smooth: 18, paint: (a, j, h) => h < .5 ? gold : brass, skin: J.hat})
      c.at(c.pose(0, 9, 8.4, -.72), () => {
        c.at(c.pose(0, 0, 0, Math.PI / 2), () => c.turn([[4.6, -1.2], [5.9, -.8], [6.1, .5], [5.3, 1.2], [4.6, .8]], {nu: 34, paint: gold, skin: J.hat}))
        c.blob(0, 0, .2, 4.8, 4.8, .9, {nu: 24, nv: 10, paint: dye('#6ff0dc', {r: .04, g: .3}), skin: J.hat})
        for (let i = 0; i < 6; i++) { const a = i / 6 * tau; c.blob(Math.sin(a) * 5.4, Math.cos(a) * 5.4, 1.1, .62, .62, .5, {nu: 8, nv: 5, paint: brass, skin: J.hat}) }
      })
      for (const [d] of sides) c.at(c.pose(d * 9.6, 4.2, 0, 0, d * Math.PI / 2), () => { c.at(c.pose(0, 0, 0, Math.PI / 2), () => c.turn([[2.4, -.8], [3.3, -.5], [3.4, .6], [2.6, .9]], {nu: 22, paint: gold, skin: J.hat})); c.blob(0, 0, .2, 2.5, 2.5, .6, {nu: 14, nv: 7, paint: foam, skin: J.hat}) })
      const pts = [[0, 10.6, -3], [0, 14.4, -7], [3.4, 12, -13.6], [5.4, 3, -17.4], [4, -6, -17], [2.4, -13, -12]]
      s.put('plumeA', ...rel(c, pts[0])); s.put('plumeB', ...rel(c, pts[2])); s.tips = {...s.tips, plumeB: [1, -10, -3]}
      const q = pts.map(p => rel(c, p))
      c.tube(pts, t => 1.25 + .2 * Math.sin(t * 90), {nv: 40, nu: 8, paint: t => Math.floor(t * 20) % 2 ? foam : abyss, skin: p => { let b = 0, e = 1e9; for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) { const g = Math.hypot(...sub(add(mul(q[i], 1 - j / 5), q[i + 1], j / 5), p)); if (g < e) { e = g; b = (i + j / 5) / 5 } } return chain([J.hat, J.plumeA, J.plumeB], () => ease(.05, .55, b))(p) }})
    })
    for (const [d] of sides) for (let i = 0; i < 3; i++) c.blob(d * 9.5, s.head - 3.6 - i * 2, -.2, 1 + i * .12, 1 + i * .12, 1 + i * .12, {nu: 9, nv: 6, paint: pearl, skin: J.head})
  },

  // ---- found, earned and borrowed -------------------------------------------------
  'mara-pyjama'(c, s) {
    const a = dye('#fff0c8', {r: .85}), b = dye('#6fb6e8', {r: .85}), st = (q, y) => Math.abs(Math.sin(q * 6.5)) > .62 ? b : a
    trousers(c, s, {paint: b, stripe: [[a, 1, 0]], r: {seat: 6.4, deep: 5.6, thigh: 4.3, knee: 3.9, cuff: 4.1, end: 5.4}, cuffs: coral})
    boots(c, s, {paint: dye('#ff9aa8', {r: .9}), sole: ivory, top: 6, size: 1.14})
    for (const [d, , n] of sides) { const x = d * (s.hipX + .5); for (const e of [1, -1]) blade(c, [[x + e * 1.2, 5.4, 4], [x + e * 1.8, 9, 3], [x + e * 2.6, 11.6, .6]], 1.2, e > 0 ? ivory : dye('#ff9aa8', {r: .9}), J['foot' + n], {nv: 5, face: () => [0, 0, 1], flat: .4}); c.blob(x, 3.9, 6.6, .7, .55, .5, {nu: 7, nv: 5, paint: coral, skin: J['foot' + n]}) }
    const t = torso(c, s, bust(s, {w: 1.12, hem: s.hip - 6, hemW: 7.8, hemD: 6.9, waistW: 6.5, waistD: 5.6}), {paint: (q, v) => v < .06 ? coral : Math.min(q, tau - q) < .06 ? coral : st(q, v), nu: 44})
    row(c, t, s, 0, s.hip - 3, 5, 3.3, .85, coral)
    const U = s.upper, F = s.fore
    sleeves(c, s, [[-1.1, U + F - 1.6, 4.1, 3.6, b, {mid: 3.8}], [U + F - 1.8, U + F - .2, 3.9, 4, coral]])
    collar(c, s, {paint: a, lining: b, edge: coral, h: 4, r: 4, flare: 3.6, gap: .5, y: .8})
    strap(c, s, t, {a: ivory, b: coral, moon: ivory})
    wearHat(c, s, {y: 4.2, z: -.7, pitch: -.12, roll: -.08}, () => {     // the cap that fell asleep first
      c.turn([[8.9, -1.2], [10, -.4], [10.1, 1.4], [9.2, 2.2]], {nu: 34, paint: ivory, skin: J.hat})
      const pts = [[0, 1.2, 0], [.6, 8, -1.4], [4.6, 13.6, -5], [11, 13, -10], [15, 6.4, -13.4], [15.6, -3, -14.4], [14.4, -11, -13.6]], q = pts.map(p => rel(c, p))
      const skin = p => { let m = 0, e = 1e9; for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) { const g = Math.hypot(...sub(add(mul(q[i], 1 - j / 4), q[i + 1], j / 4), p)); if (g < e) { e = g; m = (i + j / 4) / 6 } } return chain([J.hat, J.plumeA, J.plumeB], () => ease(.1, .72, m))(p) }
      s.put('plumeA', ...q[1]); s.put('plumeB', ...q[3]); s.tips = {...s.tips, plumeB: sub(q[5], q[3])}
      c.tube(pts, v => 9.1 * (1 - v) ** .72 + 1.1, {nv: 26, nu: 16, paint: v => Math.floor(v * 11) % 2 ? a : coral, skin})
      mass(c, Array.from({length: 9}, (_, i) => { const y = 1 - 2 * (i + .5) / 9, r = Math.sqrt(1 - y * y), w = i * 2.4; return [...[14, -13, -13.4].map((v, j) => v + [Math.sin(w) * r, y, Math.cos(w) * r][j] * 1.6), 1.6] }), .8, .95, ivory, skin)
    })
  },

  'mara-oilskin'(c, s) {
    const y1 = dye('#ffc21f', {r: .26}), y2 = dye('#f09a12', {r: .3}), navy = dye('#1d2f74', {r: .6})
    trousers(c, s, {paint: navy, r: {end: 13}})
    boots(c, s, {paint: dye('#1fa294', {r: .2}), sole: ivory, top: 16, shaft: 3.7, size: 1.06, band: dye('#8ff0d8', {r: .3})})
    const t = torso(c, s, bust(s, {w: 1.1, hem: s.hip, hemW: 7.2, waistW: 6.2, waistD: 5.3}), {paint: (a) => Math.min(a, tau - a) < .1 ? y2 : y1})
    // A bell of a coat, wide enough to keep the drum dry.
    s.put('tailL', 3, s.hip + 1, -5.4); s.put('tailR', -3, s.hip + 1, -5.4)
    const len = 23, skin = p => { const v = clamp((s.hip + 3 - p[1]) / len), side = ease(-3, 3, p[0]), back = ease(3, -4, p[2]); return [[J.hips, 1 - v * .85], [J.tailL, v * .85 * side * back], [J.tailR, v * .85 * (1 - side) * back], [p[0] > 0 ? J.legL : J.legR, v * .85 * (1 - back)]] }
    s.tips = {...s.tips, tailL: [1, -14, -3], tailR: [-1, -14, -3]}
    skirt(c, s, [[s.hip + 3, 7.2, 6.1], [s.hip - 4, 9.6, 8.6, 0, -.4], [s.knee, 13, 11.8, 0, -1.2], [s.hip + 3 - len, 15.4, 14, 0, -2]], {open: .3, nu: 52, nv: 14, folds: 7, deep: .045, paint: (u, v) => v > .93 ? y2 : y1, lining: navy, edge: y2, skin})
    // Storm flap over the shoulders.
    c.cloth(40, 7, (u, v) => { const a = .14 + u * (tau - .28), r = mix(4.2, 11.6, v ** .8); return [Math.sin(a) * r * 1.02, s.shoulder + 2.4 - v * (7.4 + 2.6 * Math.max(0, -Math.cos(a))), Math.cos(a) * r * .82 - .3] }, .5, {paint: y1, lining: navy, edge: y2, bead: .44, flip: true, skin: p => { const q = ease(5.5, 11, Math.abs(p[0])) * .42; return [[J.chest, 1 - q], [p[0] > 0 ? J.armL : J.armR, q]] }})
    row(c, t, s, .16, s.waist - 3, 3, 3.4, .95, navy)
    const U = s.upper, F = s.fore
    sleeves(c, s, [[-1, U + F - 1.8, 3.9, 3.5, y1], [U + F - 2, U + F + .1, 3.9, 4, y2]])
    strap(c, s, t, {back: false, a: ivory, b: navy})
    collar(c, s, {paint: y1, lining: navy, edge: y2, h: 4.2, r: 4.1, flare: 1.4, gap: .4, y: 1.4})
    wearHat(c, s, {y: 4.4, z: -.2, pitch: -.1}, () => {  // sou'wester: short in front, a spout behind
      const fall = (a, r) => r > 9 ? (r - 9) * (-.2 - .95 * Math.max(0, -Math.cos(a)) ** 1.5 + .1 * Math.max(0, Math.cos(a))) : 0
      c.turn([[8.8, -.8], [9.2, .4], [9, 3.4], [7.6, 6.8], [4.4, 8.8], [1e-3, 9.4]], {nu: 36, smooth: 14, paint: y1, skin: J.hat})
      c.cloth(46, 6, (u, v) => { const a = u * tau, reach = 4 + 6.4 * Math.max(0, -Math.cos(a)) ** 1.4 + .8 * Math.abs(Math.sin(a)), r = 8.9 + reach * v; return [Math.sin(a) * r, -.2 + fall(a, r), Math.cos(a) * r] }, .5, {paint: y1, lining: navy, edge: y2, bead: .42, wrap: true, flip: true, skin: J.hat})
      c.ring(9.25, .5, {y: 1.2, nv: 36, nu: 6, paint: navy, skin: J.hat})
      for (let i = 0; i < 4; i++) { const a = i / 4 * tau + .6; c.tube([[Math.sin(a) * 9.1, 3, Math.cos(a) * 9.1], [Math.sin(a) * 6.6, 7.4, Math.cos(a) * 6.6], [0, 9.6, 0]], .26, {nv: 7, nu: 5, paint: y2, skin: J.hat}) }
    })
    for (const [d] of sides) c.blob(d * 9.4, s.head - 3.6, -.2, 1.1, 1.5, 1.1, {nu: 10, nv: 7, paint: dye('#8ff0d8', {r: .1}), skin: J.head})
  },

  'mara-baker'(c, s) {
    const white = dye('#fff8ec', {r: .85}), check = [dye('#3a4fa0', {r: .8}), dye('#e8ecff', {r: .8})], crust = dye('#d98a4a', {r: .7})
    trousers(c, s, {paint: check[0], r: {seat: 5.9, deep: 5.1, thigh: 4, knee: 3.5, cuff: 3.6, end: 6.6}, cuffs: check[1]})
    for (const [d, , n] of sides) for (let i = 0; i < 4; i++) { const y = 9.4 + i * 4.6; c.at(c.pose(d * s.hipX, y, .1), () => c.ring(3.5 + i * .12, .62, {paint: check[1], skin: J[(y > s.knee ? 'leg' : 'shin') + n], nv: 18, nu: 5, sides: 10})) }
    boots(c, s, {paint: crust, sole: ivory, top: 8, size: 1.05})
    const t = torso(c, s, bust(s, {w: 1.06, hem: s.hip - 3, hemW: 7.2, waistW: 5.8}), {paint: white})
    row(c, t, s, .3, s.waist + 1.4, 3, 2.9, .85, coral)
    const U = s.upper
    sleeves(c, s, [[-1, U - .6, 3.7, 3.5, white, {mid: 3.6}], [U - 2.4, U + .2, 4.2, 4.3, white]])
    forearms(c, s, U - 1)
    c.ring(4.1, 1.2, {y: s.shoulder + 1.9, sz: .95, lift: a => -1 * Math.cos(a), nv: 32, nu: 9, paint: coral, skin: J.chest})
    blade(c, [[0, s.shoulder + .4, 5], [.8, s.shoulder - 2, 6.6], [1, s.shoulder - 5.4, 6.9]], 1.5, coral, J.chest, {face: () => [0, 0, 1]})
    // Apron: a bib in front and the biggest bow on the street behind.
    c.cloth(16, 14, (u, v) => { const y = mix(s.shoulder - 3, 11, v), w = v < .42 ? .62 + v * .5 : 1.75, a = (u - .5) * 2 * w; const p = v < .42 ? t.on(a, y, .5) : [Math.sin(a) * (7.4 + v * 2.6), y, Math.cos(a) * (6.6 + v * 2.4) + .3]; return p }, .4, {paint: (u, v) => v > .94 ? coral : white, lining: white, edge: coral, flip: true, bead: .3, skin: p => p[1] > s.waist ? t.skin(p) : skirtSkin(s)(p)})
    c.tube(Array.from({length: 18}, (_, i) => t.on(i / 18 * tau, s.waist - .6, .5)), 1.5, {closed: true, nv: 40, nu: 8, flat: .3, square: 3, face: (q, p) => [p[0], 0, p[2]], paint: coral, skin: t.skin})
    const b = add(t.on(Math.PI, s.waist - .4, .8), [0, 0, -.6]), hipSkin = t.skin
    s.put('tailL', ...b); s.put('tailR', ...b); s.tips = {...s.tips, tailL: [3, -11, -3], tailR: [-3, -11, -3]}
    for (const d of [1, -1]) {
      c.tube([b, add(b, [d * 4.6, 3.6, -2.4]), add(b, [d * 9.4, 2.4, -2.6]), add(b, [d * 8.4, -2.4, -2.2]), add(b, [d * 3.6, -1.6, -1.4]), b], 1.5, {nv: 24, nu: 8, flat: .36, up: [0, 0, 1], paint: coral, skin: hipSkin})
      c.tube([b, add(b, [d * 2.4, -5.4, -2.4]), add(b, [d * 4.4, -11, -3]), add(b, [d * 4.8, -16.5, -4])], q => 1.2 + 1.1 * q, {nv: 16, nu: 8, flat: .22, face: () => [0, 0, 1], paint: coral, skin: p => { const q = ease(0, 6, b[1] - p[1]); return [[J.hips, 1 - q], [d > 0 ? J.tailL : J.tailR, q]] }})
    }
    c.blob(...b, 1.9, 1.9, 1.5, {nu: 12, nv: 8, paint: coral, skin: hipSkin})
    strap(c, s, t, {back: false, a: gold, b: check[0]})
    wearHat(c, s, {y: 5.2, z: -.2, pitch: -.14, roll: -.1}, () => {     // risen twice
      c.turn([[8.7, -1.2], [9.1, 0], [8.9, 5], [8.7, 5.4]], {nu: 34, paint: (a, j, h) => h < .2 ? coral : white, skin: J.hat})
      const puffs = [[0, 9.4, 0, 9, 5.2, 8.6]]
      for (let i = 0; i < 8; i++) { const a = i / 8 * tau; puffs.push([Math.sin(a) * 7.6, 9.8 + (i % 2) * 1.2, Math.cos(a) * 7.2, 4.6]) }
      for (let i = 0; i < 4; i++) { const a = i / 4 * tau + .5; puffs.push([Math.sin(a) * 3.6, 14, Math.cos(a) * 3.4, 4.2]) }
      mass(c, puffs, 1.1, 1.25, white, J.hat)
    })
    hoop(c, s, 2.2, {paint: gold, w: .42})
  },

  'mara-tram'(c, s) {
    const tram = dye('#147a78', {r: .6}), dark = dye('#0f4a56', {r: .6}), cream = dye('#ffe9b8', {r: .7}), leather = dye('#b8602e', {r: .4})
    trousers(c, s, {paint: dark, stripe: [[cream, .7, 0]], r: {seat: 5.6, deep: 4.9, thigh: 3.8, knee: 3.2, cuff: 3.2, end: 6.4}})
    boots(c, s, {paint: ink.patent, sole: cream, top: 8.4, size: 1.02})
    const t = torso(c, s, bust(s, {hem: s.hip, hemW: 6.9, waistW: 5.2}), {paint: (a, v) => tram})
    // A flared tunic with two cream lines round the hem, like the side of the car.
    s.put('tailL', 3, s.hip + 1, -5.4); s.put('tailR', -3, s.hip + 1, -5.4); s.tips = {...s.tips, tailL: [1, -10, -2], tailR: [-1, -10, -2]}
    skirt(c, s, [[s.hip + 2.4, 6.8, 5.8], [s.hip - 3, 9, 8, 0, -.3], [s.hip - 10.5, 12.4, 11.2, 0, -.9]], {open: .12, nu: 56, nv: 14, folds: 10, deep: .05, paint: (u, v) => v > .9 || (v > .74 && v < .82) ? cream : tram, lining: coral, edge: gold, skin: p => { const v = clamp((s.hip + 2.4 - p[1]) / 12), side = ease(-3, 3, p[0]), back = ease(2, -4, p[2]) * .8; return [[J.hips, 1 - v * .8], [J.tailL, v * .8 * side * back], [J.tailR, v * .8 * (1 - side) * back], [p[0] > 0 ? J.legL : J.legR, v * .8 * (1 - back)]] }})
    for (const d of [1, -1]) c.tube(Array.from({length: 10}, (_, i) => t.on(d * .5, mix(s.hip + 1, s.shoulder + .6, i / 9), .06)), .34, {nv: 16, nu: 6, paint: cream, skin: t.skin})
    row(c, t, s, .3, s.waist + .4, 3, 3, .9, gold)
    belt(c, s, t.on, s.waist - 1.6, {paint: leather, w: 1.4, lift: .3, skin: t.skin, buckle: gold})
    collar(c, s, {paint: dark, lining: coral, edge: gold, h: 3.6, r: 3.8, flare: .5, gap: .3})
    const U = s.upper, F = s.fore
    sleeves(c, s, [[-.9, U + F - 3.6, 3.5, 2.8, tram, {mid: 3}], [U + F - 3.8, U + F + .1, 3.4, 3.5, dark], [U + F - 3.9, U + F - 3.2, 3.6, 3.6, cream], [U + F - 2.2, U + F - 1.5, 3.65, 3.65, cream]])
    epaulettes(c, s, {paint: dark, trim: gold, w: 3.8, out: .9, up: 1.9})
    strap(c, s, t, {a: cream, b: leather, moon: gold})
    // Ticket satchel on the right hip, with the roll running out behind her.
    const b = [-9.6, s.hip + .6, -3]
    c.at(c.pose(...b, 0, -.3), () => { c.blob(0, 0, 0, 2.3, 4.2, 4.6, {square: 4, nu: 18, nv: 12, paint: leather, skin: J.hips}); c.blob(-.4, 1.6, 0, 2.3, 2.9, 4.8, {square: 4, nu: 18, nv: 10, paint: dye('#8a3f22', {r: .4}), skin: J.hips}); c.blob(-2.6, .4, 0, .6, .9, .9, {nu: 9, nv: 6, paint: gold, skin: J.hips}) })
    streamer(c, s, [-10, s.hip + 3.6, -6], [[0, 0, 0], [-2.6, 2.6, -6], [-1.4, -.8, -12.6], [-4, -4.6, -19]], 2, t => Math.floor(t * 9) % 2 ? dye('#ffd27a', {r: .8}) : dye('#fff3d6', {r: .8}), {root: J.hips, taper: () => 1.9})
    wearHat(c, s, {y: 6, z: .2, pitch: -.12, roll: -.08}, () => {
      const lift = (a, r, y) => Math.max(0, y) * .13 * Math.cos(a) * Math.min(1, r / 8)
      c.turn([[8.5, -1.2], [8.9, -.6], [8.8, 2.4], [8.6, 2.6], [8.2, 8.4], [7.4, 9.2], [1e-3, 8.8]], {nu: 38, lift, paint: (a, j, y) => y < 2.2 ? dark : tram, skin: J.hat})
      for (const y of [2.5, 8.6]) c.ring(y < 3 ? 8.9 : 8.1, .42, {y, lift: a => y * .13 * Math.cos(a), nv: 38, nu: 6, paint: cream, skin: J.hat})
      visor(c, 8.5, 5, {y: -.8, drop: 1.6, paint: ink.patent, edge: gold, angle: 1.1})
      c.at(c.pose(0, 6.2, 9, -.06), () => { c.blob(0, 0, 0, 2.4, 2.4, .7, {nu: 16, nv: 8, paint: gold, skin: J.hat}); c.blob(0, 0, .6, 1.5, 1.5, .4, {nu: 12, nv: 6, paint: dye('#ffe9a0', {r: .3, g: .8}), skin: J.hat}) })
    })
    hoop(c, s, 1.9, {paint: gold, w: .4})
  },

  'mara-lamplighter'(c, s) {
    const coat = dye('#5a3a78', {r: .8}), must = dye('#e8a02c', {r: .85}), moss = dye('#2f8f7a', {r: .85}), brick = dye('#c8523a', {r: .85}), wood = dye('#d09a58', {r: .6}), glow = dye('#ffc25a', {r: .5, g: 1})
    trousers(c, s, {paint: dye('#33285e', {r: .85}), r: {seat: 5.8, deep: 5, thigh: 3.9, knee: 3.2, cuff: 2.9, end: 9}})
    boots(c, s, {paint: dye('#8a4a30', {r: .5}), sole: night, top: 11.5, shaft: 3.4, band: must})
    const t = torso(c, s, bust(s, {hem: s.hip - 2, hemW: 7, waistW: 5.6}), {paint: (a, v) => Math.min(a, tau - a) < .34 ? must : coat})
    row(c, t, s, 0, s.waist - 1, 4, 2.8, .8, brick)
    belt(c, s, t.on, s.waist - 2.6, {paint: brick, w: 1.3, lift: .25, skin: t.skin, buckle: gold})
    const U = s.upper, F = s.fore
    sleeves(c, s, [[-1, U + F - 2.4, 3.7, 3, coat], [U + F - 2.6, U + F, 3.5, 3.7, must]])
    for (const [, i, n] of sides) { const p = add(s.at('arm' + n), s.armDir[i], U + .4); c.blob(p[0] + (i ? -1 : 1) * 1.2, p[1], p[2] - 1.4, 2.3, 2.4, 2.1, {square: 3, nu: 12, nv: 8, paint: moss, skin: J['fore' + n]}) }
    // A short cape cut from three old coats, patched with a fourth.
    const patch = [coat, must, moss, coat, brick, coat, moss]
    c.cloth(48, 9, (u, v) => { const a = .5 + u * (tau - 1), r = mix(4.3, 12.8, v ** .72); return [Math.sin(a) * r, s.shoulder + 2.2 - v * 13.5 + (v > .9 ? .9 * Math.sin(a * 8) : 0), Math.cos(a) * r * .84 - .4 - v] }, .5, {paint: (u, v) => patch[(Math.floor(u * 9) + Math.floor(v * 3) * 3) % 7], lining: brick, edge: must, flip: true, skin: p => { const v = clamp((s.shoulder + 2 - p[1]) / 14), q = ease(6, 12, Math.abs(p[0])) * .4; return [[J.chest, 1 - q - v * .25], [J.skirt, v * .25], [p[0] > 0 ? J.armL : J.armR, q]] }})
    strap(c, s, t, {back: false, a: must, b: night})
    // The ladder rides on her back.
    c.at(c.pose(0, s.waist + 3.6, -12.6, .14, 0, .16), () => {
      for (const x of [-3.5, 3.5]) c.loft([x, -21, 0], [x * .78, 23, 0], [[0, .85, .7, 0, 0, 4], [1, .75, .6, 0, 0, 4]], {nu: 10, nv: 2, paint: wood, skin: J.chest})
      for (let i = 0; i < 7; i++) { const y = -17.4 + i * 6, w = mix(3.5, 2.8, i / 6); c.tube([[-w, y, 0], [w, y, 0]], .62, {nv: 2, nu: 7, paint: i % 2 ? wood : dye('#e8b878', {r: .6}), skin: J.chest}) }
      for (const x of [-3.5, 3.5]) c.blob(x, -21, 0, 1.2, 1, 1.1, {nu: 9, nv: 6, paint: brick, skin: J.chest})
    })
    streamer(c, s, [4, s.shoulder + 1.6, -3.4], [[0, 0, 0], [3.4, -2, -5], [5.8, -5.4, -10], [7, -9.6, -15]], 2.2, must)
    c.ring(4.3, 1.3, {y: s.shoulder + 2, sz: .95, lift: a => -.9 * Math.cos(a), nv: 32, nu: 9, paint: must, skin: J.chest})
    wearHat(c, s, {y: 5.4, z: 0, pitch: -.1, roll: -.12}, () => {      // a tall hat with the lamp still in it
      c.turn([[8.4, -.4], [8.7, .2], [8.5, 2.4], [8.4, 2.6], [8, 10], [8.6, 10.8], [7.6, 11.2], [1e-3, 11]], {nu: 36, paint: (a, j, y) => y < 2.3 ? must : coat, skin: J.hat})
      c.turn([[8, -.5], [12, 0], [13.2, .8], [12.6, 1.1], [8.4, .5]], {nu: 40, lift: (a, r) => r > 9 ? .5 * Math.sin(a * 2 + .4) : 0, paint: coat, skin: J.hat})
      c.loft([-4, 5.4, 7.6], [-1, 9, 7.4], [[0, 1.6, .4, 0, 0, 4], [1, 1.6, .4, 0, 0, 4]], {nu: 10, nv: 1, paint: moss, skin: J.hat})
      c.turn([[5, 11], [5, 12], [4.2, 12.2]], {nu: 8, paint: gold, skin: J.hat})
      c.turn([[4, 12], [5, 18.6]], {nu: 6, paint: glow, skin: J.hat})
      for (let i = 0; i < 6; i++) { const a = i / 6 * tau; c.tube([[Math.sin(a) * 4.1, 12, Math.cos(a) * 4.1], [Math.sin(a) * 5.1, 18.8, Math.cos(a) * 5.1]], .34, {nv: 2, nu: 5, paint: night, skin: J.hat}) }
      c.turn([[5.8, 18.6], [5.9, 19.4], [3, 22.2], [1.2, 23], [1.2, 24.4], [1e-3, 25]], {nu: 18, paint: night, skin: J.hat})
    })
    hoop(c, s, 1.9, {paint: gold, w: .4})
  },

  'mara-rigger'(c, s) {
    const sail = dye('#fff0d4', {r: .85}), sea = dye('#2a56b0', {r: .8}), red = dye('#e8482f', {r: .8}), rope = [dye('#eccf94', {r: .9}), dye('#cfa35e', {r: .9})], vest = dye('#1f8f6e', {r: .7})
    trousers(c, s, {paint: sail, r: {seat: 5.9, deep: 5.1, thigh: 4.2, knee: 4, cuff: 5.2, end: 7.4}, cuffs: red})
    boots(c, s, {paint: dye('#7a3f2a', {r: .5}), sole: rope[0], top: 7, size: 1.02})
    const t = torso(c, s, bust(s, {hem: s.hip + 1.6, hemW: 6.2, hemD: 5.2, waistW: 5.2}), {nv: 30, paint: (a, v) => { const f = Math.min(a, tau - a); return f > .62 + .1 * v && v > .06 ? vest : Math.floor(v * 10) % 2 ? sail : sea }})
    for (const d of [1, -1]) c.tube(Array.from({length: 11}, (_, i) => t.on(d * (.62 + .1 * i / 10), mix(s.hip + 2.4, s.shoulder + 1.2, i / 10), .1)), .46, {nv: 18, nu: 6, paint: gold, skin: t.skin})
    c.tube(Array.from({length: 16}, (_, i) => t.on(i / 16 * tau, s.waist - 1.4, .3)), 1.7, {closed: true, nv: 38, nu: 8, flat: .4, face: (q, p) => [p[0], 0, p[2]], paint: red, skin: t.skin})
    const U = s.upper
    sleeves(c, s, [[-1, 2, 3.4, 3.3, sail], [1.8, 4.2, 3.35, 3.2, sea], [4, 6.4, 3.25, 3.1, sail], [5.8, 8, 3.7, 3.7, sail]])
    forearms(c, s, 6.6)
    for (const [, i, n] of sides) c.loft(add(s.at('hand' + n), s.armDir[i], -3), add(s.at('hand' + n), s.armDir[i], -.4), [[0, 2.35], [1, 2.3]], {nu: 16, nv: 3, paint: rope[1], skin: J['fore' + n]})
    // A working coil over one shoulder: fat turns you can count from behind.
    for (let j = 0; j < 4; j++) {
      const w = j * 1.55 - 2.3
      c.tube(Array.from({length: 18}, (_, i) => { const a = i / 18 * tau, p = t.on(a, mix(t.y0, t.y1, .5 + .4 * Math.sin(a + .15)), 1.1 + (j % 2) * .5); return [p[0] + w * .25, p[1] + w * .85 * (Math.abs(Math.sin(a)) > .9 ? .5 : 1), p[2]] }), .98, {closed: true, nv: 46, nu: 7, paint: rope[j % 2], skin: t.skin})
    }
    const b = add(t.on(Math.PI, s.waist + 2, 1.4), [-3.4, 0, -1])
    for (let j = 0; j < 5; j++) c.at(c.pose(b[0], b[1] - 1 + j * 1.1, b[2], 0, 0, .5), () => c.ring(2.1, .62, {sz: .8, nv: 16, nu: 6, sides: 10, paint: rope[(j + 1) % 2], skin: t.skin}))
    strap(c, s, t, {back: false, a: gold, b: dye('#7a3f2a', {r: .5})})
    c.tube([[7.4, s.hip + 2, 2], [8.4, s.hip - 2.4, 2], [8.2, s.hip - 6.4, 1.8]], [.8, .42], {nv: 6, nu: 7, paint: ink.silver, skin: [[J.hips, .6], [J.legL, .4]]})   // marlinspike
    wearHat(c, s, {y: 2.4, z: -.8, pitch: -.14}, () => {                // a spotted headscarf, knotted at the back
      mass(c, [[0, 3.6, -1, 10, 8, 9.2]], 1, 1.05, red, J.hat)
      c.ring(9.8, 1, {y: .4, sz: .98, lift: a => 2.4 * Math.cos(a), nv: 40, nu: 8, paint: gold, skin: J.hat})
      for (let i = 0; i < 12; i++) { const a = i * 2.4, v = .25 + .65 * (i / 12), r = Math.sqrt(1 - v * v); c.blob(Math.sin(a) * r * 9.8, 3.6 + v * 7.9, Math.cos(a) * r * 9 - 1, 1.1, 1.1, 1.1, {nu: 8, nv: 6, paint: sail, skin: J.hat}) }
      c.blob(0, 1, -10.4, 2.2, 1.9, 1.8, {nu: 12, nv: 8, paint: red, skin: J.hat})
      for (const d of [1, -1]) {
        const root = [d * .8, 1, -11], pts = [[0, 0, 0], [d * 4.4, 1.6, -4.4], [d * 8.4, -2.4, -8], [d * 10.6, -8, -10.6]].map(p => add(root, p))
        if (d > 0) { s.put('plumeA', ...rel(c, root)); s.put('plumeB', ...rel(c, [0, .4, -16])); s.tips = {...s.tips, plumeB: [0, -5, -5]} }
        c.tube(pts, t => 1.1 + 1.9 * Math.sin(Math.PI * clamp(t * .8 + .1)), {nv: 14, nu: 8, flat: .24, up: [0, 1, .3], paint: t => t > .86 ? gold : red, skin: p => chain([J.hat, J.plumeA, J.plumeB], () => ease(0, 10, Math.hypot(...sub(p, rel(c, root)))))(p)})
      }
    })
    hoop(c, s, 2.6, {paint: gold, w: .5})
  },

  'mara-tails'(c, s) {
    const black = dye('#1d1a46', {r: .45}), satin = dye('#5a4fc0', {r: .16}), white = dye('#fff8ec', {r: .7})
    trousers(c, s, {paint: black, stripe: [[satin, .8, 0]], r: {seat: 5.4, deep: 4.8, thigh: 3.5, knee: 2.9, cuff: 2.7, end: 6}})
    boots(c, s, {paint: ink.patent, sole: coral, top: 7.6, size: .98})
    for (const [d, , n] of sides) c.blob(d * s.hipX, 5.4, 1.6, 2.5, 2, 3, {nu: 14, nv: 8, paint: white, skin: J['foot' + n]})
    const t = torso(c, s, bust(s, {hem: s.hip + 1, hemW: 6.3, hemD: 5.3, waistW: 4.9, waistD: 4.2, topW: 8}), {paint: (a, v) => { const f = Math.min(a, tau - a); return f < .3 + .42 * v ? white : black }})
    row(c, t, s, .17, s.waist - 1.2, 3, 2.6, .66, gold)
    for (const d of [1, -1]) c.cloth(5, 12, (u, v) => t.on(d * (.3 + .3 * v + u * (.18 + .5 * Math.sin(Math.PI * Math.min(1, v * .85 + .08)))), mix(s.waist - .6, s.shoulder + 1.5, v), .42), .4, {paint: satin, flip: d < 0, bead: .24, skin: t.skin})
    // Swallow tails to the calf, coral inside, for the turn at the end.
    tails(c, s, {len: 29, cut: .62, from: .02, to: 1.2, flare: .34, back: 4, paint: black, lining: coral, edge: coral, bead: .5})
    for (const d of [1, -1]) button(c, Object.assign([d * 2.2, s.hip + 3, -5.9], {n: [0, 0, -1]}), 1, gold, J.hips)
    c.cloth(30, 4, (u, v) => { const a = .32 + u * (tau - .64), r = 3.8 + .5 * v; return [Math.sin(a) * r, s.shoulder + 1.6 + v * 4, Math.cos(a) * r * .94 - .3] }, .4, {paint: white, flip: true, skin: J.chest})
    for (const [d] of sides) blade(c, [[0, s.shoulder + 1.8, 5.2], [d * 2.4, s.shoulder + 2.6, 5.8], [d * 4.6, s.shoulder + 1.6, 5.2]], 1.7, coral, J.chest, {face: () => [0, 0, 1], run: .7, flat: .45})
    c.blob(0, s.shoulder + 1.8, 5.7, .9, .9, .7, {nu: 9, nv: 6, paint: coral, skin: J.chest})
    const U = s.upper, F = s.fore
    sleeves(c, s, [[-1.2, U + F - 1.6, 3.7, 2.6, black, {mid: 2.9}], [U + F - 1.8, U + F + .5, 2.8, 2.9, white]])
    strap(c, s, t, {a: white, b: coral, moon: white})
    wearHat(c, s, {y: 5.6, z: .2, pitch: -.1, roll: -.16}, () => {     // the tall one
      c.turn([[8.3, -.5], [8.7, 0], [8.4, 3], [8.3, 3.2], [8, 9], [9, 15.4], [8.5, 16.2], [1e-3, 15.8]], {nu: 40, paint: (a, j, y) => y < 2.9 ? coral : black, skin: J.hat})
      c.turn([[8, -.6], [11.4, 0], [12.8, 1], [12.4, 1.5], [8.3, .5]], {nu: 44, lift: (a, r) => r > 8.6 ? (r - 8.6) * .36 * Math.sin(a) ** 2 : 0, paint: black, skin: J.hat})
      c.ring(9, .4, {y: 15.6, nv: 40, nu: 6, paint: satin, skin: J.hat}); c.ring(12.7, .32, {y: 1.2, lift: a => 4.1 * .36 * Math.sin(a) ** 2, nv: 46, nu: 6, paint: satin, skin: J.hat})
      c.at(c.pose(6.4, 3.6, 6.2, 0, .8), () => { c.blob(0, 0, 0, 2, 2, 1, {nu: 12, nv: 7, paint: dye('#ff7a66', {r: .6}), skin: J.hat}); for (let i = 0; i < 5; i++) { const a = i / 5 * tau; c.blob(Math.sin(a) * 2, Math.cos(a) * 2, -.2, 1.5, 1.5, .8, {nu: 9, nv: 6, paint: coral, skin: J.hat}) } })
    })
    hoop(c, s, 1.5, {paint: gold, w: .4})
  },

  'mara-skylight'(c, s) {
    const lead = dye('#1a2148', {r: .4}), glass = [dye('#14a888', {r: .08, g: .1}), dye('#f5a81c', {r: .08, g: .12}), dye('#e23d30', {r: .08, g: .1}), dye('#6a3fd8', {r: .08, g: .12}), dye('#1f78d8', {r: .08, g: .12})]
    trousers(c, s, {paint: lead, r: {seat: 5.3, deep: 4.7, thigh: 3.4, knee: 2.6, cuff: 2.4, end: 9}})
    boots(c, s, {paint: glass[0], sole: lead, top: 11.5, shaft: 3, band: gold})
    const pane = (a, v, n, rows, seed = 0) => { const x = ((a / tau * n) % 1 + 1) % 1, y = (v * rows) % 1; return x < .1 || y < .12 ? lead : glass[(Math.floor(a / tau * n + n) * 2 + Math.floor(v * rows) * 3 + seed) % 5] }
    const t = torso(c, s, bust(s, {hem: s.hip, hemW: 6.3, waistW: 4.9, waistD: 4.3}), {nu: 60, nv: 34, paint: (a, v) => pane(a, v, 8, 3)})
    belt(c, s, t.on, s.waist - 1.2, {paint: gold, w: 1.1, skin: t.skin})
    // Eight hanging panes instead of a hem. They turn on their own hinges.
    s.put('tailL', 4, s.hip + 2, -4); s.put('tailR', -4, s.hip + 2, -4); s.tips = {...s.tips, tailL: [2, -15, -4], tailR: [-2, -15, -4]}
    for (let i = 0; i < 9; i++) {
      const a = .62 + (i + .5) / 9 * (tau - 1.24), half = .31, len = 18 + (i % 2) * 5, side = Math.sin(a) >= 0, back = ease(.3, -.4, Math.cos(a))
      const skin = p => { const v = clamp((s.hip + 2 - p[1]) / 14) * .9; return [[J.hips, 1 - v], [side ? J.tailL : J.tailR, v * back], [side ? J.legL : J.legR, v * (1 - back)]] }
      const f = (u, v) => { const b = a + (u - .5) * 2 * half * (v > .78 ? 1 - (v - .78) * 3.2 : 1), r = 7 + 6.6 * v; return [Math.sin(b) * r * 1.02, s.hip + 2.4 - len * v, Math.cos(b) * r * .9 - .4 - v * back] }
      c.cloth(8, 10, f, .55, {paint: (u, v) => v > .3 && v < .36 || v > .66 && v < .72 || Math.abs(u - .5) < .07 ? lead : glass[(i * 2 + (v > .7 ? 3 : v > .33 ? 1 : 0) + (u > .5 ? 1 : 0)) % 5], lining: glass[(i + 3) % 5], edge: lead, bead: .46, flip: true, skin})
    }
    // Shoulders like two panes of a roof.
    for (const [d, , n] of sides) {
      const skin = [[J.chest, .62], [J['arm' + n], .38]], S = s.shoulder
      for (const z of [1, -1]) c.cloth(5, 5, (u, v) => [d * mix(3.6, 14.6, u), S + 3.4 + u * 2.2 - v * (3 + u * 2.6), z * v * (5.2 + u * 1)], .5, {paint: (u, v) => Math.abs(u - .5) < .12 ? lead : glass[(z > 0 ? 1 : 2) + (u > .5 ? 1 : 0)], lining: lead, edge: gold, bead: .4, flip: (d > 0) !== (z > 0), skin})
    }
    const U = s.upper, F = s.fore
    sleeves(c, s, [[-.9, U + F - 3.2, 3.1, 2.5, lead], [U + F - 5.6, U + F + .1, 2.9, 3.5, (q, v) => pane(q, v, 6, 1), {step: .9}], [U + F - .4, U + F + .3, 3.7, 3.7, gold]])
    strap(c, s, t, {back: false, a: gold, b: lead})
    collar(c, s, {paint: glass[3], lining: lead, edge: gold, h: 5, r: 4, flare: 2.2, gap: .6, y: 1.2})
    wearHat(c, s, {y: 4.6, z: 0, pitch: -.1}, () => {                  // the little glass roof itself
      const ridge = (c2, prof, n, f) => c2.turn(prof, {nu: 40, wave: a => { const m = tau / n, x = ((a % m) + m) % m - m / 2; return Math.cos(m / 2) / Math.cos(x) - 1 + .04 }, paint: f, skin: J.hat})
      ridge(c, [[9.6, -1], [10.6, -.8], [10.6, .8], [9.8, 1]], 8, () => gold)
      ridge(c, [[9.5, .8], [9.6, 2.6], [9.6, 4.6], [9.7, 6]], 8, (a, j) => Math.abs((a / tau * 8 + .5) % 1 - .5) > .42 ? lead : glass[(Math.floor(a / tau * 8 + .5) * 2) % 5])
      ridge(c, [[10.2, 5.8], [11.6, 5.6], [11.8, 6.4], [10.8, 6.8]], 8, () => gold)
      ridge(c, [[10.8, 6.6], [8, 10], [5, 13.6], [2, 17]], 8, (a, j) => Math.abs((a / tau * 8 + .5) % 1 - .5) > .4 || j === 1 ? lead : glass[(Math.floor(a / tau * 8 + .5) + j * 2) % 5])
      c.turn([[2.4, 16.6], [2.6, 17.6], [1.2, 18.4], [1.6, 20], [1e-3, 23.4]], {nu: 16, paint: gold, skin: J.hat})
    })
    hoop(c, s, 2, {paint: glass[1], w: .46})
  }
}
const skirtSkin = s => p => { const v = clamp((s.hip - p[1]) / 18), side = ease(0, 3, Math.abs(p[0])), k = p[0] > 0; return [[J.hips, 1 - v * .6 * side - v * .2], [J.skirt, v * .2], [k ? J.legL : J.legR, v * .6 * side]] }

