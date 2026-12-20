// Kai, Inez and Sol: three bodies, three faces, four looks each.
import {plan, J} from './rig.mjs'
import {spring} from './act.mjs'
import {ink, head, neck, hands, mass} from './face.mjs'
import {dye, trousers, boots, torso, bust, collar, sleeves, epaulettes, button, ribbon, skirt, belt, plume, wearHat, visor, hoop, crescent, star, onto, sides} from './wear.mjs'
import {curl, feather} from './mara.mjs'
import {paint, blend, ball, egg, pill, clamp, mix, ease, add, sub, mul, unit, tau, spline} from './clay.mjs'

const missing = id => { throw new Error('No such costume: ' + id) }

// --- things on faces -----------------------------------------------------------
export function glasses(c, s, f, o = {}) {
  const k = s.headR / 9, r = (o.r ?? 2.9) * k, x = (o.x ?? 3.5) * k, y = s.head + (o.y ?? .1) * k, z = s.eye.z + s.eye.r + (o.z ?? .35) * k
  const rim = o.rim || ink.gold, w = (o.w ?? .3) * k, sq = o.square ?? 2
  const shape = (a, q) => { const e = 2 / sq, p = v => Math.sign(v) * Math.abs(v) ** e; return [p(Math.sin(a)) * q * (o.wide ?? 1), p(Math.cos(a)) * q] }
  for (const [d] of sides) {
    const tilt = d * (o.tilt ?? 0), yaw = d * (o.yaw ?? .16)
    c.at(c.pose(d * x, y, z, 0, yaw, tilt), () => {
      c.tube(Array.from({length: 18}, (_, i) => [...shape(i / 18 * tau, r), 0]), w, {closed: true, nv: 34, nu: 6, paint: rim, skin: J.head})
      if (o.lens) c.grid(c.q(20, 8), 4, (u, v) => { const p = shape(u * tau, r * (1 - v)); return [p[0], p[1], (1 - (1 - v) ** 2) * .5 * k] }, {paint: o.lens, skin: J.head, wrap: true, flip: true})
    })
    c.tube([[d * (x + r * (o.wide ?? 1) * .95), y + .5 * k, z - .5 * k], [d * 8.6 * k * (s.faceWide ?? 1), y + .6 * k, 2 * k], [d * 9 * k * (s.faceWide ?? 1), y - .2 * k, -1.4 * k]], w * .9, {nv: 6, nu: 6, paint: rim, skin: J.head})
  }
  c.tube([[-x + r * (o.wide ?? 1) * .9, y + .3 * k, z + .3 * k], [0, y + .9 * k, z + .9 * k], [x - r * (o.wide ?? 1) * .9, y + .3 * k, z + .3 * k]], w, {nv: 8, nu: 6, paint: rim, skin: J.head})
}
export function whiskers(c, s, f, o) {          // moustache in two tapering halves
  const k = s.headR / 9, tone = o.paint, y = -3.35 + (o.y ?? 0)
  for (const [d] of sides) {
    const pts = (o.path || [[.1, 0], [1.6, .1], [3.1, -.55], [4.4, -.2], [5.2, .7]]).map(([x, h], i) => f.on(d * x * k, s.head + (y + h) * k, (o.out ?? .6) + (o.lift?.[i] ?? 0)))
    c.tube(pts, t => (o.w ?? .95) * k * (Math.sin(Math.PI * clamp(t * .8 + .2)) ** .7) * (1 - .55 * t) + .05, {nv: 16, nu: 8, flat: .8, paint: tone, skin: p => [[J.head, .55], [J.lipU, .45]]})
  }
}

// --- instruments ------------------------------------------------------------------
export function bass(c, s, o = {}) {
  const B = J.prop, red = o.front || dye('#d5393f', {r: .24}), side = o.side || dye('#f07b34', {r: .3}), dark = dye('#1a1430', {r: .3}), pale = ink.butter
  s.put('prop', 0, 0, 0)                       // modelled standing at the origin, strings to +Z
  const rows = [[5.5, 1.2, 1.2], [6.4, 6.2, 3.1], [9, 10.4, 3.6], [14, 11.4, 3.8], [19.5, 9.4, 3.6], [23.5, 7.0, 3.4], [27, 7.3, 3.4], [31.5, 8.9, 3.5], [35, 8, 3.4], [38.4, 4.6, 3], [41, 2.2, 2.3], [43, 1.7, 1.9]]
  const at = y => { let i = 0; while (i < rows.length - 2 && y > rows[i + 1][0]) i++; return spline(rows.map(r => r.slice(1)), (i + clamp((y - rows[i][0]) / (rows[i + 1][0] - rows[i][0]))) / (rows.length - 1)) }
  c.loft([0, 0, 0], [0, 43, 0], rows.map(r => [r[0] / 43, r[1], r[2], 0, 0, 3.4]), {nu: 40, nv: 34, paint: a => Math.cos(a) > .52 ? red : side, skin: B})
  for (const z of [1, -1]) {
    const line = []
    for (const d of [1, -1]) for (let i = 0; i <= 22; i++) { const q = d > 0 ? i : 22 - i, y = mix(6.6, 41.5, q / 22), [w, e] = at(y); line.push([d * w * .88, y, z * (e * .93 + .05)]) }
    c.tube(line, .34, {closed: true, nv: 100, nu: 5, paint: ink.gold, skin: B})
  }
  for (const d of [1, -1]) {                   // sound holes
    const pts = [[4.1, 25.6], [5, 24.9], [4.7, 23.2], [4.3, 20.5], [4.2, 17.6], [3.5, 16.4], [2.8, 17.3]].map(([x, y]) => [d * x, y, at(y)[1] * .99 + .12])
    c.tube(pts, t => .28 + .2 * Math.sin(Math.PI * t), {nv: 18, nu: 5, flat: .4, face: () => [0, 0, 1], paint: dark, skin: B})
  }
  c.tube([[0, 38, 3.6], [0, 54, 3.2], [0, 63, 2.7]], [1.55, 1.15], {nv: 8, nu: 8, flat: .5, square: 3, face: () => [0, 0, 1], paint: dark, skin: B})
  c.tube([[0, 40, 1.4], [0, 52, 1.3], [0, 65, 1.1]], [1.5, 1.2], {nv: 8, nu: 10, paint: side, skin: B})
  c.tube([[0, 64, 1.2], [0, 68.5, .9], [0, 71.2, -.6], [0, 70.6, -2.8], [0, 68.4, -2.7], [0, 68.2, -1.2], [0, 69.3, -1]], t => mix(1.5, .75, t), {nv: 26, nu: 9, paint: side, skin: B})
  for (let i = 0; i < 4; i++) { const y = 64.6 + (i >> 1) * 2.7, d = i % 2 ? 1 : -1; c.tube([[d * .8, y, .6], [d * 3.4, y + .2, .6]], .3, {nv: 2, nu: 6, paint: ink.brass, skin: B}); c.blob(d * 3.9, y + .2, .6, .55, 1.1, .95, {paint: ink.brass, skin: B, nu: 9, nv: 6}) }
  c.tube([[0, 8.5, 3.7], [0, 14.6, 5]], [.9, 1.9], {nv: 4, nu: 8, flat: .35, square: 3, face: () => [0, 0, 1], paint: dark, skin: B})
  c.tube([[-2.6, 20, 4.2], [-1.4, 21.5, 5.2], [0, 22, 5.5], [1.4, 21.5, 5.2], [2.6, 20, 4.2]], .55, {nv: 12, nu: 6, flat: .5, paint: pale, skin: B})
  for (let i = 0; i < 4; i++) { const x = (i - 1.5); c.tube([[x * .62, 14.6, 5.3], [x * .72, 21.9, 5.9], [x * .45, 63.5, 3.5], [x * .3, 66, 2.1]], .1, {nv: 6, nu: 4, paint: ink.silver, skin: B}) }
  c.tube([[0, .1, 0], [0, 6, 0]], [.28, .5], {nv: 2, nu: 8, paint: ink.silver, skin: B})
  c.blob(0, 5.6, 0, 1.5, .9, 1.5, {paint: dark, skin: B, nu: 12, nv: 6})
}

