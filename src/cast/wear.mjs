// The wardrobe: garments cut from a few parameters and laid on any body plan.
import {J} from './rig.mjs'
import {ink, mass} from './face.mjs'
import {paint, ball, egg, pill, join, carve, clamp, mix, ease, add, sub, mul, unit, cross, dot, len, tau, span, along, spline} from './clay.mjs'

const sides = [[1, 0, 'L'], [-1, 1, 'R']]
const tones = new Map()
export const dye = (hex, o) => { const k = hex + JSON.stringify(o || 0); if (!tones.has(k)) tones.set(k, paint(hex, o)); return tones.get(k) }

// March from a point until the volume ends. Used to lay trims on soft forms.
export function onto(sdf, from, dir, lift = 0) {
  let t = 0
  const d = unit(dir)
  for (let i = 0; i < 40; i++) { const v = -sdf(add(from, d, t)); if (v < .01) break; t += v * .9 }
  return add(from, d, t + lift)
}

// --- legs ---------------------------------------------------------------
export function trousers(c, s, o) {
  const tone = o.paint, r = {seat: 5.6, deep: 4.9, thigh: 3.7, knee: 2.75, cuff: 2.35, end: s.ankle + 1.6, ...o.r}
  const top = o.top ?? s.hip + 5
  const limb = d => join(1.6, pill([d * (s.hipX - .2), s.hip - 2, 0], [d * s.hipX, s.knee, .35], r.thigh, r.knee), pill([d * s.hipX, s.knee, .35], [d * s.hipX, r.end, -.1], r.knee, r.cuff))
  const L = limb(1), R = limb(-1), seat = egg(0, s.hip + .8, -.25, r.seat, (top - s.hip) + 1.4, r.deep)
  const sdf = p => {
    const legs = Math.min(L(p), R(p)), b = seat(p), q = 2.4, h = Math.max(q - Math.abs(legs - b), 0) / q
    return Math.max(Math.min(legs, b) - h * h * q * .25, r.end - p[1])
  }
  const w = s.hipX + r.thigh + 1.6
  const skin = p => {
    const d = p[0] >= 0, leg = d ? J.legL : J.legR, shin = d ? J.shinL : J.shinR
    const k = ease(s.knee + 3.2, s.knee - 3.2, p[1]), h = ease(s.hip - 4.6, s.hip + 1.8, p[1]) , m = ease(0, 1.8, Math.abs(p[0]))
    if (k > 0) return [[leg, 1 - k], [shin, k]]
    const a = Math.max(h, (1 - m) * .5)
    return [[J.hips, a], [leg, 1 - a]]
  }
  c.nets(sdf, [-w, r.end - .8, -r.deep - 1.6], [w, top + 1.5, r.deep + 1.6], c.detail < .75 ? 1.7 : .95, {paint: tone, skin})
  if (o.stripe) for (const [d] of sides) {
    const pts = []
    for (let i = 0; i <= 12; i++) { const y = mix(r.end + .3, s.hip + 1.5, i / 12); pts.push(onto(sdf, [d * s.hipX, y, 0], [d, 0, .12], .02)) }
    for (const [tone, width, push] of o.stripe) c.tube(pts.map(p => [p[0], p[1], p[2] + push]), width, {nv: 20, nu: 6, flat: .35, face: () => [d, 0, 0], paint: tone, skin})
  }
  if (o.cuffs) for (const [d] of sides) c.loft([d * s.hipX, r.end - .6, -.1], [d * s.hipX, r.end + 1.4, -.1], [[0, r.cuff + .5], [1, r.cuff + .45]], {nu: 18, nv: 2, paint: o.cuffs, skin: d > 0 ? J.shinL : J.shinR})
  return {sdf, skin}
}

