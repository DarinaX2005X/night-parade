// Registrar Amos Ledger, and Admiral the cat, who outranks him.
import {plan, J, Skeleton} from './rig.mjs'
import {ink, head, neck, hands, mass} from './face.mjs'
import {dye, trousers, boots, torso, bust, collar, sleeves, button, skirt, wearHat, plume, star, sides} from './wear.mjs'
import {glasses} from './band.mjs'
import {held} from './folk.mjs'
import {spring} from './act.mjs'
import {paint, blend, ball, egg, pill, join, carve, clamp, mix, ease, add, unit, tau} from './clay.mjs'

export function registrar(c) {
  const s = plan({hip: 38, knee: 20.5, waist: 44, shoulder: 56, shoulderX: 6.6, hipX: 3.5, neck: 59.5, skull: 61.5, head: 70, headR: 8.6, upper: 12, fore: 11.6, palm: 2.8})
  const bottle = dye('#1f5a56', {r: .62}), deep = dye('#16324e', {r: .6}), lining = dye('#d8543c', {r: .7}), bone = dye('#f6ecd8', {r: .7})
  const f = head(c, s, {skin: '#e6b490', flush: '#e8604a', blush: .5, lips: '#b86a5c', hair: '#3a3350', browTone: '#2c2646', iris: '#4a6a5a', irisLow: '#9ac0a0', lash: 0, line: .16, eye: 2.2, eyeX: 3, open: 20, eyeY: .9,
    shape: {jaw: .86, chin: 1.35, cheek: .72, long: 2.2, wide: .92, nose: {size: 1.45, len: 1.5, up: -.4, bridge: 1.35, wing: .85}, ear: 1.3},
    brows: {y: 4.5, tilt: .9, arch: .2, w: .62, in: 1.2, out: 5.6}, mouth: {w: 2.1, y: -7, lipU: .2, lipD: .42, down: 1.3}})
  neck(c, s, '#e6b490', 2.3)
  hands(c, s, {skin: '#ffffff', glove: 1, size: 1.12})
  const k = s.headR / 9, H = s.head, hair = paint('#3a3350', {r: .4}), grey = paint('#b9b2cf', {r: .5})
  // Hair parted with a ruler, grey wings over the ears, whiskers to the jaw.
  c.nets(p => Math.max(egg(0, H + 1.4 * k, -1.4 * k, 8.3 * k, 8.5 * k, 8.8 * k)(p), -(p[1] - (H + (p[2] > 1 ? 5.6 : -3.6) * k)) * .9, p[2] - 6.2 * k, .42 * k - Math.abs(p[0] - 2.4 * k) - (p[2] < -3 * k ? 2 : 0)), [-9.2 * k, H - 4.6 * k, -11 * k], [9.2 * k, H + 10.8 * k, 7 * k], .9 * k, {paint: p => blend(hair, grey, ease(5.6 * k, 8 * k, Math.abs(p[0]))), skin: J.head})
  for (const [d] of sides) {
    c.tube([[7.9, 2, -.4], [8, -1.4, .9], [7.5, -4.6, 2], [6.2, -7.2, 3.2]].map(([x, y, z]) => [d * x * k, H + y * k, z * k]), t => (1.7 - .9 * t) * k, {nv: 10, nu: 8, flat: .5, face: () => [d, 0, .3], paint: t => t < .5 ? grey : hair, skin: J.head})
    c.tube([[8.2, 2.6, -2.6], [10.4, 4.4, -4.2], [11.6, 6.8, -4.6]].map(([x, y, z]) => [d * x * k, H + y * k, z * k]), t => 1.8 * k * (1 - t) + .1, {nv: 8, nu: 8, flat: .5, face: () => [d, 0, .3], paint: grey, skin: J.head})
  }
  // Spectacles that take the light: pale glass, high gloss, a little glow.
  glasses(c, s, f, {lens: dye('#bff4e2', {r: .03, g: .28}), rim: ink.gold, r: 2.7, x: 3.1, y: .95, w: .3, z: .3})
  c.tube([[8.7 * k, H + .8 * k, 1.4 * k], [9.4 * k, H - 6 * k, 2.4 * k], [7, s.shoulder + 1, 4.6], [4.4, s.shoulder - 4.6, 6.2]], .13, {nv: 16, nu: 4, paint: ink.gold, skin: p => { const t = ease(s.neck, H - 2, p[1]); return [[J.chest, 1 - t], [J.head, t]] }})
  // A pen behind the ear, for emergencies.
  c.tube([[-8.9 * k, H - .6 * k, -3.4 * k], [-9.2 * k, H + 1.9 * k, 4.8 * k]], .34, {nv: 3, nu: 6, paint: lining, skin: J.head}); c.tube([[-9.2 * k, H + 1.9 * k, 4.8 * k], [-9.3 * k, H + 2.3 * k, 6.4 * k]], [.3, .05], {nv: 2, nu: 6, paint: ink.gold, skin: J.head})
  trousers(c, s, {paint: deep, r: {seat: 4.9, deep: 4.4, thigh: 3.1, knee: 2.5, cuff: 2.4, end: s.ankle + .8}})
  boots(c, s, {paint: ink.patent, sole: ink.night, top: 8.4, size: 1.1, toe: .86})
  const t = torso(c, s, bust(s, {w: .92, hem: s.hip, hemW: 6.2, waistW: 5.3, chestW: 6.4, topW: 7.6}), {paint: (a, v) => { const q = Math.min(a, tau - a); return q < .16 + Math.max(0, v - .5) * .5 ? (q < .035 ? ink.gold : lining) : bottle }})
  // The coat reaches his shins and is cut like a page corner.
  skirt(c, s, [[s.hip + 2.6, 6.2, 5.3], [s.hip - 6, 7.4, 6.6, 0, -.2], [s.knee, 8.8, 8, 0, -.8], [7.5, 10.8, 10.2, 0, -2]], {open: .26, nv: 18, paint: bottle, lining, edge: lining, folds: 4, deep: .04, stride: .58, swing: .5, hem: (a, v) => v > .8 ? (v - .8) * 5 * 5 * (Math.cos(a) > 0 ? Math.cos(a) ** 3 : 0) * .9 : 0})
  for (const [d] of sides) {
    c.cloth(5, 12, (u, v) => t.on(d * (.17 + (v > .55 ? (v - .55) * .62 : 0) + u * (.12 + .5 * Math.sin(Math.PI * Math.min(1, v * .86 + .05)))), mix(s.waist + 1, s.shoulder + 1.6, v), .42), .4, {paint: deep, edge: ink.gold, flip: d < 0, bead: .2, skin: t.skin})
    for (let i = 0; i < 3; i++) button(c, t.on(d * .42, s.waist - 3.4 + i * 3, .1), .72, ink.gold, t.skin)
  }
  collar(c, s, {paint: bone, lining: bone, edge: bone, h: 4.4, r: 3.2, flare: .3, gap: .3, y: 1.6, dip: -.2})
  c.tube([[0, s.shoulder + 2, 4.6], [0, s.shoulder - .6, 6.2], [.2, s.shoulder - 4, 6.8]], t => .7 + .9 * t, {nv: 8, nu: 8, flat: .42, face: () => [0, 0, 1], paint: bone, skin: J.chest})
  star(c.at(c.pose(0, 0, 0), () => {}), .01, {paint: ink.gold, skin: J.chest})
  const U = s.upper, F = s.fore
  sleeves(c, s, [[-1.2, U + F - 4.4, 3.3, 2.6, bottle, {mid: 2.8}], [U + F - 4.6, U + F - .6, 3.3, 3.8, deep], [U + F - 4.9, U + F - 4.2, 3.4, 3.4, ink.gold], [U + F - .9, U + F + .5, 2.5, 2.6, bone]])
  // Wax seals on a chain at the hip, one for every street he has closed.
  for (let i = 0; i < 4; i++) { const p = t.on(-.75 - i * .34, s.hip + 1.6 - (i % 2) * 1.3, 1); c.tube([t.on(-.75 - i * .34, s.hip + 4, .5), p], .16, {nv: 2, nu: 4, paint: ink.gold, skin: J.hips}); c.blob(...p, 1.4, 1.4, .7, {paint: [ink.coral, dye('#8c2443', {r: .3}), ink.coral, dye('#e8b23a', {r: .3})][i], skin: J.hips, nu: 12, nv: 7}) }
  wearHat(c, s, {y: 6.2, pitch: -.04, roll: -.05, z: -.4}, () => {
    c.turn([[7.6, -.4], [7.9, .2], [7.7, 2.8], [7.6, 2.9], [7.3, 8], [8.2, 14.4], [7.8, 15.2], [1e-3, 14.6]], {nu: 34, paint: (a, j, y) => y < 2.8 ? lining : deep, skin: J.hat})
    c.turn([[7.2, -.5], [11, .2], [12.4, 1], [12.6, 1.5], [11.8, 1.3], [7.8, .6]], {nu: 38, lift: (a, r) => (r - 7) * .2 * Math.abs(Math.sin(a)) ** 2, paint: deep, skin: J.hat})
    c.loft([4.4, 1.4, 6.9], [5.6, 7.4, 5.7], [[0, 2.2, .18, 0, 0, 5], [1, 2.2, .18, 0, 0, 5]], {front: [.7, 0, .7], nu: 12, nv: 1, round: .05, paint: bone, skin: J.hat})
  })
  held.ledger(c)
  s.holds = 'up'; s.size = 1; s.hold = null
  s.springs = [spring(s, 'skirt', [0, 14, -3], {k: 70, damp: 7, lim: .35})]
  return s
}