export function trumpet(c, s, o = {}) {
  const B = J.prop, g = o.paint || ink.brass, d = ink.deepgold
  s.put('prop', 0, 0, 0)                       // mouthpiece at the origin, bell to +Z
  const L = 23
  c.at(c.pose(0, 0, 0, Math.PI / 2, 0, 0), () => {
    const bell = [[.55, 9], [.62, 12.5], [.85, 15], [1.35, 17.6], [2.3, 19.8], [3.8, 21.6], [5.6, 22.7], [5.95, 22.75], [5.75, 22.4], [4, 21.1], [2.2, 19.2], [1.1, 17], [.5, 14.5]]
    c.turn(bell, {nu: 30, smooth: 30, paint: (a, j, y) => g, skin: B})
    c.ring(5.75, .3, {y: 22.6, nv: 32, paint: ink.gold, skin: B})
    c.turn([[1e-3, -.1], [.75, -.1], [.92, .2], [.82, .55], [.45, 1.3], [.32, 2.2], [.38, 3.4]], {nu: 14, paint: ink.silver, skin: B})
  })
  c.tube([[0, 0, 2.6], [0, 0, 9.5], [0, 0, 15.4], [0, -.9, 17], [0, -2.7, 17], [0, -3.4, 15.6], [0, -3.4, 12.4]], .48, {nv: 24, nu: 8, paint: g, skin: B})
  c.tube([[0, 0, 12.5], [0, 0, 6.5], [0, -.9, 5], [0, -2.6, 5], [0, -3.4, 6.5], [0, -3.4, 8.6]], .48, {nv: 20, nu: 8, paint: g, skin: B})
  for (let i = 0; i < 3; i++) {                 // valves, a little proud of the tubing
    const z = 8.8 + i * 1.65
    c.tube([[0, .9, z], [0, -4.3, z]], .78, {nv: 3, nu: 10, paint: d, skin: B})
    c.tube([[0, .8, z], [0, 2.1, z]], .2, {nv: 2, nu: 6, paint: ink.silver, skin: B})
    c.blob(0, 2.2, z, .68, .3, .68, {nu: 10, nv: 5, paint: ink.butter, skin: B})
  }
  if (o.ribbon) ribbon(c, [[.6, -3.4, 13], [1.6, -7, 13.2], [1.2, -11, 12.6], [2.2, -14.6, 13]], 1.5, {paint: o.ribbon, root: B, bones: [B], skin: B, up: [0, 0, 1]})
  s.horn = {L, valves: [0, .4, 10.4], under: [0, -3.3, 9.4]}
}

export function accordion(c, s, o = {}) {
  const A = J.prop, B = J.propB, body = o.paint || dye('#e9483d', {r: .22}), trim = ink.gold, fold = o.fold || dye('#ffe3a8', {r: .6}), fold2 = o.fold2 || dye('#f08a3a', {r: .6})
  const w = 4.6, h = 9.2, d = 5.2, gap = 5
  // Right hand box at -X, left hand box at +X, pleats between them.
  s.put('prop', -gap, 0, 0); s.put('propB', gap, 0, 0)
  const box = (x, bone) => {
    c.loft([x - w / 2, 0, 0], [x + w / 2, 0, 0], [[0, d * .9, h * .96], [.12, d, h], [.88, d, h], [1, d * .9, h * .96]].map(r => [r[0], r[1], r[2], 0, 0, 5]), {front: [0, 1, 0], nu: 36, nv: 8, round: .5, paint: body, skin: bone})
    for (const q of [-w / 2 + .5, w / 2 - .5]) c.at(c.pose(x + q, 0, 0), () => c.tube(Array.from({length: 24}, (_, i) => { const a = i / 24 * tau, e = .42, p = v => Math.sign(v) * Math.abs(v) ** e; return [0, p(Math.cos(a)) * (h + .12), p(Math.sin(a)) * (d + .12)] }), .34, {closed: true, nv: 48, nu: 6, paint: trim, skin: bone}))
  }
  box(-gap - w / 2, A); box(gap + w / 2, B)
  const n = 9
  c.loft([-gap, 0, 0], [gap, 0, 0], Array.from({length: n * 2 + 1}, (_, i) => { const k = i % 2 ? .985 : .84; return [i / (n * 2), d * k, h * k, 0, 0, 5] }), {
    front: [0, 1, 0], nu: 32, nv: 1, knots: true, capA: false, capB: false, paint: (a, t) => Math.floor(t * n * 2) % 2 ? fold : fold2,
    skin: p => { const t = clamp((p[0] + gap) / (2 * gap)); return [[A, 1 - t], [B, t]] }})
  // Keys down the front of the right box, buttons on the left.
  for (let i = 0; i < 11; i++) {
    const y = 7.4 - i * 1.48
    c.loft([-gap - w - .55, y, d - 3.4], [-gap - w - .55, y, d + 1.4], [[0, .62, .55, 0, 0, 4], [1, .62, .55, 0, 0, 4]], {front: [0, 1, 0], nu: 10, nv: 1, round: .2, paint: ink.ivory, skin: A})
    if (i % 7 !== 2 && i % 7 !== 6 && i < 10) c.loft([-gap - w - 1.1, y - .74, d - 3.2], [-gap - w - 1.1, y - .74, d - .4], [[0, .36, .45, 0, 0, 4], [1, .36, .4, 0, 0, 4]], {front: [0, 1, 0], nu: 8, nv: 1, round: .15, paint: ink.night, skin: A})
  }
  if (c.detail > .7) for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) c.blob(gap + w + .2, 5.6 - i * 2.6 - j * .6, d - 2.4 - j * 1.5, .34, .5, .5, {nu: 7, nv: 5, paint: ink.butter, skin: B})
  c.at(c.pose(-gap - w / 2, 2.2, d + .2), () => crescent(c, 1.9, {paint: ink.gold, skin: A}))
  for (let i = 0; i < 4; i++) c.tube([[gap + 1, 4.5 - i * 2.7, d + .12], [gap + w - 1, 4.5 - i * 2.7, d + .12]], .42, {nv: 2, nu: 6, flat: .5, face: () => [0, 0, 1], paint: ink.gold, skin: B})
  s.box = {gap, w, h, d, right: [-gap - w - 1, -1, d - 1.2], left: [gap + w + .5, -.5, .6]}
}