export function boots(c, s, o) {
  const top = o.top ?? s.ankle + 4.6, k = o.size ?? 1, toe = o.toe ?? 1, A = s.ankle
  for (const [d, , n] of sides) {
    const X = d * s.hipX, out = d * .12
    const z = (v, x = 0) => [X + (v * Math.sin(out) + x * Math.cos(out)), 0, v * Math.cos(out) - x * Math.sin(out)]
    const at = (v, y, x = 0) => { const p = z(v * k, x * k); return [p[0], y, p[2]] }
    const shape = join(1.9 * k, pill(at(-1.1, 2.5 * k), at(1.6, 2.3 * k), 2.15 * k, 2.2 * k), pill(at(1.2, 2.1 * k), at(4.2, 1.95 * k), 2.15 * k, 2.35 * k * toe), pill(at(-.35, 3 * k), [X, top, -.1], 2.15 * k, (o.shaft ?? 2.95)))
    const sdf = p => Math.max(shape(p), .85 - p[1], p[1] - top)
    const skin = p => { const t = ease(A + .4, A + 3, p[1]); return t <= 0 ? J['foot' + n] : [[J['foot' + n], 1 - t], [J['shin' + n], t]] }
    c.nets(sdf, [X - 4.4 * k, .2, -4.4 * k], [X + 4.4 * k, top + .8, 8 * k], c.detail < .75 ? 1.5 : .78, {paint: typeof o.paint === 'function' ? p => o.paint(p, d) : o.paint, skin})
    // Sole with a heel.
    const line = [[-3.5, 1.5], [-2.4, 2.15], [0, 2.05], [2.4, 2.35 * toe], [4.6, 2.5 * toe], [6.2, 1.7 * toe]]
    const rim = []
    for (const [a, w] of line) rim.push(at(a, 0, w))
    for (const [a, w] of line.slice().reverse()) rim.push(at(a, 0, -w))
    const loop = t => { const N = rim.length, f = t * N, i = Math.floor(f), u = f - i, P = j => rim[(j + N) % N]; const a = P(i - 1), b = P(i), e = P(i + 1), g = P(i + 2); return b.map((_, q) => .5 * (2 * b[q] + (e[q] - a[q]) * u + (2 * a[q] - 5 * b[q] + 4 * e[q] - g[q]) * u * u + (3 * b[q] - a[q] - 3 * e[q] + g[q]) * u * u * u)) }
    const mid = at(1.2, 0), prof = [[1e-3, 0], [.96, 0], [1.04, .16], [1.05, .95], [.98, 1.15], [1e-3, 1.2]]
    c.grid(c.q(26, 10), prof.length - 1, (u, v) => { const [r, y] = prof[Math.round(v * (prof.length - 1))], p = loop(u % 1); return [mix(mid[0], p[0], r), y * (o.lift ?? 1), mix(mid[2], p[2], r)] }, {paint: o.sole, skin: J['foot' + n], wrap: true})
if (o.band) c.at(c.pose(X, top - .35, -.1), () => c.ring((o.shaft ?? 2.95) + .05, .42, {paint: o.band, skin: J['shin' + n], sides: 12, nv: 22}))
  }
}

// --- torso ----------------------------------------------------------------
// rows: [height, half width, half depth, x, z, squareness] from hem to collar
export function torso(c, s, rows, o = {}) {
  const y0 = rows[0][0], y1 = rows[rows.length - 1][0], L = y1 - y0
  const skin = o.skin || (p => {
    const t = ease(s.waist - 3.2, s.waist + 3.4, p[1])
    return t <= 0 ? J.hips : t >= 1 ? J.chest : [[J.hips, 1 - t], [J.chest, t]]
  })
  c.loft([0, y0, 0], [0, y1, 0], rows.map(r => [(r[0] - y0) / L, ...r.slice(1)]), {nu: 36, nv: 22, knots: true, ...o, skin})
  const on = c.on
  return {on: (a, y, lift = 0) => on(a, clamp((y - y0) / L), lift), skin, y0, y1}
}
export const bust = (s, o = {}) => {
  const w = o.w ?? 1, d = o.d ?? 1, h = o.hem ?? s.hip + 1.2, S = s.shoulder
  return [
    [h, (o.hemW ?? 6.7) * w, (o.hemD ?? 5.6) * d, 0, -.1], [s.waist + .6, (o.waistW ?? 5.35) * w, (o.waistD ?? 4.5) * d, 0, 0],
    [S - 4.6, (o.chestW ?? 6.9) * w, (o.chestD ?? 5.5) * d, 0, .35], [S - .6, (o.topW ?? 7.5) * w, 4.7 * d, 0, 0, 2.2],
    [S + 1.1, 5.9 * w, 4.1 * d, 0, -.2], [S + 2.2, 3.7, 3.4, 0, -.3]]
}