// --- the cat -----------------------------------------------------------------------
// Four legs on the same bone rows as everybody else.
export function cat(c) {
  const s = plan()
  const white = paint('#fff4e2', {r: .85}), rust = paint('#ee8a3c', {r: .85}), dark = paint('#3a2548', {r: .8}), pink = paint('#f08a86', {r: .5})
  const spot = p => { const q = Math.sin(p[2] * .42 + 1.2) * Math.cos(p[0] * .5) + (p[1] - 13) * .12; return blend(white, rust, ease(.25, .5, q)) }
  s.put('hips', 0, 10.5, -7); s.put('chest', 0, 11, 5); s.put('head', 0, 16.5, 10)
  s.put('legL', 3, 9, -8); s.put('legR', -3, 9, -8); s.put('armL', 2.8, 9, 7); s.put('armR', -2.8, 9, 7)
  s.put('plumeA', 0, 13, -12); s.put('plumeB', 0, 18.5, -17); s.put('hair', 0, 25.5, -18)
  const trunk = join(4, egg(0, 11, -6.5, 5.9, 6, 7), egg(0, 11.6, 4, 5, 5.6, 6), ball(0, 13.4, 8, 3.6))
  c.nets(trunk, [-7, 4, -15], [7, 19, 13], 1.15, {paint: spot, skin: p => { const t = ease(-5, 3, p[2]); return [[J.hips, 1 - t], [J.chest, t]] }})
  for (const [d] of sides) for (const [z, a, b] of [[-8, 'legL', 'legR'], [7, 'armL', 'armR']]) {
    const bone = J[d > 0 ? a : b], x = d * 3
    c.nets(join(1.2, pill([x, 9, z], [x, 2.4, z + .4], z < 0 ? 2.9 : 2.2, 1.6), egg(x, 1.4, z + 1.3, 1.9, 1.4, 2.4)), [x - 3.6, -.4, z - 3.6], [x + 3.6, 12.6, z + 4.6], .9, {paint: p => p[1] < 3.4 ? white : spot(p), skin: bone})
  }
  c.tube([[0, 12, -12], [0, 15, -15.4], [0, 19.4, -17.2], [.6, 24, -17.8], [1.6, 28.6, -16.4], [2.6, 30, -13.8]], t => 1.7 - .5 * t, {nv: 18, nu: 9, paint: t => Math.floor(t * 7) % 2 ? rust : white, skin: p => { const t = ease(15, 20, p[1]), u = ease(22, 27, p[1]); return [[J.plumeA, 1 - t], [J.plumeB, t * (1 - u)], [J.hair, t * u]] }})
  // A wide, unimpressed face.
  const Y = 18.4, Z = 12
  c.nets(join(1.6, egg(0, Y, Z, 6.7, 5.6, 5.4), ball(2.3, Y - 2, Z + 3.6, 2.2), ball(-2.3, Y - 2, Z + 3.6, 2.2), pill([4.1, Y + 3.4, Z], [5, Y + 7.4, Z - .4], 2, .5), pill([-4.1, Y + 3.4, Z], [-5, Y + 7.4, Z - .4], 2, .5)), [-8, Y - 7, Z - 6.6], [8, Y + 9, Z + 7.4], .72, {paint: p => { const l = p[1] - Y, f = p[2] - Z; return blend(white, rust, ease(1.2, 2.4, l + Math.abs(p[0]) * .35 - Math.max(0, f) * .25 + (p[0] > 0 ? .9 : -.8))) }, skin: J.head})
  for (const [d] of sides) {
    c.blob(d * 4.5, Y + 5.4, Z + .8, 1, 1.9, .7, {paint: pink, skin: J.head, nu: 8, nv: 6})
    const E = [d * 2.9, Y + .9, Z + 3.4]
    s.put(d > 0 ? 'lidL' : 'lidR', ...E)
    c.blob(...E, 1.75, 1.75, 1.75, {paint: paint('#ffd23f', {r: .15, g: .25}), skin: J.head, nu: 16, nv: 11})
    c.blob(E[0] + d * .1, E[1], E[2] + 1.15, .62, 1.3, .75, {paint: ink.pupil, skin: J.head, nu: 10, nv: 8})
    c.blob(E[0] - .4, E[1] + .7, E[2] + 1.6, .3, .3, .25, {paint: ink.glint, skin: J.head, nu: 6, nv: 5})
    c.grid(14, 6, (u, v) => { const a = (u - .5) * Math.PI, r = 1.92, x = Math.sin(a) * r * .99, q = Math.sqrt(r * r - x * x), f = mix(.12 - d * 0, 2.1, v) + .0; return [E[0] + x, E[1] + q * Math.sin(f), E[2] + q * Math.cos(f)] }, {paint: rust, skin: J[d > 0 ? 'lidL' : 'lidR']})
    for (const y of [-.2, .5, 1.2]) c.tube([[d * 3.2, Y - 1.8, Z + 5.2], [d * 6.6, Y - 1.6 + y, Z + 5], [d * 10, Y - 2.2 + y * 1.8, Z + 3.6]], [.13, .03], {nv: 5, nu: 4, paint: ink.ivory, skin: J.head})
  }
  c.blob(0, Y - .9, Z + 5.7, .85, .6, .6, {paint: pink, skin: J.head, nu: 10, nv: 6})
  c.tube([[-1.5, Y - 2.6, Z + 5.5], [-.6, Y - 2.9, Z + 5.8], [0, Y - 1.9, Z + 5.9], [.6, Y - 2.9, Z + 5.8], [1.5, Y - 2.6, Z + 5.5]], .17, {nv: 10, nu: 5, paint: dark, skin: J.head})
  // Collar and one gold medal.
  c.at(c.pose(0, 14.4, 8.6, .7), () => c.ring(4.3, .75, {paint: dye('#2a4fa8', {r: .5}), skin: J.chest, nv: 24}))
  c.blob(0, 10.9, 11.6, 1.5, 1.5, .6, {paint: ink.gold, skin: J.chest, nu: 12, nv: 7})
  s.four = true; s.size = 1.25
  return s
}