// --- Kai ---------------------------------------------------------------------------
const kaiSkin = '#bf7f52'
function kai(c, id) {
  const s = plan({hip: 33.5, knee: 18, waist: 39.5, shoulder: 50.5, shoulderX: 7.9, neck: 53, skull: 54.6, head: 62.8, headR: 8.7, upper: 10.6, fore: 10.2, hipX: 3.9})
  const teal = dye('#128a82', {r: .6}), deep = dye('#0d5560', {r: .7}), mint = ink.mint
  const f = head(c, s, {skin: kaiSkin, flush: '#e0603c', blush: .32, lips: '#b8604a', hair: '#1a1430', browTone: '#1a1430', iris: '#4a2a1a', irisLow: '#8a5a30', lash: 0, line: .2, eye: 2.5, eyeX: 3.3, open: 22, eyeY: .5,
    shape: {jaw: 1.1, chin: 1.25, cheek: .86, long: .9, nose: {size: 1.22, wing: 1.15, bridge: 1.25, len: .35}, ear: 1.05, wide: .97},
    brows: {y: 4.3, tilt: -.1, arch: .4, w: .62, in: 1.5, out: 6.1}, mouth: {w: 2.6, y: -5.9, lipU: .34, lipD: .62, down: 1.6}})
  neck(c, s, kaiSkin, 3)
  hands(c, s, {skin: kaiSkin, size: 1.2})
  const k = s.headR / 9, H = s.head, hair = paint('#1d1633', {r: .62})
  // Cropped hair, sideburns, a narrow moustache and a soul patch.
  c.nets(p => Math.max(egg(0, H + 1.5 * k, -1.2 * k, 8.65 * k, 8.3 * k, 8.7 * k)(p), -(p[1] - (H + (p[2] > 1.5 * k ? 6.4 : -3.4) * k)) * .9, p[2] - (p[1] > H + 5 * k ? 9 : 3.4) * k), [-9.4 * k, H - 4.4 * k, -10.6 * k], [9.4 * k, H + 10.4 * k, 9 * k], 1 * k, {paint: hair, skin: J.head})
  whiskers(c, s, f, {paint: hair, w: .5, y: -.75, path: [[.25, 0], [1.3, .12], [2.4, -.2], [3.2, -.75]], out: .3})
  c.blob(...f.on(0, H - 8.9 * k, .05), .62 * k, .8 * k, .4 * k, {paint: hair, skin: [[J.head, .5], [J.lipD, .5]], nu: 10, nv: 7})
  s.springs = []
  const U = s.upper, F = s.fore
  const coat = (o) => {
    const t = torso(c, s, bust(s, {w: 1.06, hem: s.hip, hemW: 6.6, waistW: 6, chestW: 7.1, topW: 8, topD: 1}), {paint: (a, v) => { const q = Math.min(a, tau - a); return q < .30 - .05 * v + (v > .45 ? (v - .45) * .55 : 0) ? o.shirt : o.coat }})
    const sk = skirt(c, s, [[s.hip + 2.6, 6.7, 5.5], [s.hip - 4, 7.6, 6.5, 0, -.2], [s.knee + 5, 8.7, 7.5, 0, -.6], [s.knee - 1.5, 9.4, 8.2, 0, -1]], {open: .24, paint: o.coat, lining: o.lining, edge: o.edge || o.coat, folds: 5, deep: .035, stride: .62, swing: .5})
    for (const [d] of sides) {                 // long lapels, the widest at the chest
      c.cloth(5, 14, (u, v) => {
        const y = mix(s.waist + .6, s.shoulder + 1.5, v), w = .16 + .62 * Math.sin(Math.PI * Math.min(1, v * .78 + .06)) ** 1.2
        const a = .17 + (v > .7 ? (v - .7) * 1.4 : 0) + u * w
        return t.on(d * a, y - (u > .5 ? (u - .5) * 2.2 * Math.sin(Math.PI * v) : 0), .42 + .25 * u)
      }, .38, {paint: o.lapel, edge: o.lapelEdge || o.lapel, flip: d < 0, bead: .24, skin: t.skin})
    }
    return t
  }
  const looks = {
    'kai-crane'() {
      trousers(c, s, {paint: dye('#25306a', {r: .75}), r: {seat: 5.4, deep: 4.8, thigh: 3.5, knee: 2.9, cuff: 2.9, end: s.ankle + 1}})
      boots(c, s, {paint: (p, d) => p[2] > 3.4 ? ink.butter : dye('#7a2f3e', {r: .3}), sole: ink.night, top: 7.4, size: 1.06, shaft: 2.5})
      const t = coat({coat: teal, lining: dye('#f0743c', {r: .7}), lapel: mint, shirt: ink.night})
      for (let i = 0; i < 2; i++) button(c, t.on(0, s.waist - 2.4 + i * 3, .1), .62, ink.gold, t.skin)
      c.tube([t.on(0, s.shoulder + 1, .5), t.on(.02, s.shoulder - 3, .5), t.on(.02, s.waist + 3, .3)], t => .55 + .5 * t, {nv: 8, nu: 8, flat: .35, face: () => [0, 0, 1], paint: ink.coral, skin: J.chest})
      sleeves(c, s, [[-1.1, U + F - 2.6, 3.6, 2.9, teal, {mid: 3.1}], [U + F - 2.8, U + F - .2, 3.35, 3.5, mint], [U + F - .4, U + F + .5, 2.7, 2.6, ink.ivory]])
      collar(c, s, {paint: teal, lining: deep, edge: teal, h: 3.4, r: 4.1, flare: 1, gap: .75, y: 1.2})
      wearHat(c, s, {y: 5.5, pitch: .04, roll: .1, z: -.6}, () => {
        c.turn([[8.2, -.2], [8.5, .3], [8.7, 2.2], [8.9, 5.8], [8.7, 6.8], [7.4, 7.2], [6.2, 6.7], [1e-3, 6.5]], {nu: 40, paint: (a, j, y) => y < 2.3 ? mint : deep, skin: J.hat})
        c.turn([[8, -.2], [12.4, .15], [14.2, .7], [14.5, 1], [14.1, 1.15], [12.2, .6], [8.2, .45]], {nu: 46, lift: (a, r) => -(r - 8) * .11 * Math.cos(a * 2 + Math.PI) , paint: deep, skin: J.hat})
        c.ring(14.35, .3, {y: .95, lift: a => -6.35 * .11 * Math.cos(a * 2 + Math.PI), nv: 54, nu: 6, paint: mint, skin: J.hat})
      })
      glasses(c, s, f, {lens: dye('#101024', {r: .06}), rim: ink.gold, r: 2.75, wide: 1.1, y: .3, square: 2.6})
    },
    'kai-gala'() {
      const canvas = dye('#e8c88a', {r: .85}), rust = dye('#e0623a', {r: .7}), denim = dye('#2f4f96', {r: .8})
      trousers(c, s, {paint: denim, r: {seat: 5.8, deep: 5.1, thigh: 3.9, knee: 3.4, cuff: 3.3, end: s.ankle + 1.6}, cuffs: dye('#7fa0dc', {r: .8})})
      boots(c, s, {paint: dye('#b8622e', {r: .45}), sole: ink.night, top: 9.5, size: 1.12})
      const t = torso(c, s, bust(s, {w: 1.06, waistW: 5.9, chestW: 7.2, topW: 8}), {paint: (a, v) => Math.floor(v * 13) % 2 ? ink.ivory : dye('#1f3f7a', {r: .75})})
      sleeves(c, s, [[-1.1, U + 1.6, 3.5, 3.15, (a, q) => Math.floor(q * 6) % 2 ? ink.ivory : dye('#1f3f7a', {r: .75})], [U + .6, U + 2.6, 3.55, 3.65, ink.ivory]])
      for (const [d, , n] of sides) c.loft(add(s.at('fore' + n), s.armDir[d > 0 ? 0 : 1], 1), add(s.at('hand' + n), s.armDir[d > 0 ? 0 : 1], .6), [[0, 2.35, 2.35], [.6, 2.2, 2.1], [1, 1.75, 1.6]], {nu: 16, nv: 8, paint: paint(kaiSkin, {r: .5, skin: 1}), skin: J['fore' + n]})
      // The crane sling: two broad straps, a ring and a lamp on the belt.
      for (const [d] of sides) { const pts = Array.from({length: 13}, (_, i) => { const v = i / 12, a = v * Math.PI; return t.on(d * (.42 + a * .82), v < .5 ? mix(s.waist - 1, s.shoulder + 1.6, Math.sin(v * Math.PI)) : mix(s.waist - 1, s.shoulder + 1.6, Math.sin(v * Math.PI)), .3) }); c.tube(pts, 1.35, {nv: 30, nu: 8, flat: .22, square: 3, face: (q, p) => [p[0], .2, p[2]], paint: canvas, skin: t.skin}) }
      belt(c, s, t.on, s.waist - 1.4, {paint: canvas, w: 1.9, lift: .3, skin: t.skin, buckle: ink.brass})
      c.at(c.pose(...t.on(0, s.waist + 5.4, .7)), () => c.tube(Array.from({length: 12}, (_, i) => [Math.sin(i / 12 * tau) * 1.7, Math.cos(i / 12 * tau) * 1.7, 0]), .42, {closed: true, nv: 22, nu: 7, paint: ink.brass, skin: J.chest}))
      c.ring(3.9, 1.15, {y: s.shoulder + 2, sz: .95, lift: a => -1.1 * Math.cos(a), nv: 32, paint: rust, skin: J.chest})
      c.tube([[1.2, s.shoulder + .6, 4.6], [2.2, s.shoulder - 2.4, 6], [1.6, s.shoulder - 5.4, 6.6]], t => 1.1 + .5 * t, {nv: 8, nu: 8, flat: .3, face: () => [0, .2, 1], paint: rust, skin: J.chest})
      wearHat(c, s, {y: 4.6, pitch: -.1, z: -.6}, () => {
        const y = dye('#ffbe2e', {r: .3})
        c.turn([[9.1, -.4], [9.4, 1], [9.1, 4], [7.6, 6.9], [4.6, 8.6], [1e-3, 9.2]], {nu: 40, smooth: 14, paint: y, skin: J.hat})
        c.turn([[8.9, -.6], [10.6, -.5], [11.2, 0], [10.6, .4], [9, .5]], {nu: 40, sz: 1.08, paint: y, skin: J.hat})
        for (const x of [-2.4, 0, 2.4]) c.tube([[x, 4.4, 8.6], [x, 8.2 - Math.abs(x) * .18, 4.4], [x, 9.3 - Math.abs(x) * .2, 0], [x, 8.1 - Math.abs(x) * .18, -4.6], [x, 4, -8.8]], .62, {nv: 16, nu: 7, paint: y, skin: J.hat})
        c.at(c.pose(0, 3.4, 9.1, Math.PI / 2 - .15, 0, 0), () => { c.turn([[1e-3, -.6], [2, -.5], [2.3, .6], [2.1, 1.3], [1.7, 1.1]], {nu: 22, paint: ink.brass, skin: J.hat}); c.turn([[1.8, .7], [1.1, 1.1], [1e-3, 1.3]], {nu: 18, paint: dye('#ffe6a0', {r: .2, g: 1}), skin: J.hat}) })
      })
      glasses(c, s, f, {lens: dye('#101024', {r: .06}), rim: ink.brass, r: 2.75, wide: 1.1, y: .3, square: 2.6})
    },
    'kai-velvet'() {
      const velvet = dye('#5a1f52', {r: .5}), satin = dye('#e8b0c8', {r: .25}), shirt = dye('#16132e', {r: .5})
      trousers(c, s, {paint: velvet, stripe: [[satin, .5, 0]], r: {seat: 5.5, deep: 4.9, thigh: 3.8, knee: 3.4, cuff: 3.5, end: s.ankle + .4}})
      boots(c, s, {paint: dye('#f3e3ea', {r: .2}), sole: ink.night, top: 6.5, size: 1.05})
      const t = torso(c, s, bust(s, {w: 1.14, hem: s.hip - 4.5, hemW: 7.8, hemD: 6.6, waistW: 5.9, chestW: 7.6, topW: 8.6}), {paint: (a, v) => { const q = Math.min(a, tau - a); return v > .5 && q < (v - .5) * .75 ? shirt : velvet }})
      for (const [d] of sides) {
        c.cloth(5, 14, (u, v) => { const y = mix(s.waist + .4, s.shoulder + 1.6, v), w = .18 + .8 * Math.sin(Math.PI * Math.min(1, v * .8 + .05)); return t.on(d * ((d > 0 ? .02 : .1) + (v > .25 ? (v - .25) * .52 : 0) + u * w), y + (u > .6 ? (u - .6) * 3 * ease(.5, .8, v) : 0), .45) }, .4, {paint: satin, flip: d < 0, bead: .26, skin: t.skin})
        for (let i = 0; i < 3; i++) button(c, t.on(d * .36 + .06, s.waist - 4.4 + i * 2.5, .12), .7, ink.silver, t.skin)
      }
      c.blob(...t.on(.62, s.shoulder - 3.4, .8), 1.5, 1.4, 1, {paint: ink.coral, skin: J.chest, nu: 12, nv: 8})
      curl(c, t.on(.62, s.shoulder - 3.4, 1.4), t.on(.62, s.shoulder - 3.4).n, 1.4, 1, 0, dye('#ff8a6a', {r: .5}), J.chest)
      sleeves(c, s, [[-1.4, U + F - 1.2, 4, 3.1, velvet, {mid: 3.3}], [U + F - 1.4, U + F + .6, 2.75, 2.8, ink.ivory]])
      c.ring(3.6, .7, {y: s.shoulder + 2.1, sz: .95, lift: a => -.8 * Math.cos(a), nv: 30, paint: shirt, skin: J.chest})
      wearHat(c, s, {y: 5.3, pitch: .1, roll: -.16, z: -.4}, () => {
        c.turn([[8.2, -.2], [8.8, .5], [9, 2.6], [8.6, 6], [7.4, 8.2], [5, 8.4], [1e-3, 7.4]], {nu: 40, smooth: 16, wave: (a, y) => y > 5 ? -.14 * Math.exp(-((Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) - .5) ** 2) * 7) * ease(5, 8, y) : 0, paint: (a, j, y) => y < 2.4 ? satin : velvet, skin: J.hat})
        c.turn([[8, -.2], [13, -.1], [15.4, .6], [15.8, 1], [15.2, 1.1], [12.6, .5], [8.2, .4]], {nu: 48, lift: (a, r) => (r - 8) * (-.16 * Math.cos(a) + .07), paint: velvet, skin: J.hat})
        feather(c, s, [-8.4, 1.6, -1.6], [[0, 0, 0], [-1.6, 4, -2], [-2.2, 8.6, -5.4], [-1.6, 11.6, -10]], 3.2, {paint: ink.mint, tip: ink.ivory, barbs: 11})
      })
      glasses(c, s, f, {lens: dye('#3a1030', {r: .05}), rim: ink.silver, r: 2.85, y: .25})
      s.springs.push(spring(s, 'plumeA', 'plumeB', {k: 190, damp: 8, lim: .4}))
    },
    'kai-pilot'() {
      const navy = dye('#1c2f6e', {r: .82}), cream = dye('#fff0d2', {r: .9})
      trousers(c, s, {paint: cream, r: {seat: 5.6, deep: 4.9, thigh: 3.9, knee: 3.5, cuff: 3.8, end: s.ankle + .6}})
      boots(c, s, {paint: dye('#22203f', {r: .25}), sole: dye('#d9683a', {r: .7}), top: 6.6, size: 1.08})
      const t = torso(c, s, bust(s, {w: 1.2, hem: s.hip - 5.5, hemW: 8, hemD: 6.9, waistW: 6.8, waistD: 5.6, chestW: 7.5, topW: 8.4}), {paint: (a, v) => v > .6 && Math.min(a, tau - a) < (v - .6) * .8 ? cream : navy})
      for (const [d] of sides) for (let i = 0; i < 4; i++) button(c, t.on(d * .34, s.waist - 5 + i * 3, .12), .85, ink.brass, t.skin)
      for (const [d] of sides) c.cloth(6, 6, (u, v) => { const a = .18 + u * 1.5; const p = t.on(d * a, s.shoulder + 1.6 - v * (4.6 + 2.4 * Math.cos(u * 3)) , .6 + .5 * Math.sin(v * Math.PI)); return p }, .5, {paint: navy, flip: d > 0, bead: .34, edge: dye('#3a55a8', {r: .8}), skin: J.chest})
      for (let i = 0; i < 3; i++) c.ring(3.7 - i * .12, 1, {y: s.shoulder + 1.6 + i * 1.05, sz: .96, lift: a => -.7 * Math.cos(a), nv: 30, paint: cream, skin: J.chest})
      sleeves(c, s, [[-1.4, U + F - 3.8, 4.1, 3.4, navy, {mid: 3.6}], [U + F - 4, U + F - 3.2, 3.6, 3.6, ink.gold], [U + F - 3.4, U + F - 2.4, 3.5, 3.5, navy], [U + F - 2.5, U + F - 1.7, 3.6, 3.6, ink.gold], [U + F - 1.9, U + F - .2, 3.5, 3.55, navy]])
      wearHat(c, s, {y: 5.4, pitch: -.08, roll: .08, z: -.5}, () => {
        c.turn([[8.6, -.6], [8.95, -.4], [9, 2.4], [8.9, 2.7]], {nu: 40, paint: dye('#151d48', {r: .7}), skin: J.hat})
        c.turn([[8.7, 2.5], [10.9, 4], [11.8, 5.2], [11.3, 6.2], [7.4, 6.9], [1e-3, 6.6]], {nu: 44, smooth: 16, lift: (a, r) => .09 * r * Math.cos(a), paint: cream, skin: J.hat})
        c.ring(9.15, .42, {y: 1, paint: ink.gold, nv: 40, skin: J.hat})
        visor(c, 8.7, 5, {y: -.5, drop: 1.7, paint: ink.patent, edge: ink.gold, angle: 1.15})
        c.at(c.pose(0, 2.6, 9.4, -.1), () => { c.blob(0, 0, 0, 1.8, 1.5, .5, {paint: ink.navy, skin: J.hat}); c.at(c.pose(0, 0, .5), () => star(c, 1.5, {paint: ink.gold, skin: J.hat})) })
      })
      glasses(c, s, f, {lens: dye('#101024', {r: .06}), rim: ink.gold, r: 2.75, wide: 1.1, y: .3, square: 2.6})
    }
  }
  ;(looks[id ?? 'kai-crane'] ?? missing(id))()
  bass(c, s, id === 'kai-velvet' ? {front: dye('#2a1f5e', {r: .2}), side: dye('#8a5ad0', {r: .28})} : id === 'kai-pilot' ? {front: dye('#e89a3c', {r: .26}), side: dye('#8a4a2a', {r: .34})} : {})
  s.hold = 'bass'
  return s
}