export function collar(c, s, o) {
  const y = s.shoulder + (o.y ?? 1.5), h = o.h ?? 3.2, r = o.r ?? 3.7, gap = o.gap ?? .42
  c.cloth(26, 4, (u, v) => {
    const a = gap + u * (tau - 2 * gap), k = r + (o.flare ?? .5) * v, front = Math.max(0, Math.cos(a))
    return [Math.sin(a) * k, y + v * h * (1 - .28 * front) + (o.dip ?? -.5) * front, Math.cos(a) * k * .94 - .35 + front * .25]
  }, .42, {paint: o.paint, lining: o.lining || o.paint, edge: o.edge || o.paint, flip: true, skin: J.chest, bead: .3})
}

// Sleeve bands: list of [from, to, radiusFrom, radiusTo, paint], distances
// along the arm. The first starts at the shoulder.
export function sleeves(c, s, bands, o = {}) {
  for (const [d, i, n] of sides) {
    if (o.only != null && o.only !== i) continue
    const A = s.at('arm' + n), D = s.armDir[i]
    const base = along(A, D, [[0, J['arm' + n]], [s.upper, J['fore' + n]], [s.upper + s.fore + .4, J['hand' + n]]], 2.2)
    const skin = p => {
      const w = base(p), q = dot(sub(p, A), D), t = ease(.8, -3, q)
      return t > 0 ? [[J.chest, t], ...w.map(([b, k]) => [b, k * (1 - t)])] : w
    }
    for (const [a, b, r, q, tone, e = {}] of bands) {
      const mid = e.mid ?? (r + q) / 2
      c.loft(add(A, D, a), add(A, D, b), e.rows || [[0, r, r * (e.deep ?? 1)], [.5, mid, mid * (e.deep ?? 1)], [1, q, q * (e.deep ?? 1)]],
        {nu: 20, nv: Math.max(2, Math.round((b - a) / (e.step ?? 1.2))), round: e.round ?? .3, roundA: e.roundA ?? (a < 0 ? r * .7 : undefined), paint: tone, skin, front: [0, 0, 1], fold: e.fold, capB: e.capB, capA: e.capA})
    }
    if (o.each) o.each(d, i, n, A, D, skin, c.on)
  }
}

export function epaulettes(c, s, o) {
  for (const [d, i, n] of sides) {
    const x = s.shoulderX + (o.out ?? 1.5), y = s.shoulder + (o.up ?? 2.1), w = o.w ?? 4.1
    const skin = [[J.chest, .62], [J['arm' + n], .38]]
    c.at(c.pose(d * x, y, 0, 0, 0, -d * (o.tilt ?? .28)), () => {
      c.blob(0, 0, 0, w, .95, w * .93, {nu: 22, nv: 10, square: 2.5, paint: o.paint, skin})
      c.ring(w * .97, .42, {y: -.12, sz: .93, sides: 20, nv: 30, paint: o.trim, skin})
      c.blob(0, .75, 0, 1, .55, 1, {paint: o.trim, skin, nu: 12, nv: 7})
      if (o.fringe) {
        const N = c.q(17, 8)
        for (let j = 0; j < N; j++) {
          const a = (j / (N - 1) - .5) * 3.5 + Math.PI / 2 * d, px = Math.sin(a) * w * .95, pz = Math.cos(a) * w * .9
          c.tube([[px, -.1, pz], [px * 1.1, -1.5, pz * 1.1], [px * 1.1, -(o.fringe), pz * 1.1]], [.44, .52], {nv: 4, nu: 6, paint: j % 2 ? o.fringeB || o.trim : o.fringeA || ink.ivory, skin: [[J.chest, .45], [J['arm' + n], .55]]})
        }
      }
    })
  }
}

export function button(c, p, r, tone, skin) {
  const n = p.n || [0, 0, 1], z = unit(n), q = add(p, z, r * .25)
  c.at(c.pose(...q, Math.asin(clamp(-z[1], -1, 1)), Math.atan2(z[0], z[2]), 0), () => {
    c.blob(0, 0, 0, r, r, r * .55, {nu: 12, nv: 8, paint: tone, skin})
  })
}