import {I, rot, vec} from './swift.mjs'
const sin = Math.sin, cos = Math.cos
// How Admiral moves: loaf, sit and stare, walk when he feels like it, leap.
export class Cat {
  constructor(built, flock) {
    this.body = built.body; this.built = built; this.sk = new Skeleton(built.body, flock); this.sk.used = built.used
    this.m = new Float32Array(16); this.pos = [0.5, 0, 0]; this.yaw = 0; this.born = true; this.phase = 0; this.w = [0.5, 0, 0, 0]; this.walk = 0; this.blink = 2; this.size = built.body.size
  }
  get row() { return this.sk.row }
  free() { this.sk.free() }
  glide(a) { this.m[12] = a.x; this.m[13] = a.y; this.m[14] = a.z }
  update(a, f) {
    const sk = this.sk, S = this.size, dt = Math.min(f.dt, .05), w = this.w
    const dx = a.x - this.pos[0], dz = a.z - this.pos[2], moved = this.born ? 0 : Math.sqrt(dx * dx + dz * dz)
    this.pos[0] = a.x; this.pos[2] = a.z
    const want = Math.atan2(a.dx || 0, a.dz ?? 1), gap = Math.atan2(sin(want - this.yaw), cos(want - this.yaw))
    this.yaw += this.born ? gap : gap * (1 - Math.exp(-dt * 8)); this.born = false
    const speed = dt > 0 ? moved / dt : 0, leap = a.act === 'leap', k = 1 - Math.exp(-dt * 9)
    if (speed < 600) this.phase += moved / (26 * S)
    this.walk += ((speed > 12 && !leap ? 1 : 0) - this.walk) * k
    const loaf = a.act === 'loaf' || a.act === 'sulk' ? 1 : 0, sit = !loaf && !leap && speed < 12 ? 1 : 0
    w[0] += (loaf * (1 - this.walk) - w[0]) * k; w[1] += ((leap ? 1 : 0) - w[1]) * (1 - Math.exp(-dt * 20)); w[2] += (sit * (1 - this.walk) - w[2]) * k
    const L = w[0], J2 = w[1], Z = w[2], t = f.t, breathe = sin(t * 2.2) * .12, ph = this.phase * Math.PI * 2
    sk.put(J.root, I, vec(0, 0, 0))
    sk.set(J.hips, rot(-.15 * J2 - .5 * Z, 0, 0), 0, -5.2 * L - 4 * Z + breathe + .5 * sin(ph * 2) * this.walk, 2 * Z)
    const hy = sk.T[J.hips]
    sk.put(J.chest, rot(.25 * J2 - .42 * Z, 0, 0), vec(0, 11 - 5 * L + 1.6 * Z + 2 * J2 + .4 * sin(ph * 2 + 1) * this.walk, 5 - 1.4 * Z - L)); void hy
    const look = a.look ? Math.max(-.9, Math.min(.9, Math.atan2(sin(Math.atan2(a.look.x - a.x, a.look.z - a.z) - this.yaw), cos(Math.atan2(a.look.x - a.x, a.look.z - a.z) - this.yaw)))) : .2 * sin(t * .5)
    this.turnHead = (this.turnHead || 0) + (look - (this.turnHead || 0)) * (1 - Math.exp(-dt * 4))
    const C = sk.T[J.chest]
    sk.put(J.head, rot(.05 * sin(t * .7) + .1 * L, this.turnHead, .12 * sin(f.beat * Math.PI / 2) * (a.tier ? 1 : .3)), vec(0, C[1] + 5.5 - 1.2 * L, C[2] + 5))
    for (let i = 0; i < 4; i++) {
      const front = i > 1, d = i % 2 ? -1 : 1, b = front ? (d > 0 ? J.armL : J.armR) : (d > 0 ? J.legL : J.legR), s = sin(ph + (front === (d > 0) ? 0 : Math.PI))
      const swing = s * .55 * this.walk + (front ? -1.15 : 1.1) * J2 + (front ? -1.25 : -1.35) * L + (front ? -.12 : -1.1) * Z
      sk.put(b, rot(swing, 0, 0), vec(d * 3, Math.max(0, cos(ph + (front === (d > 0) ? 0 : Math.PI))) * 1.4 * this.walk + 9 - 5.6 * L + (front ? .8 : -5.6) * Z + J2 * 2, (front ? 7 - 1.6 * Z : -8 + 2.4 * Z)))
    }
    const H = sk.T[J.hips], q = sin(t * 1.7)
    sk.put(J.plumeA, rot(-.9 * L - .6 * Z + .5 * J2, 0, .25 * q), vec(0, H[1] + 2.5, H[2] - 5 + 1.2 * Z)); sk.set(J.plumeB, rot(-.35 * L + .4 * J2, 0, .35 * sin(t * 1.7 - .8))); sk.set(J.hair, rot(.2, 0, .5 * sin(t * 1.7 - 1.6)))
    this.blink -= dt; if (this.blink < -.16) this.blink = 2 + 3 * Math.abs(sin(t * 7.7))
    const shut = this.blink < 0 ? 1 : a.mood === 'curious' ? 0 : .45 + .3 * L, lid = rot(.15 + shut * 1.25 - .1, 0, 0)
    sk.set(J.lidL, lid); sk.set(J.lidR, lid)
    const m = this.m, cs = cos(this.yaw) * S, sn = sin(this.yaw) * S
    m[0] = cs; m[2] = -sn; m[5] = S; m[8] = sn; m[10] = cs; m[12] = a.x; m[13] = a.y || 0; m[14] = a.z; m[15] = 1
    sk.write()
    return this
  }
}