// --- Inez --------------------------------------------------------------------------
const inezSkin = '#84472f'
function inez(c, id) {
  const s = plan({hip: 32.5, knee: 17.4, waist: 38, shoulder: 47.8, shoulderX: 7, neck: 50.4, skull: 51.8, head: 60, headR: 9, upper: 9.6, fore: 9.3, hipX: 4.1})
  const saffron = dye('#ffb727', {r: .62}), amber = dye('#f0813a', {r: .66}), plum = dye('#6a1f48', {r: .7}), night = dye('#221a44', {r: .6})
  const f = head(c, s, {skin: inezSkin, flush: '#e0483c', blush: .34, lips: '#c22f4a', lid: '#b07a2c', hair: '#171030', browTone: '#140d28', iris: '#3a1c12', irisLow: '#a8642c', lash: 1.15, eye: 2.8, eyeX: 3.4, open: 20, tilt: 9, low: 34,
    shape: {jaw: .93, chin: 1, cheek: 1.12, long: .35, nose: {size: 1.04, wing: 1.2, bridge: .95}, ear: .85},
    brows: {y: 3.9, tilt: .6, arch: .85, w: .42, in: 1.7, out: 6.3}, mouth: {w: 2.7, y: -4.8, lipU: .84, lipD: 1, down: 1.7}})
  neck(c, s, inezSkin, 2.5)
  hands(c, s, {skin: inezSkin, size: 1.1})
  const k = s.headR / 9, H = s.head, hair = paint('#1a1238', {r: .26}), sheen = paint('#2c2460', {r: .24}), streak = dye('#35c7b4', {r: .28})
  s.springs = []
  // Finger waves set close to the head, one lock dyed sea green.
  const waves = () => {
    const deep = p => .34 * k * Math.sin((p[1] - H) / k * 1.75 + Math.atan2(p[0], p[2]) * 1.3)
    c.nets(p => Math.max(egg(0, H + 1.5 * k, -1.2 * k, 9.5 * k, 9 * k, 9.3 * k)(p) - deep(p), -(egg(-1 * k, H - 1.5 * k, 9.4 * k, 8.3 * k, 8.4 * k, 8 * k)(p)), H - 5.8 * k - p[1]), [-10.4 * k, H - 6.4 * k, -11.6 * k], [10.4 * k, H + 11.4 * k, 9.6 * k], .64 * k, {paint: p => blend(hair, sheen, ease(0, 8, (p[1] - H) / k)), skin: J.head})
    const lock = [[-3, 9.2, 4.6], [1.8, 9.6, 5.6], [6, 7.8, 6], [8.9, 4.4, 4.6], [9.7, .8, 2.8], [9.6, -2.6, 2.7], [8.6, -4.6, 4], [7.5, -3.8, 5]].map(p => [p[0] * k, H + p[1] * k, p[2] * k])
    c.tube(lock, t => 2 * k * Math.sin(Math.PI * clamp(t * .86 + .12)) ** .6, {nv: 30, nu: 8, flat: .5, face: (t, p) => [p[0], p[1] - H, p[2]], paint: streak, skin: J.head})
    for (const [x, y, z, r, q] of [[-8.6, -3.6, 3.2, 1.7, 1], [0, -5.2, -9, 2.2, -1], [4.6, -5, -7.8, 2, 1], [-4.6, -5, -7.8, 2, -1]]) curl(c, [x * k, H + y * k, z * k], unit([x, -1, z]), r * k, q, 1, sheen, J.head)
  }
  const U = s.upper, F = s.fore
  const bell = (tone, lining, o = {}) => { // sleeves that open like the horn
    for (const [d, i, n] of sides) {
      const A = s.at('arm' + n), D = s.armDir[i]
      const skin = p => { const q = (p[0] - A[0]) * D[0] + (p[1] - A[1]) * D[1] + (p[2] - A[2]) * D[2]; const t = ease(U - 2, U + 2, q), e = ease(.8, -3, q); return [[J.chest, e], [J['arm' + n], (1 - e) * (1 - t)], [J['fore' + n], t]] }
      sleeves(c, s, [[-1, U + .6, 3.35, 2.95, tone]], {only: i})
      const fr = s.armRest[i], X = fr.slice(0, 3), Z = fr.slice(6, 9), from = U - .6, to = o.to ?? U + F * .62
      c.cloth(26, 9, (u, v) => {
        const a = u * tau, r = mix(2.95, o.wide ?? 5, v ** 1.5), hang = (o.hang ?? 3) * v ** 1.6 * Math.max(0, -Math.cos(a)), w = 1 + .05 * Math.sin(a * 6) * v
        return add(add(add(A, D, mix(from, to, v) + hang * .25), X, Math.sin(a) * r * w), Z, Math.cos(a) * r * w - hang)
      }, .42, {paint: (u, v) => v > .88 ? o.trim || ink.ivory : tone, lining, edge: o.edge || ink.gold, wrap: true, flip: false, skin})
    }
  }
  const flares = (tone, trim) => trousers(c, s, {paint: tone, stripe: trim, r: {seat: 5.8, deep: 5, thigh: 3.9, knee: 3.5, cuff: 5, end: s.ankle - 1}})
  const looks = {
    'inez-bell'() {
      waves()
      flares(plum)
      boots(c, s, {paint: ink.gold, sole: night, top: 5.6, size: .96})
      const t = torso(c, s, bust(s, {hem: s.hip + 2.4, hemW: 6.4, hemD: 5.3, waistW: 5.2}), {paint: (a, v) => v < .08 ? ink.gold : saffron})
      belt(c, s, t.on, s.waist - 1.6, {paint: night, w: 1.7, lift: .2, skin: t.skin, buckle: ink.gold})
      // Wide black collar over the shoulders, as on the poster.
      c.cloth(40, 6, (u, v) => { const a = .22 + u * (tau - .44), p = Math.max(0, Math.cos(a)) ** 3; const r = mix(3.7, 8.4, v); return [Math.sin(a) * r * 1.02, s.shoulder + 2.5 - v * (2.9 + 1.2 * Math.abs(Math.sin(a)) + 3.2 * p), Math.cos(a) * r * .82 + p * .9 * v - .2] }, .42, {paint: night, edge: ink.mint, bead: .3, flip: true, skin: p => { const q = ease(5.5, 9, Math.abs(p[0])) * .35; return [[J.chest, 1 - q], [p[0] > 0 ? J.armL : J.armR, q]] }})
      for (let i = 0; i < 3; i++) button(c, t.on(0, s.waist + 1 + i * 2.5, .1), .7, ink.gold, t.skin)
      bell(saffron, ink.ivory, {trim: amber})
      hoop(c, s, 2.1, {paint: ink.gold, w: .5})
    },
    'inez-storm'() {
      const sea = dye('#0f6f86', {r: .38}), foam = dye('#c9f5e6', {r: .55})
      waves()
      flares(dye('#1d2a62', {r: .7}))
      boots(c, s, {paint: ink.coral, sole: ink.night, top: 10, size: 1.02})
      const t = torso(c, s, bust(s, {waistW: 5.2}), {paint: dye('#1d2a62', {r: .7})})
      sleeves(c, s, [[-1, U + F - .4, 3.2, 2.5, dye('#26357c', {r: .7})], [U + F - 1.6, U + F + .2, 2.9, 3, foam]])
      // A cape in two layers that splits at the arms.
      for (const [len, w, tone, line] of [[25, 12.5, sea, foam], [12, 11, dye('#1d93a0', {r: .36}), sea]])
        c.cloth(54, 12, (u, v) => {
          const a = .16 + u * (tau - .32), r = mix(3.9, w, v ** .55), sc = .7 * Math.sin(a * 9) * v
          return [Math.sin(a) * r * 1.08, s.shoulder + 2 - len * v ** 1.15 + (v > .8 ? sc * .9 : 0) + Math.abs(Math.sin(a)) * v * 3, Math.cos(a) * r * .86 - .4 - v * 1.2 + sc * .25]
        }, .42, {paint: tone, lining: line, edge: foam, bead: .36, flip: true, skin: p => {
          const v = clamp((s.shoulder + 2 - p[1]) / 25), x = Math.abs(p[0]) / (Math.abs(p[0]) + Math.abs(p[2]) + .01), arm = ease(.1, .5, v) * ease(.4, .8, x) * .16
          return [[J.chest, Math.max(.08, 1 - v * .7 - arm)], [J.skirt, v * .7], [p[0] > 0 ? J.armL : J.armR, arm]] }})
      collar(c, s, {paint: sea, lining: foam, edge: foam, h: 6.4, r: 4.4, flare: 3.4, gap: .55, y: 1})
      c.blob(0, s.shoulder + .7, 5, 1.5, 1.5, .8, {paint: ink.gold, skin: J.chest})
      hoop(c, s, 2.1, {paint: ink.silver, w: .5})
    },
    'inez-sunburst'() {
      const gold = dye('#ffc23a', {r: .3, m: .35}), flame = dye('#f0603a', {r: .6}), ivory = ink.ivory
      waves()
      boots(c, s, {paint: ink.gold, sole: night, top: 5, size: .94})
      trousers(c, s, {paint: night, r: {cuff: 2.2}})
      const t = torso(c, s, bust(s, {waistW: 4.9, waistD: 4.1, chestW: 6.7}), {paint: (a, v) => { const q = Math.min(a, tau - a); return Math.floor((q * 3 + v * 2.4)) % 2 ? gold : flame }})
      skirt(c, s, [[s.hip + 3, 5.8, 5], [s.hip - 3, 7, 6.2], [s.knee, 6.8, 6.3, 0, -.4], [s.knee - 9, 8.6, 8, 0, -1.6], [2.4, 12, 11.4, 0, -3]], {nu: 60, nv: 18, folds: 14, deep: .05, paint: (u, v) => v > .93 ? ivory : Math.floor(u * 28) % 2 ? gold : flame, lining: night, edge: ink.gold, stride: .5, swing: .4})
      // Rays standing behind the head.
      for (let i = 0; i < 13; i++) {
        const a = mix(-1.95, 1.95, i / 12), l = (i % 2 ? 12.5 : 17) * (1 - .12 * Math.abs(a) / 2), dir = [Math.sin(a), Math.cos(a), -.18]
        c.tube([add([0, s.shoulder + 2.6, -4.2], dir, 4.4), add([0, s.shoulder + 2.6, -4.6], dir, l * .6), add([0, s.shoulder + 2.6, -5.4], dir, l)], t => (i % 2 ? 1 : 1.5) * (1 - t) ** .75 + .12, {nv: 8, nu: 7, flat: .4, face: () => [0, 0, 1], paint: i % 2 ? flame : gold, skin: J.chest})
      }
      c.ring(4.1, .8, {y: s.shoulder + 1.8, lift: a => -.8 * Math.cos(a), nv: 34, paint: ink.gold, skin: J.chest})
      sleeves(c, s, [[-1, U - 2, 3.2, 2.8, gold], [U + F - 4.6, U + F, 2.3, 2.6, ink.gold]])
      for (const [d, i, n] of sides) c.loft(add(s.at('arm' + n), s.armDir[i], U - 2.4), add(s.at('hand' + n), s.armDir[i], .6), [[0, 2.35, 2.35], [.5, 2.1, 2.1], [1, 1.6, 1.5]], {nu: 16, nv: 10, paint: paint(inezSkin, {r: .5, skin: 1}), skin: p => { const q = ease(-2, 2, (p[0] - s.at('fore' + n)[0]) * s.armDir[i][0] + (p[1] - s.at('fore' + n)[1]) * s.armDir[i][1]); return [[J['arm' + n], 1 - q], [J['fore' + n], q]] }})
      for (const [d] of sides) { c.blob(d * 9.1, H - 4.6, -.2, .5, .5, .5, {paint: ink.gold, skin: J.head}); c.tube([[d * 9.2, H - 5, -.2], [d * 9.4, H - 8.6, -.2]], [.3, 1], {nv: 5, nu: 8, flat: .5, paint: ink.gold, skin: J.head}) }
    },
    'inez-flight'() {
      const leather = dye('#a5522c', {r: .4}), fleece = dye('#ffe9c4', {r: .95}), khaki = dye('#d8a85a', {r: .85})
      trousers(c, s, {paint: khaki, r: {seat: 6.2, deep: 5.3, thigh: 5, knee: 3, cuff: 2.5, end: s.ankle + 5}})
      boots(c, s, {paint: dye('#4a2438', {r: .28}), sole: night, top: 15.5, size: 1.03, shaft: 2.9})
      const t = torso(c, s, bust(s, {w: 1.14, hem: s.hip + 2, hemW: 6.2, waistW: 6.5, waistD: 5.5, chestW: 7.2, chestD: 6}), {paint: (a, v) => v < .16 ? dye('#5a2440', {r: .7}) : leather})
      c.tube(Array.from({length: 8}, (_, i) => t.on(.02, mix(s.hip + 4, s.shoulder, i / 7), .15)), .32, {nv: 12, nu: 6, paint: ink.gold, skin: t.skin})
      for (const [d] of sides) c.tube([t.on(d * .35, s.waist + 5.4, .2), t.on(d * .75, s.waist + 4.6, .2)], .5, {nv: 4, nu: 6, flat: .4, paint: dye('#5a2440', {r: .7}), skin: J.chest})
      mass(c, Array.from({length: 16}, (_, i) => { const a = .3 + i / 15 * (tau - .6); return [Math.sin(a) * 5, s.shoulder + 2.4 - Math.max(0, Math.cos(a)) * 1.6, Math.cos(a) * 4.5 - .2, 1.95] }), .8, .95, fleece, J.chest)
      sleeves(c, s, [[-1.2, U + F - 2.4, 4, 3.3, leather, {mid: 3.6}], [U + F - 2.6, U + F + .2, 3.1, 2.8, fleece]])
      c.tube([[-2.4, s.shoulder + 1.4, -4.6], [-5, s.shoulder - .6, -9], [-7, s.shoulder - 3.4, -14], [-8, s.shoulder - 6.4, -19]], t => mix(1.4, 2.3, t), {nv: 18, nu: 8, flat: .2, up: [.2, 1, .3], paint: ink.ivory, skin: p => { const q = ease(-5, -16, p[2]); return [[J.scarfA, 1 - q], [J.scarfB, q]] }})
      s.put('scarfA', -2.4, s.shoulder + 1.4, -4.6); s.put('scarfB', -5.6, s.shoulder - 1.4, -10.5)
      s.springs.push(spring(s, 'scarfA', 'scarfB', {k: 60, damp: 6, g: 60, lim: .8}), spring(s, 'scarfB', [-8, s.shoulder - 6.4, -19], {k: 40, damp: 5, g: 70, lim: .9}))
      wearHat(c, s, {y: 2, z: -.8, pitch: -.12}, () => {
        c.turn([[8.7, -4.6], [9.4, -1.5], [9.6, 2], [8.8, 5.2], [6.2, 7.9], [1e-3, 9]], {nu: 40, smooth: 16, sz: 1.02, paint: leather, skin: J.hat})
        c.tube([[0, 8.9, 1.6], [0, 9.3, -.6], [0, 7.6, -5.6], [0, 3, -9.4]], .5, {nv: 14, nu: 6, paint: dye('#5a2440', {r: .6}), skin: J.hat})
        for (const [d] of sides) { c.tube([[d * 9.3, -2.4, 0], [d * 9.2, -6.4, 1.2], [d * 7.4, -9.6, 2.6]], t => 1.9 * (1 - t * .6), {nv: 8, nu: 9, flat: .35, face: () => [1, 0, 0], paint: leather, skin: J.head}); }
        for (const [d] of sides) c.at(c.pose(d * 3.7, 4.6, 8, -.5, d * .34), () => { c.at(c.pose(0, 0, 0, Math.PI / 2), () => c.turn([[2.5, -1], [3.1, -.6], [3.2, .4], [2.8, .9], [2.5, .6]], {nu: 26, paint: ink.brass, skin: J.hat})); c.blob(0, 0, .35, 2.6, 2.6, .6, {paint: dye('#62d6c8', {r: .05}), skin: J.hat}) })
        c.ring(9.7, .75, {y: 3.5, lift: a => 1 * Math.cos(a), nv: 40, nu: 6, flat: .5, paint: dye('#3a1a34', {r: .6}), skin: J.hat})
      })
      for (const [x, y, z, r, q] of [[-7.6, 1.6, 5.4, 1.7, 1], [-8.6, -1.6, 3.9, 1.6, 1], [7.6, 1.8, 5.4, 1.8, -1], [8.8, -1.6, 3.7, 1.6, -1], [4.8, 5, 7.4, 1.7, -1]]) curl(c, [x * k, H + y * k, z * k], unit([x, 0, z]), r * k, q, 1, x > 5 ? streak : sheen, J.head)
      for (const [x, y, z] of [[0, -4.6, -8.4], [4.4, -4.4, -7], [-4.4, -4.4, -7]]) curl(c, [x * k, H + y * k, z * k], unit([x, -1, z]), 2.3 * k, 1, 1, hair, J.head)
    }
  }
  ;(looks[id ?? 'inez-bell'] ?? missing(id))()
  trumpet(c, s, {ribbon: id === 'inez-sunburst' ? ink.ivory : id === 'inez-flight' ? ink.coral : null})
  s.hold = 'brass'
  return s
}