// Cloth ribbon hanging on a chain of bones.
export function ribbon(c, pts, width, o) {
  const bones = o.bones, n = pts.length - 1
  c.tube(pts, o.taper || (t => width * (1 - .12 * Math.cos(t * 9))), {nv: 26, nu: 8, flat: o.flat ?? .16, up: o.up, face: o.face, paint: o.paint, skin: o.skin || (p => {
    let best = 0, q = 1e9
    for (let i = 0; i <= 40; i++) { const t = i / 40, e = len(sub(spline(pts, t), p)); if (e < q) { q = e; best = t } }
    const f = clamp(best * bones.length, 0, bones.length - .001), i = Math.floor(f), u = f - i
    if (i === 0) return u < .5 ? [[o.root ?? J.chest, .5 - u], [bones[0], .5 + u]] : [[bones[0], 1 - (u - .5)], [bones[Math.min(1, bones.length - 1)], u - .5]]
    return u < .5 ? [[bones[i - 1], .5 - u], [bones[i], .5 + u]] : [[bones[i], 1.5 - u], [bones[Math.min(bones.length - 1, i + 1)], u - .5]]
  })})
}

// Skirts of coats and dresses: hang from the hips, split weights with the legs
// so a stride opens the cloth.
export function skirt(c, s, rows, o = {}) {
  const top = rows[0][0], end = rows[rows.length - 1][0], open = o.open ?? 0
  const at = t => spline(rows, t), from = open, to = tau - open
  const folds = o.folds ?? 0, deep = o.deep ?? .06
  const skin = o.skin || (p => {
    const t = clamp((top - p[1]) / (top - end)), a = p[0] / (Math.abs(p[0]) + Math.abs(p[2]) * .6 + .01)
    const lead = t * (o.stride ?? .55) * ease(.05, .6, Math.abs(a)), sw = t * (o.swing ?? .45), k = p[0] > 0 ? J.legL : J.legR
    const low = p[1] < s.knee + 2 ? ease(s.knee + 2, s.knee - 6, p[1]) * (o.shin ?? .5) : 0
    const rest = Math.max(0, 1 - lead - sw)
    return [[J.hips, rest], [J.skirt, sw], [k, lead * (1 - low)], [p[0] > 0 ? J.shinL : J.shinR, lead * low]]
  })
  c.cloth(o.nu || 40, o.nv || 12, (u, v) => {
    const a = mix(from, to, u), r = at(v)
    const k = 1 + (folds ? deep * Math.sin(a * folds + (o.phase || 0)) * ease(.05, .8, v) : 0) + (o.shape ? o.shape(a, v) : 0)
    return [(r[3] || 0) + Math.sin(a) * r[1] * k, r[0] + (o.hem ? o.hem(a, v) : 0), (r[4] || 0) + Math.cos(a) * (r[2] ?? r[1]) * k]
  }, o.thick ?? .5, {paint: o.paint, lining: o.lining, edge: o.edge, flip: true, skin, wrap: !open})
  return {skin, at: (a, v, lift = 0) => { const r = at(v); return [(r[3] || 0) + Math.sin(a) * (r[1] + lift), r[0] + (o.hem ? o.hem(a, v) : 0), (r[4] || 0) + Math.cos(a) * ((r[2] ?? r[1]) + lift)] }}
}

export function belt(c, s, on, y, o) {
  const pts = Array.from({length: 20}, (_, i) => on(i / 20 * tau, y + (o.tilt ? Math.sin(i / 20 * tau) * o.tilt : 0), o.lift ?? .12))
  c.tube(pts, o.w ?? 1.1, {closed: true, nv: 40, nu: 8, flat: .34, square: 3, face: (t, p) => [p[0], 0, p[2]], paint: o.paint, skin: o.skin})
  if (o.buckle) { const p = on(0, y, .5); c.at(c.pose(...p, 0, 0, 0), () => { c.blob(0, 0, 0, 1.5, 1.25, .45, {square: 4, paint: o.buckle, skin: o.skin}); c.blob(0, 0, .28, .85, .65, .3, {square: 4, paint: o.paint, skin: o.skin}) }) }
}