// --- Sol -----------------------------------------------------------------------------
const solSkin = '#eba67c'
function sol(c, id) {
  const s = plan({hip: 28.5, knee: 15.6, waist: 34.5, shoulder: 44.5, shoulderX: 8.6, neck: 47, skull: 48.6, head: 57, headR: 9.4, upper: 9.6, fore: 9, hipX: 4.7})
  const violet = dye('#7a49c8', {r: .68}), deep = dye('#3c2478', {r: .7}), lilac = dye('#d7b4ff', {r: .6}), mustard = dye('#ffb93a', {r: .7})
  const f = head(c, s, {skin: solSkin, flush: '#f0604a', blush: .75, lips: '#d0705a', hair: '#e9e2f4', browTone: '#f4eef8', iris: '#3a5a8a', irisLow: '#7ab0d8', lash: 0, line: .16, eye: 2.45, eyeX: 3.3, open: 26, eyeY: .4,
    shape: {jaw: 1.14, chin: 1.1, cheek: 1.2, wide: 1.03, nose: {size: 1.5, wing: 1.2, bridge: 1.15, up: .3}, ear: 1.25},
    brows: {y: 4.4, tilt: .2, arch: .8, w: .85, in: 1.4, out: 5.9}, mouth: {w: 2.5, y: -5.5, lipU: 0, lipD: .5, down: 1.7}})
  neck(c, s, solSkin, 3.3)
  hands(c, s, {skin: solSkin, size: 1.16})
  const k = s.headR / 9, H = s.head, white = paint('#f6f0fb', {r: .5}), shade = paint('#cfc4ea', {r: .5})
  s.faceWide = 1.03; s.springs = []
  whiskers(c, s, f, {paint: white, w: 1.35, y: -.1, path: [[.1, .1], [1.8, .2], [3.6, -.5], [5.2, .1], [6, 1.4]], out: .9})
  // White hair brushed up and over in one big wave.
  const quiff = (full = true) => {
    c.nets(p => Math.max(egg(0, H + 1.3 * k, -1.4 * k, 9.2 * k, 8.7 * k, 8.9 * k)(p), -(p[1] - (H + (p[2] > 0 ? 5 : -4.4) * k)) * .9, p[2] - 5.6 * k), [-10 * k, H - 5.4 * k, -11 * k], [10 * k, H + 10.6 * k, 6.4 * k], 1.05 * k, {paint: p => blend(white, shade, ease(2, -5, (p[1] - H) / k)), skin: J.head})
    for (const [d] of sides) for (let i = 0; i < 3; i++) curl(c, [d * 9 * k, H + (2.6 - i * 2.6) * k, (-1.5 - i * 2.1) * k], unit([d, 0, -.3]), (1.9 - i * .1) * k, d, i, white, J.head)
    if (full) {                                // one lock rolled back over the crown
      const skin = p => { const q = ease(7 * k, 12 * k, p[1] - H) * .8; return [[J.head, 1 - q], [J.hair, q]] }
      mass(c, [[0, 7.2, 4.6, 5.8, 3, 3.4], [.8, 9.2, 5, 5.6, 2.7, 3.4], [1.6, 10.6, 3.2, 5.2, 2.5, 3.8], [1.6, 9.4, -.8, 5.8, 2.6, 4.6], [0, 6.6, -3, 7, 3.2, 5]].map(v => [v[0] * k, H + v[1] * k, v[2] * k, v[3] * k, v[4] * k, v[5] * k]), 1.6, 1 * k, p => blend(white, shade, ease(9, 5.6, (p[1] - H) / k) * .7), skin)
      for (const [x, w] of [[-3.1, 1.2], [.6, 1.5], [4.4, 1.2]]) c.tube([[x - .4, 6.4, 7.2], [x, 9.4, 8.6], [x + .6, 12, 7], [x + 1, 12.9, 3.4], [x + .8, 12, -.6], [x + .4, 10, -4]].map(p => [p[0] * k, H + p[1] * k, p[2] * k]), t => w * k * Math.sin(Math.PI * clamp(t * .86 + .1)) ** .7, {nv: 22, nu: 8, flat: .7, up: [1, 0, 0], paint: white, skin})
      curl(c, [5.6 * k, H + 9.4 * k, 6.6 * k], unit([.7, .1, .7]), 2.1 * k, 1, 2.4, white, skin)
    }
    s.put('hair', 0, H + 7 * k, 2 * k); s.springs.push(spring(s, 'hair', [1, H + 14 * k, 3 * k], {k: 190, damp: 8, lim: .35}))
  }
  const specs = () => glasses(c, s, f, {rim: dye('#2a1f5a', {r: .3}), r: 2.8, wide: 1.12, w: .42, square: 2.8, tilt: -.12, y: .25})
  const U = s.upper, F = s.fore, belly = {w: 1.26, d: 1.28, hemW: 6.4, waistW: 6.3, waistD: 5.6, chestW: 6.5, chestD: 5.1, topW: 6.9}
  const looks = {
    'sol-pleats'() {
      quiff(); specs()
      trousers(c, s, {paint: dye('#1f8f8a', {r: .75}), r: {seat: 6.4, deep: 6, thigh: 4.3, knee: 3.6, cuff: 3.5, end: s.ankle + .8}})
      boots(c, s, {paint: dye('#3a2468', {r: .3}), sole: mustard, top: 6.8, size: 1.1})
      const t = torso(c, s, bust(s, belly), {paint: (a, v) => Math.min(a, tau - a) < .34 ? ink.ivory : violet})
      for (let i = 0; i < 4; i++) button(c, t.on(0, s.waist - 3 + i * 2.8, .05), .62, mustard, t.skin)
      // A coat hem cut in deep pleats that open with the walk.
      skirt(c, s, [[s.hip + 4, 8.2, 7.3], [s.hip - 2, 9.4, 8.6], [s.knee + 2, 11.6, 10.6, 0, -.5]], {open: .42, nu: 84, nv: 8, folds: 18, deep: .075, paint: (u) => Math.floor(u * 36) % 2 ? violet : deep, lining: lilac, edge: lilac, stride: .5, swing: .6})
      belt(c, s, t.on, s.hip + 3.4, {paint: deep, w: 1.2, lift: .35, skin: t.skin})
      sleeves(c, s, [[-1.4, U + F - 2.6, 4.2, 3.3, violet, {mid: 3.7}], [U + F - 2.8, U + F - .2, 3.6, 3.7, lilac]])
      collar(c, s, {paint: deep, lining: lilac, edge: lilac, h: 3.6, r: 4.5, flare: 1.4, gap: .6, y: 1.1})
      for (const [d] of sides) c.tube([[0, s.shoulder + .5, 6.4], [d * 2, s.shoulder + 1.5, 7], [d * 3.8, s.shoulder + .4, 6.6]], t => .5 + 1.1 * t, {nv: 8, nu: 8, flat: .5, face: () => [0, 0, 1], paint: mustard, skin: J.chest})
      c.blob(0, s.shoulder + .6, 6.9, .9, .9, .7, {paint: dye('#f08a2a', {r: .7}), skin: J.chest})
    },
    'sol-loft'() {
      const sail = dye('#fff0d4', {r: .85}), coral = ink.coral
      quiff(); specs()
      trousers(c, s, {paint: deep, r: {seat: 6.4, deep: 6, thigh: 4.2, knee: 3.6, cuff: 3.4}})
      boots(c, s, {paint: coral, sole: ink.night, top: 7.4, size: 1.1})
      const t = torso(c, s, bust(s, belly), {paint: (a, v) => Math.min(a, tau - a) < .5 - .2 * v ? deep : sail})
      const train = [[s.hip + 4.4, 8.3, 7.4], [s.hip - 3, 10, 9.4, 0, -1], [s.knee - 1, 12.6, 13, 0, -4], [3.2, 15.5, 18, 0, -9.4]]
      skirt(c, s, train, {open: 1.0, nu: 100, nv: 14, folds: 16, deep: .07, paint: (u, v) => v > .9 ? coral : Math.floor(u * 33) % 3 === 0 ? violet : sail, lining: lilac, edge: ink.gold, stride: .3, swing: .75})
      for (const [d] of sides) { const line = Array.from({length: 10}, (_, i) => t.on(d * (.5 - .2 * i / 9), mix(s.hip + 3, s.shoulder + 1, i / 9), .25)); c.tube(line, .5, {nv: 18, nu: 7, paint: ink.gold, skin: t.skin}) }
      for (let i = 0; i < 3; i++) { const y = s.waist - 2 + i * 3.6; c.tube([t.on(-.42, y, .4), t.on(0, y - .7, .9), t.on(.42, y, .4)], .32, {nv: 10, nu: 6, paint: coral, skin: t.skin}) }
      sleeves(c, s, [[-1.6, U + 1, 5, 4.6, sail, {mid: 5.2}], [U + .6, U + F - .2, 3.2, 3, violet], [U + F - 1.8, U + F, 3.5, 3.6, ink.gold]])
      collar(c, s, {paint: sail, lining: coral, edge: ink.gold, h: 5.4, r: 4.6, flare: 2.2, gap: .7, y: .8})
    },
    'sol-waltz'() {
      const black = dye('#1c1840', {r: .5}), satin = dye('#4a3f9a', {r: .2}), cream = ink.ivory
      quiff(); specs()
      trousers(c, s, {paint: black, stripe: [[satin, .6, 0]], r: {seat: 6.4, deep: 6, thigh: 4.2, knee: 3.4, cuff: 3.2, end: s.ankle + .6}})
      boots(c, s, {paint: ink.patent, sole: ink.night, top: 6, size: 1.06})
      const t = torso(c, s, bust(s, belly), {paint: (a, v) => { const q = Math.min(a, tau - a); return q < .42 + .2 * v ? cream : black }})
      for (const [d] of sides) {
        c.cloth(5, 12, (u, v) => t.on(d * (.36 + .1 * v + u * (.2 + .5 * Math.sin(Math.PI * Math.min(1, v * .85 + .1)))), mix(s.waist - 2, s.shoulder + 1.4, v), .4), .4, {paint: satin, flip: d < 0, bead: .24, skin: t.skin})
        c.cloth(8, 12, (u, v) => { const a = Math.PI - d * mix(.05, .95, u); return [Math.sin(a) * (8.2 + v * 1.2), s.hip + 4 - v * (17 - 4 * u), Math.cos(a) * (7.2 + v * 1.4)] }, .45, {paint: black, lining: ink.coral, edge: satin, flip: d < 0, skin: p => { const q = clamp((s.hip + 4 - p[1]) / 12); return [[J.hips, 1 - q], [d > 0 ? J.tailL : J.tailR, q]] }})
      }
      s.put('tailL', 3, s.hip + 2, -6.6); s.put('tailR', -3, s.hip + 2, -6.6)
      s.springs.push(spring(s, 'tailL', [3, s.hip - 10, -8], {k: 70, damp: 6, lim: .8}), spring(s, 'tailR', [-3, s.hip - 10, -8], {k: 70, damp: 6, lim: .8}))
      c.tube(Array.from({length: 22}, (_, i) => { const a = i / 22 * tau; return t.on(a, mix(t.y0, t.y1, .5 + .36 * Math.sin(a - .2)), .45) }), 1.5, {closed: true, nv: 46, nu: 8, flat: .24, square: 3, face: (q, p) => [p[0], .2, p[2]], paint: ink.coral, skin: t.skin})
      c.at(c.pose(...t.on(.5, s.waist + 5.6, 1.2)), () => star(c, 1.9, {paint: ink.gold, skin: J.chest, waist: .5}))
      c.blob(...t.on(.82, s.shoulder - 2.6, 1), 1.1, 1.1, .8, {paint: dye('#ffd9e2', {r: .7}), skin: J.chest})
      sleeves(c, s, [[-1.4, U + F - 1.4, 4.2, 3.2, black, {mid: 3.6}], [U + F - 1.6, U + F + .5, 2.9, 2.95, cream]])
      c.ring(4.1, .9, {y: s.shoulder + 2, lift: a => -.6 * Math.cos(a), nv: 30, paint: cream, skin: J.chest})
      for (const [d] of sides) c.tube([[0, s.shoulder + .9, 6], [d * 1.7, s.shoulder + 1.6, 6.5], [d * 3.2, s.shoulder + .9, 6.1]], t => .4 + .9 * t, {nv: 8, nu: 8, flat: .5, face: () => [0, 0, 1], paint: cream, skin: J.chest})
    },
    'sol-cardigan'() {
      const wool = [dye('#f2a23a', {r: .95}), dye('#e0583c', {r: .95}), dye('#2a9a94', {r: .95}), dye('#fbe6bc', {r: .95})]
      specs()
      trousers(c, s, {paint: dye('#3a3f8c', {r: .85}), r: {seat: 6.4, deep: 6, thigh: 4.3, knee: 3.8, cuff: 3.8, end: s.ankle + 1}, cuffs: dye('#8088d8', {r: .85})})
      boots(c, s, {paint: dye('#b3693a', {r: .5}), sole: ink.night, top: 7, size: 1.14})
      const t = torso(c, s, bust(s, {...belly, w: 1.34, d: 1.36, hem: s.hip - 3.5, hemW: 6.8}), {nv: 40, fold: (a, v) => .012 * Math.sin(a * 34), paint: (a, v) => { const q = Math.min(a, tau - a); return q < .13 ? wool[3] : wool[Math.floor(v * 9.4) % 3] }})
      for (let i = 0; i < 4; i++) button(c, t.on(.02, s.hip - 1 + i * 3.6, .1), .95, dye('#7a3a2a', {r: .4}), t.skin)
      sleeves(c, s, [[-1.5, 3.4, 4.6, 4.2, wool[1]], [3.2, 7.4, 4.25, 4.1, wool[2]], [7.2, 11.4, 4.1, 3.9, wool[0]], [11.2, U + F - 2, 3.9, 3.6, wool[1]], [U + F - 2.2, U + F + .2, 3.2, 3.3, wool[3]]])
      c.ring(4.6, 1.5, {y: s.shoulder + 1.5, lift: a => -.9 * Math.cos(a), nv: 36, nu: 10, paint: wool[3], skin: J.chest})
      wearHat(c, s, {y: 3.6, z: -1, pitch: -.14}, () => {
        c.turn([[8.9, -.6], [9.8, -.2], [10, 1.4], [9.7, 2.9], [9, 3]], {nu: 40, wave: a => .012 * Math.sin(a * 30), paint: wool[0], skin: J.hat})
        c.turn([[9.2, 2.6], [9.5, 4.4], [8.6, 7.6], [5.6, 10.2], [1e-3, 11]], {nu: 40, smooth: 14, wave: a => .012 * Math.sin(a * 30), paint: wool[2], skin: J.hat})
        mass(c, Array.from({length: 11}, (_, i) => { const y = 1 - 2 * (i + .5) / 11, q = Math.sqrt(1 - y * y), a = i * 2.4; return [Math.sin(a) * q * 1.5, 12.6 + y * 1.5, Math.cos(a) * q * 1.5, 1.2] }), .6, .7, wool[3], J.hat)
      })
      for (const [d] of sides) for (let i = 0; i < 3; i++) curl(c, [d * 9.2 * k, H + (2 - i * 2.4) * k, (-.5 - i * 2.2) * k], unit([d, 0, -.3]), 1.8 * k, d, i, white, J.head)
      curl(c, [2 * k, H + 6.2 * k, 7.4 * k], unit([.2, .4, 1]), 1.9 * k, 1, 2, white, J.head)
    }
  }
  ;(looks[id ?? 'sol-pleats'] ?? missing(id))()
  accordion(c, s, id === 'sol-waltz' ? {paint: dye('#2a1f6a', {r: .16}), fold: ink.ivory, fold2: ink.coral} : id === 'sol-cardigan' ? {paint: dye('#168a84', {r: .22})} : id === 'sol-loft' ? {paint: dye('#f6e6c4', {r: .24}), fold: violet, fold2: lilac} : {})
  s.hold = 'keys'
  return s
}
export const bandmates = {bass: kai, brass: inez, keys: sol}