// --- feathers ---------------------------------------------------------------
// A plume is a spine with curling barbs; layered so the edge stays broken.
export function plume(c, spine, size, o) {
  const N = c.q(o.barbs ?? 17, 7), tone = o.paint, tip = o.tip || tone, up = o.up || [1, 0, 0]
  const skin = o.skin
  // Two vanes of soft overlapping barbs. The far vane is shorter, the tips
  // fall, and a few gaps keep the outline from closing into a leaf.
  for (let i = 0; i < N; i++) {
    const t = mix(.05, .97, (i / (N - 1)) ** .92), p = spline(spine, t), d = unit(sub(spline(spine, Math.min(1, t + .02)), spline(spine, Math.max(0, t - .02))))
    const side = unit(sub(up, mul(d, dot(up, d)))), l = size * Math.sin(Math.PI * Math.min(1, t * .74 + .2)) ** .8
    for (const k of [1, -1]) {
      const e = cross(side, d), j = ((i * 7 + (k > 0 ? 3 : 0)) % 5) / 5 - .4, m = l * (k > 0 ? 1 : .82) * (1 + .16 * j), dn = [0, -1, 0], cup = (o.cup ?? .16) * m
      const q1 = add(add(add(p, side, k * m * .30), d, m * .34), e, cup)
      const q2 = add(add(add(p, side, k * m * .66), d, m * .74), dn, m * .05)
      const q3 = add(add(add(p, side, k * m * .86), d, m * 1.12), dn, m * (o.droop ?? .3))
      const q4 = add(add(add(p, side, k * m * .98), d, m * 1.42), dn, m * (o.droop ?? .3) * 1.75)
      c.tube([add(p, d, -m * .1), q1, q2, q3, q4], u => m * .2 * Math.sin(Math.PI * clamp(u * .89 + .1)) ** .75 + .02, {nv: 8, nu: 6, flat: .34, up: add(e, side, -k * .35), paint: u => u > .66 ? tip : tone, skin})
    }
  }
  c.tube(spine, [size * .075 + .12, .06], {nv: 18, nu: 6, paint: o.quill || ink.gold, skin})
}

// --- hats ----------------------------------------------------------------
// Every hat is modelled around the origin with the hairline at y=0 and worn
// by pose, so the same hat can sit straight, back or over one eye.
export function wearHat(c, s, o, fn) {
  const k = s.headR / 9, y = s.head + (o.y ?? 3.4) * k
  s.put('hat', 0, y, 0)
  c.at(c.pose(0, y, (o.z ?? -.5) * k, o.pitch ?? -.06, o.yaw ?? 0, o.roll ?? 0, k), () => fn(c))
}
export function visor(c, r, reach, o) {
  const A = o.angle ?? 1.32
  c.cloth(24, 5, (u, v) => {
    const a = mix(-A, A, u), f = Math.cos(a / A * Math.PI / 2) ** .75, k = r + reach * v * f
    return [Math.sin(a) * k * 1.0, (o.y ?? 0) - (o.drop ?? 2.2) * v * f - .16 * v * v * reach * Math.abs(Math.sin(a)), Math.cos(a) * k]
  }, .42, {paint: o.paint, lining: o.lining || o.paint, edge: o.edge, bead: o.bead ?? .34, skin: J.hat, flip: true})
}
export function hoop(c, s, r, o) {
  for (const [d] of sides) {
    const k = s.headR / 9, x = (9.1 * (o.wide ?? 1)) * k * d, y = s.head - 3.1 * k
    c.blob(x + d * .25, y + .25, -.2, .55, .55, .55, {paint: o.stud || ink.butter, skin: J.head, nu: 10, nv: 6})
    c.at(c.pose(x + d * .3, y - r - .1, -.2, 0, .5 * d, d * .06), () => c.tube(Array.from({length: 14}, (_, i) => [0, Math.cos(i / 14 * tau) * r, Math.sin(i / 14 * tau) * r]), o.w ?? .36, {closed: true, nv: 28, nu: 7, paint: o.paint, skin: J.head}))
  }
}
export function crescent(c, r, o = {}) {       // in the XY plane, facing +Z
  const pts = [], n = 12
  for (let i = 0; i <= n; i++) { const a = mix(-2.35, 2.35, i / n) + Math.PI; pts.push([Math.cos(a) * r * .72, Math.sin(a) * r * .72, 0]) }
  c.tube(pts, t => r * .34 * Math.sin(Math.PI * clamp(t, .03, .97)) ** .8, {nv: 22, nu: 8, flat: o.flat ?? .4, face: () => [0, 0, 1], paint: o.paint, skin: o.skin})
}
export function star(c, r, o = {}) {
  const tip = o.waist ?? .34
  c.grid(c.q(32, 8), 2, (u, v) => {
    const a = u * tau, q = Math.abs(Math.cos(a * 2)), k = r * mix(tip, 1, q ** 6)
    return v < .25 ? [Math.sin(a) * k, Math.cos(a) * k, 0] : v < .75 ? [Math.sin(a) * k * .55, Math.cos(a) * k * .55, r * .13] : [0, 0, r * .2]
  }, {paint: o.paint, skin: o.skin, wrap: true, flip: false})
}
export {sides, mass, span}
