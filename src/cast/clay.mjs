// Modelling kit. Everything on a figure is one of three things: a lofted
// surface (cloth, hats, instruments), a smooth blend of soft volumes (skin,
// hair, hands, boots) or a tube (cords, rims, piping). All of it lands in one
// mesh with smooth normals, per-vertex material and bone weights.
import * as T from '../three.mjs'

export const tau = Math.PI * 2
export const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v
export const mix = (a, b, t) => a + (b - a) * t
export const ease = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t) }
export const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
export const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k]
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
export const len = a => Math.hypot(a[0], a[1], a[2])
export const unit = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l] }
export const lerp3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]

// Paint: colour plus how it takes the light.
const tube = new T.Color()
export function paint(hex, {r = .72, m = 0, g = 0, dye = 0, skin = 0} = {}) {
  tube.set(hex)
  return {c: [tube.r, tube.g, tube.b], r, m, g, dye, skin, id: paint.n = (paint.n || 0) + 1}
}
export const blend = (a, b, t) => ({
  c: lerp3(a.c, b.c, t), r: mix(a.r, b.r, t), m: mix(a.m, b.m, t), g: mix(a.g, b.g, t),
  dye: mix(a.dye, b.dye, t), skin: mix(a.skin, b.skin, t), id: 0
})

// Smooth interpolation through keyed rows of numbers.
export function spline(rows, t) {
  const n = rows.length - 1
  if (n === 0) return rows[0]
  const f = clamp(t) * n, i = Math.min(n - 1, Math.floor(f)), u = f - i
  const a = rows[Math.max(0, i - 1)], b = rows[i], c = rows[i + 1], d = rows[Math.min(n, i + 2)]
  const out = new Array(b.length)
  for (let k = 0; k < b.length; k++) {
    const p = b[k], q = c[k]
    let m0 = (q - a[k]) / 2, m1 = (d[k] - p) / 2
    // Keep the profile from overshooting between two deliberate radii.
    const s = q - p
    if (i > 0 && (p - a[k]) * s <= 0) m0 = 0
    if (i < n - 1 && (d[k] - q) * s <= 0) m1 = 0
    if (i === 0) m0 = s
    if (i === n - 1) m1 = s
    const uu = u * u, u3 = uu * u
    out[k] = p * (2 * u3 - 3 * uu + 1) + m0 * (u3 - 2 * uu + u) + q * (3 * uu - 2 * u3) + m1 * (u3 - uu)
  }
  return out
}

// --- soft volumes -------------------------------------------------------
export const ball = (x, y, z, r) => p => Math.hypot(p[0] - x, p[1] - y, p[2] - z) - r
export const egg = (x, y, z, a, b, c) => p => {
  const u = (p[0] - x) / a, v = (p[1] - y) / b, w = (p[2] - z) / c
  const k = Math.hypot(u, v, w)
  if (k < 1e-4) return -Math.min(a, b, c)
  return k * (k - 1) / Math.hypot(u / a, v / b, w / c)
}
export const pill = (a, b, r, q = r) => {
  const d = sub(b, a), dd = dot(d, d) || 1
  return p => {
    const t = clamp(((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1] + (p[2] - a[2]) * d[2]) / dd)
    return Math.hypot(p[0] - a[0] - d[0] * t, p[1] - a[1] - d[1] * t, p[2] - a[2] - d[2] * t) - mix(r, q, t)
  }
}
export const join = (k, ...parts) => p => {
  let d = parts[0](p)
  for (let i = 1; i < parts.length; i++) {
    const e = parts[i](p), h = Math.max(k - Math.abs(d - e), 0) / k
    d = Math.min(d, e) - h * h * k * .25
  }
  return d
}
export const carve = (k, a, b) => p => {
  const d = a(p), e = -b(p), h = Math.max(k - Math.abs(d - e), 0) / k
  return Math.max(d, e) + h * h * k * .25
}

// --- weights --------------------------------------------------------------
// Skin is a list of [bone, weight]. Functions receive the rest position.
export const span = (a, b, from, to, axis = 1) => p => {
  const t = ease(from, to, p[axis])
  return t <= 0 ? [[a, 1]] : t >= 1 ? [[b, 1]] : [[a, 1 - t], [b, t]]
}
// Along a straight limb from A in direction D: stops are [distance, bone].
export const along = (A, D, stops, soft = 2.4) => p => {
  const s = dot(sub(p, A), D)
  for (let i = 1; i < stops.length; i++) {
    const t = ease(stops[i][0] - soft, stops[i][0] + soft, s)
    if (t < 1) return t <= 0 ? [[stops[i - 1][1], 1]] : [[stops[i - 1][1], 1 - t], [stops[i][1], t]]
  }
  return [[stops[stops.length - 1][1], 1]]
}

export class Clay {
  constructor(detail = 1) {
    this.detail = detail
    this.p = []; this.n = []; this.c = []; this.m = []; this.x = []; this.si = []; this.sw = []; this.ix = []
    this.bone = 0
    this.matrix = null
    this.still = []        // ranges left out of the contact shading
  }
  q(n, least = 3) { return Math.max(least, Math.round(n * this.detail)) }

  // Place a run of pieces with a transform, for props built around the origin.
  at(matrix, fn) {
    const last = this.matrix
    this.matrix = last ? last.clone().multiply(matrix) : matrix
    fn(this)
    this.matrix = last
    return this
  }
  pose(x, y, z, rx = 0, ry = 0, rz = 0, s = 1) {
    return new T.Matrix4().compose(new T.Vector3(x, y, z),
      new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, 'YXZ')),
      Array.isArray(s) ? new T.Vector3(...s) : new T.Vector3(s, s, s))
  }

  vertex(p, n, ink, skin) {
    if (this.matrix) {
      const v = Clay.v.set(...p).applyMatrix4(this.matrix)
      p = [v.x, v.y, v.z]
      const w = Clay.v.set(...n).applyNormalMatrix(Clay.n.getNormalMatrix(this.matrix))
      n = [w.x, w.y, w.z]
    }
    this.p.push(...p); this.n.push(...n)
    this.c.push(...ink.c); this.m.push(ink.r, ink.m, ink.g, 1); this.x.push(ink.dye, ink.skin)
    let list = typeof skin === 'function' ? skin(p) : skin
    if (typeof list === 'number') list = [[list, 1]]
    const a = [0, 0, 0, 0], w = [0, 0, 0, 0]
    let sum = 0
    for (let i = 0; i < Math.min(4, list.length); i++) { a[i] = list[i][0]; w[i] = list[i][1]; sum += list[i][1] }
    this.si.push(...a); this.sw.push(...w.map(v => v / (sum || 1)))
    return this.p.length / 3 - 1
  }

  // A parametric surface. Colours may change from cell to cell without
  // breaking the smooth shading: cells with different paint own their corners.
  grid(nu, nv, f, {paint: ink, skin = this.bone, wrap = false, flip = null, inner = 0} = {}) {
    const cols = wrap ? nu : nu + 1, pts = new Array(cols * (nv + 1)), nor = new Array(pts.length)
    for (let j = 0; j <= nv; j++) for (let i = 0; i < cols; i++) pts[j * cols + i] = f(i / nu, j / nv)
    const P = (i, j) => pts[clamp(j, 0, nv) * cols + (wrap ? (i + nu) % nu : clamp(i, 0, nu))]
    // Closed forms face away from the volume they hold.
    if (flip == null) {
      flip = false
      if (wrap) {
        let o = [0, 0, 0], vol = 0
        for (const p of pts) o = add(o, p, 1 / pts.length)
        for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
          const a = sub(P(i, j), o), b = sub(P(i + 1, j), o), c = sub(P(i + 1, j + 1), o), d = sub(P(i, j + 1), o)
          vol += dot(a, cross(b, c)) + dot(a, cross(c, d))
        }
        flip = vol < 0
      }
    }
    for (let j = 0; j <= nv; j++) for (let i = 0; i < cols; i++) {
      let du = sub(P(i + 1, j), P(i - 1, j)), dv = sub(P(i, j + 1), P(i, j - 1))
      if (len(du) < 1e-5) du = sub(P(i + 1, j < nv / 2 ? j + 1 : j - 1), P(i - 1, j < nv / 2 ? j + 1 : j - 1))
      let n = cross(du, dv)
      if (len(n) < 1e-9) n = [0, 1, 0]
      nor[j * cols + i] = mul(unit(n), flip ? -1 : 1)
    }
    // Poles share one averaged normal.
    for (const j of [0, nv]) {
      let sum = [0, 0, 0], same = true
      for (let i = 0; i < cols; i++) { sum = add(sum, nor[j * cols + i]); if (len(sub(P(i, j), P(0, j))) > 1e-4) same = false }
      if (same && wrap) for (let i = 0; i < cols; i++) nor[j * cols + i] = unit(sum)
    }
    const cell = typeof ink === 'function' ? ink : () => ink
    const own = new Map()
    const take = (i, j, tone) => {
      const k = j * cols + (wrap ? i % nu : i), key = tone.id ? k + ':' + tone.id : k + ':' + tone.c.map(v => v.toFixed(3))
      let id = own.get(key)
      if (id == null) {
        const p = inner ? add(pts[k], nor[k], -inner) : pts[k]
        own.set(key, id = this.vertex(p, nor[k], tone, typeof skin === 'function' ? q => skin(q, (i / nu), j / nv) : skin))
      }
      return id
    }
    const mirrored = this.matrix && this.matrix.determinant() < 0
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const tone = cell((i + .5) / nu, (j + .5) / nv, i, j)
      if (!tone) continue
      const a = take(i, j, tone), b = take(i + 1, j, tone), c = take(i + 1, j + 1, tone), d = take(i, j + 1, tone)
      if (flip !== !!mirrored) this.ix.push(a, c, b, a, d, c)
      else this.ix.push(a, b, c, a, c, d)
    }
    return this
  }

  // Cross-sections along a straight axis. Row: [t, rx, rz, x, z, squareness].
  // Angle 0 is the front (+Z side), so paint and folds can be placed by angle.
  loft(A, B, rows, o = {}) {
    const axis = unit(sub(B, A)), L = len(sub(B, A))
    const front = o.front || [0, 0, 1]
    const side = unit(cross(axis, front)), fwd = unit(cross(side, axis))
    const full = rows.map(r => [r[0], r[1], r[2] ?? r[1], r[3] || 0, r[4] || 0, r[5] ?? 2])
    const nu = this.q(o.nu || 28, 6), body = this.q(o.nv || 24, 2)
    // Ends roll over instead of stopping dead.
    const roll = o.round ?? .35, rollA = o.roundA ?? roll, capA = o.capA ?? true, capB = o.capB ?? true
    const steps = []
    const at = t => {
      const k = full.length - 1
      let i = 0
      while (i < k - 1 && t > full[i + 1][0]) i++
      return spline(full, (i + (full[i + 1][0] > full[i][0] ? clamp((t - full[i][0]) / (full[i + 1][0] - full[i][0])) : 1)) / k)
    }
    const t0 = full[0][0], t1 = full[full.length - 1][0]
    if (capA) for (const a of [0, .5, .78, .94]) steps.push({t: t0, k: Math.sin(a * Math.PI / 2) || 1e-4})
    const seen = o.knots ? full.map(r => r[0]) : []
    const ts = new Set(seen)
    for (let i = 0; i <= body; i++) ts.add(mix(t0, t1, i / body))
    const sorted = [...ts].sort((a, b) => a - b).filter((v, i, l) => !i || v - l[i - 1] > 1e-6)
    for (const t of sorted) steps.push({t, k: 1})
    if (capB) for (const a of [.94, .78, .5, 0]) steps.push({t: t1, k: Math.sin(a * Math.PI / 2) || 1e-4})
    const fold = o.fold, hem = o.hem
    const f = (u, v) => {
      const s = steps[Math.round(v * (steps.length - 1))]
      const r = at(s.t), a = u * tau
      const ca = Math.cos(a), sa = Math.sin(a), e = 2 / r[5]
      const cx = Math.sign(sa) * Math.abs(sa) ** e, cz = Math.sign(ca) * Math.abs(ca) ** e
      const k = s.k * (fold ? 1 + fold(a, s.t) : 1)
      const cap = s.k < 1 ? (s.t === t0 ? -rollA : roll) * Math.cos(Math.asin(clamp(s.k))) : 0
      const h = s.t * L + cap + (hem ? hem(a, s.t) * (s.k < 1 ? s.k : 1) : 0)
      const x = r[3] + r[1] * cx * k, z = r[4] + r[2] * cz * k
      return [A[0] + axis[0] * h + side[0] * x + fwd[0] * z, A[1] + axis[1] * h + side[1] * x + fwd[1] * z, A[2] + axis[2] * h + side[2] * x + fwd[2] * z]
    }
    // Keep the surface so buttons, piping and straps can be laid on it.
    const bare = (a, t) => {
      const r = at(t), ca = Math.cos(a), sa = Math.sin(a), e = 2 / r[5], k = fold ? 1 + fold(a, t) : 1
      const x = r[3] + r[1] * Math.sign(sa) * Math.abs(sa) ** e * k, z = r[4] + r[2] * Math.sign(ca) * Math.abs(ca) ** e * k
      const h = t * L + (hem ? hem(a, t) : 0)
      return [A[0] + axis[0] * h + side[0] * x + fwd[0] * z, A[1] + axis[1] * h + side[1] * x + fwd[1] * z, A[2] + axis[2] * h + side[2] * x + fwd[2] * z]
    }
    this.on = (a, t, lift = 0) => {
      const p = bare(a, t)
      const n = unit(cross(sub(bare(a + .02, t), bare(a - .02, t)), sub(bare(a, Math.min(t1, t + .01)), bare(a, Math.max(t0, t - .01)))))
      const o = sub(p, add(A, axis, t * L)), q = dot(n, o) < 0 ? mul(n, -1) : n
      return Object.assign(add(p, q, lift), {n: q})
    }
    const ink = typeof o.paint === 'function'
      ? (u, v, i, j) => o.paint(u * tau, mix(steps[j].t, steps[j + 1].t, .5), steps[j].k < 1 || steps[j + 1].k < 1)
      : o.paint
    return this.grid(nu, steps.length - 1, f, {...o, paint: ink, wrap: true})
  }

  // Solid of revolution around +Y, profile [[radius, y], ...], corners kept
  // crisp where two neighbouring points repeat.
  turn(profile, o = {}) {
    const nu = this.q(o.nu || 32, 8)
    const rows = []
    for (let i = 0; i < profile.length; i++) rows.push(profile[i])
    const smooth = o.smooth ? Array.from({length: this.q(o.smooth, 4) + 1}, (_, i, n = this.q(o.smooth, 4)) => spline(rows, i / n)) : rows
    const sx = o.sx || 1, sz = o.sz || 1
    return this.grid(nu, smooth.length - 1, (u, v) => {
      const r = smooth[Math.round(v * (smooth.length - 1))], a = u * tau, k = o.wave ? 1 + o.wave(a, r[1]) : 1
      return [Math.sin(a) * r[0] * k * sx, r[1] + (o.lift ? o.lift(a, r[0], r[1]) : 0), Math.cos(a) * r[0] * k * sz]
    }, {...o, wrap: true, paint: typeof o.paint === 'function' ? (u, v, i, j) => o.paint(u * tau, j, (smooth[j][1] + smooth[j + 1][1]) / 2) : o.paint})
  }

  // Round, flat or tapering cord. radius may be a number, [from,to] or t=>r.
  tube(points, radius, o = {}) {
    const n = points.length - 1, closed = !!o.closed
    const nv = this.q(o.nv || Math.max(6, n * 5), 2), nu = this.q(o.nu || 8, 4)
    const rad = typeof radius === 'function' ? radius : Array.isArray(radius) ? t => mix(radius[0], radius[1], t) : () => radius
    const at = t => {
      if (!closed) return spline(points, t)
      const f = ((t % 1 + 1) % 1) * points.length, i = Math.floor(f), u = f - i, N = points.length
      const a = points[(i + N - 1) % N], b = points[i % N], c = points[(i + 1) % N], d = points[(i + 2) % N]
      return b.map((_, k) => .5 * (2 * b[k] + (c[k] - a[k]) * u + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * u * u + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * u * u * u))
    }
    const frames = []
    let nor = o.up ? unit(o.up) : null
    for (let j = 0; j <= nv; j++) {
      const t = j / nv, c = at(t), d = unit(sub(at(closed ? t + .004 : Math.min(1, t + .004)), at(closed ? t - .004 : Math.max(0, t - .004))))
      if (!nor) nor = unit(cross(d, Math.abs(d[1]) > .8 ? [1, 0, 0] : [0, 1, 0]))
      nor = unit(sub(nor, mul(d, dot(nor, d))))
      if (o.face) nor = unit(sub(o.face(t, c), mul(d, dot(o.face(t, c), d))))
      frames.push({c, d, n: nor, b: unit(cross(d, nor))})
    }
    const flat = o.flat ?? 1, caps = closed ? [] : [0, .6, .9]
    const rows = []
    if (!closed) for (const a of caps) rows.push([0, Math.sin(a * Math.PI / 2) || 1e-4, -1])
    for (let j = 0; j <= nv; j++) rows.push([j, 1, 0])
    if (!closed) for (const a of caps.slice().reverse()) rows.push([nv, Math.sin(a * Math.PI / 2) || 1e-4, 1])
    return this.grid(nu, rows.length - 1, (u, v) => {
      const [j, k, s] = rows[Math.round(v * (rows.length - 1))], g = frames[j], t = j / nv
      const r = rad(t), a = u * tau, fl = typeof flat === 'function' ? flat(t) : flat
      const e = o.square ? 2 / o.square : 1
      const ca = Math.cos(a), sa = Math.sin(a)
      const w = Math.sign(ca) * Math.abs(ca) ** e * r * k, h = Math.sign(sa) * Math.abs(sa) ** e * r * fl * k
      const out = s * Math.min(r, r * fl) * Math.cos(Math.asin(clamp(k)))
      return add(add(add(g.c, g.b, w), g.n, h), g.d, out)
    }, {...o, wrap: true, paint: typeof o.paint === 'function' ? (u, v, i, j) => o.paint(rows[Math.min(rows.length - 1, j)][0] / nv, u) : o.paint})
  }

  ring(r, w, o = {}) {
    const n = o.sides || 24
    return this.tube(Array.from({length: n}, (_, i) => {
      const a = i / n * tau
      return [Math.sin(a) * r * (o.sx || 1), (o.y || 0) + (o.lift ? o.lift(a) : 0), Math.cos(a) * r * (o.sz || 1)]
    }), w, {nv: 40, nu: 8, ...o, closed: true})
  }

  blob(x, y, z, a, b = a, c = a, o = {}) {
    const nu = this.q(o.nu || 14, 5), nv = this.q(o.nv || 10, 4)
    const e = o.square ? 2 / o.square : 1, pw = v => Math.sign(v) * Math.abs(v) ** e
    return this.grid(nu, nv, (u, v) => {
      const f = u * tau, g = v * Math.PI, s = Math.sin(g)
      return [x + a * pw(s) * pw(Math.sin(f)), y + b * pw(Math.cos(g)), z + c * pw(s) * pw(Math.cos(f))]
    }, {...o, wrap: true})
  }

  // A sheet of cloth with two faces and a rolled edge. f(u,v) is the outer
  // face. `lining` paints the inside.
  cloth(nu, nv, f, thick, o = {}) {
    nu = this.q(nu, 3); nv = this.q(nv, 2)
    const keep = {...o, flip: !!o.flip}
    const mid = []
    const eps = 1e-3
    const nrm = (u, v) => {
      const a = sub(f(Math.min(1, u + eps), v), f(Math.max(0, u - eps), v)), b = sub(f(u, Math.min(1, v + eps)), f(u, Math.max(0, v - eps)))
      return mul(unit(cross(a, b)), o.flip ? -1 : 1)
    }
    const line = o.lining || o.paint
    this.grid(nu, nv, f, keep)
    this.grid(nu, nv, (u, v) => add(f(u, v), nrm(u, v), -thick), {...keep, paint: line, flip: !o.flip})
    if (o.wrap) {
      for (const v of [0, 1]) this.grid(nu, 2, (u, s) => add(f(u, v), nrm(u, v), -thick * s), {...keep, paint: o.edge || line, flip: (v === 0) !== !!o.flip})
      return this
    }
    const ring = []
    for (let i = 0; i < nu; i++) ring.push([i / nu, 0])
    for (let i = 0; i < nv; i++) ring.push([1, i / nv])
    for (let i = nu; i > 0; i--) ring.push([i / nu, 1])
    for (let i = nv; i > 0; i--) ring.push([0, i / nv])
    mid.length = 0
    const edge = o.edge || (typeof o.paint === 'function' ? o.paint(.5, .5, 0, 0) : o.paint)
    const r = o.bead ?? thick * .75
    this.tube(ring.map(([u, v]) => add(f(u, v), nrm(u, v), -thick / 2)), r, {closed: true, nv: Math.round(ring.length / this.detail), nu: 6, paint: edge, skin: o.skin})
    return this
  }

  // Mesh a blend of volumes. Vertices are pulled onto the true surface and
  // take the true gradient as normal, which keeps it smooth at any density.
  nets(sdf, lo, hi, cell, o = {}) {
    const h = cell / Math.sqrt(this.detail)
    const N = [0, 1, 2].map(i => Math.max(2, Math.ceil((hi[i] - lo[i]) / h)))
    const [X, Y, Z] = N.map(v => v + 1)
    const val = new Float32Array(X * Y * Z)
    const q = [0, 0, 0]
    // Blocks far from the surface are settled with a single sample.
    const M = 4, far = M * h * .87 * 1.35
    for (let k = 0; k < Z; k += M) for (let j = 0; j < Y; j += M) for (let x = 0; x < X; x += M) {
      const c = (M - 1) / 2
      q[0] = lo[0] + (x + c) * h; q[1] = lo[1] + (j + c) * h; q[2] = lo[2] + (k + c) * h
      const d = sdf(q), skip = Math.abs(d) > far
      for (let kk = k; kk < Math.min(Z, k + M); kk++) for (let jj = j; jj < Math.min(Y, j + M); jj++) for (let xx = x; xx < Math.min(X, x + M); xx++) {
        const i = xx + X * (jj + Y * kk)
        if (skip) val[i] = d
        else { q[0] = lo[0] + xx * h; q[1] = lo[1] + jj * h; q[2] = lo[2] + kk * h; val[i] = sdf(q) }
      }
    }
    const at = (x, y, z) => x + X * (y + Y * z)
    const ids = new Int32Array(X * Y * Z).fill(-1)
    const ink = typeof o.paint === 'function' ? o.paint : () => o.paint
    const e = h * .12
    const grad = p => unit([
      sdf([p[0] + e, p[1], p[2]]) - sdf([p[0] - e, p[1], p[2]]),
      sdf([p[0], p[1] + e, p[2]]) - sdf([p[0], p[1] - e, p[2]]),
      sdf([p[0], p[1], p[2] + e]) - sdf([p[0], p[1], p[2] - e])])
    const edges = [[0, 1], [0, 2], [0, 4], [1, 3], [1, 5], [2, 3], [2, 6], [3, 7], [4, 5], [4, 6], [5, 7], [6, 7]]
    for (let z = 0; z < N[2]; z++) for (let y = 0; y < N[1]; y++) for (let x = 0; x < N[0]; x++) {
      const c = []
      let inside = 0
      for (let i = 0; i < 8; i++) { const v = val[at(x + (i & 1), y + (i >> 1 & 1), z + (i >> 2))]; c.push(v); if (v < 0) inside++ }
      if (!inside || inside === 8) continue
      let sx = 0, sy = 0, sz = 0, n = 0
      for (const [a, b] of edges) if (c[a] < 0 !== c[b] < 0) {
        const t = c[a] / (c[a] - c[b])
        sx += mix(a & 1, b & 1, t); sy += mix(a >> 1 & 1, b >> 1 & 1, t); sz += mix(a >> 2, b >> 2, t); n++
      }
      let p = [lo[0] + (x + sx / n) * h, lo[1] + (y + sy / n) * h, lo[2] + (z + sz / n) * h], g
      for (let i = 0; i < 2; i++) { g = grad(p); p = add(p, g, -clamp(sdf(p), -h, h) * .9) }
      g = grad(p)
      ids[at(x, y, z)] = this.vertex(p, g, ink(p, g), o.skin ?? this.bone)
    }
    const pt = i => [this.p[i * 3], this.p[i * 3 + 1], this.p[i * 3 + 2]]
    const quad = (a, b, c, d) => {
      if (a < 0 || b < 0 || c < 0 || d < 0) return
      const A = pt(a), n = cross(sub(pt(c), A), sub(pt(d), pt(b)))
      const up = n[0] * this.n[a * 3] + n[1] * this.n[a * 3 + 1] + n[2] * this.n[a * 3 + 2] + n[0] * this.n[c * 3] + n[1] * this.n[c * 3 + 1] + n[2] * this.n[c * 3 + 2]
      up > 0 ? this.ix.push(a, b, c, a, c, d) : this.ix.push(a, c, b, a, d, c)
    }
    for (let z = 1; z < N[2]; z++) for (let y = 1; y < N[1]; y++) for (let x = 0; x < N[0]; x++) {
      const a = val[at(x, y, z)] < 0, b = val[at(x + 1, y, z)] < 0
      if (a !== b) quad(ids[at(x, y - 1, z - 1)], ids[at(x, y, z - 1)], ids[at(x, y, z)], ids[at(x, y - 1, z)], a)
    }
    for (let z = 1; z < N[2]; z++) for (let y = 0; y < N[1]; y++) for (let x = 1; x < N[0]; x++) {
      const a = val[at(x, y, z)] < 0, b = val[at(x, y + 1, z)] < 0
      if (a !== b) quad(ids[at(x - 1, y, z - 1)], ids[at(x - 1, y, z)], ids[at(x, y, z)], ids[at(x, y, z - 1)], a)
    }
    for (let z = 0; z < N[2]; z++) for (let y = 1; y < N[1]; y++) for (let x = 1; x < N[0]; x++) {
      const a = val[at(x, y, z)] < 0, b = val[at(x, y, z + 1)] < 0
      if (a !== b) quad(ids[at(x - 1, y - 1, z)], ids[at(x, y - 1, z)], ids[at(x, y, z)], ids[at(x - 1, y, z)], a)
    }
    return this
  }

  // Soft contact shading baked into the vertices: every surface element dims
  // the points it faces. This is what seats a collar on a neck.
  settle(strength = 1, reach = 9) {
    const n = this.p.length / 3, area = new Float32Array(n), P = this.p, N = this.n
    for (let i = 0; i < this.ix.length; i += 3) {
      const [a, b, c] = [this.ix[i] * 3, this.ix[i + 1] * 3, this.ix[i + 2] * 3]
      const u = [P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2]], v = [P[c] - P[a], P[c + 1] - P[a + 1], P[c + 2] - P[a + 2]]
      const s = len(cross(u, v)) / 6
      area[a / 3] += s; area[b / 3] += s; area[c / 3] += s
    }
    // Pool the surface into cells so cost follows size, not density.
    const size = 1.9, pool = new Map()
    for (let i = 0; i < n; i++) {
      const j = i * 3
      const o = Math.abs(N[j]) > Math.abs(N[j + 1]) ? (Math.abs(N[j]) > Math.abs(N[j + 2]) ? (N[j] > 0 ? 0 : 1) : (N[j + 2] > 0 ? 4 : 5)) : (Math.abs(N[j + 1]) > Math.abs(N[j + 2]) ? (N[j + 1] > 0 ? 2 : 3) : (N[j + 2] > 0 ? 4 : 5))
      const key = (((Math.floor(P[j] / size) + 64) * 160 + Math.floor(P[j + 1] / size) + 32) * 160 + Math.floor(P[j + 2] / size) + 64) * 6 + o
      let e = pool.get(key)
      if (!e) pool.set(key, e = [0, 0, 0, 0, 0, 0, 0])
      const w = area[i]
      e[0] += P[j] * w; e[1] += P[j + 1] * w; e[2] += P[j + 2] * w; e[3] += N[j] * w; e[4] += N[j + 1] * w; e[5] += N[j + 2] * w; e[6] += w
    }
    const big = reach / 2, bins = new Map(), home = v => Math.floor(v / big) + 40
    for (const e of pool.values()) {
      if (e[6] < 1e-6) continue
      const w = e[6], l = Math.hypot(e[3], e[4], e[5]) || 1, x = e[0] / w, y = e[1] / w, z = e[2] / w
      const key = home(x) * 10000 + home(y) * 100 + home(z)
      if (!bins.has(key)) bins.set(key, [])
      bins.get(key).push(x, y, z, e[3] / l, e[4] / l, e[5] / l, w)
    }
    const r2 = reach * reach, near = new Map(), known = new Map()
    for (let i = 0; i < n; i++) {
      const j = i * 3, x = P[j], y = P[j + 1], z = P[j + 2], nx = N[j], ny = N[j + 1], nz = N[j + 2]
      const same = Math.round(x * 2.2) + ',' + Math.round(y * 2.2) + ',' + Math.round(z * 2.2) + ',' + Math.round(nx * 2) + ',' + Math.round(ny * 2) + ',' + Math.round(nz * 2)
      const had = known.get(same)
      if (had != null) { this.m[i * 4 + 3] = had; continue }
      const bx = home(x), by = home(y), bz = home(z), bk = bx * 10000 + by * 100 + bz
      let list = near.get(bk)
      if (!list) {
        const all = []
        for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) for (let c = -2; c <= 2; c++) {
          const got = bins.get((bx + a) * 10000 + (by + b) * 100 + bz + c)
          if (got) for (const v of got) all.push(v)
        }
        near.set(bk, list = new Float32Array(all))
      }
      let dark = 0
      for (let k = 0; k < list.length; k += 7) {
        const dx = list[k] - x, dy = list[k + 1] - y, dz = list[k + 2] - z
        const up = dx * nx + dy * ny + dz * nz
        if (up <= 0) continue
        const d2 = dx * dx + dy * dy + dz * dz
        if (d2 > r2 || d2 < .05) continue
        const d = Math.sqrt(d2), c = up / d
        if (c < .12) continue
        const face = -(dx * list[k + 3] + dy * list[k + 4] + dz * list[k + 5]) / d
        if (face < -.2) continue
        const w = list[k + 6]
        dark += w * (c - .12) * Math.max(.15, face) / (Math.PI * d2 + w) * (1 - d2 / r2)
      }
      const got = clamp(1 - strength * .95 * (1 - Math.exp(-dark * 1.5)), .12, 1)
      known.set(same, got)
      this.m[i * 4 + 3] = got
    }
    return this
  }

  // Plain arrays, so a worker can do the modelling and hand the result over.
  pack() {
    const n = this.p.length / 3, used = new Uint8Array(64)
    const norm = (src, Type, top) => { const a = new Type(src.length); for (let i = 0; i < src.length; i++) a[i] = Math.round(clamp(src[i]) * top); return a }
    for (let i = 0; i < this.si.length; i++) if (this.sw[i] > 0) used[this.si[i]] = 1
    return {
      used, position: new Float32Array(this.p), normal: new Float32Array(this.n), color: norm(this.c, Uint16Array, 65535),
      finish: norm(this.m, Uint8Array, 255), cloth: norm(this.x, Uint8Array, 255), boneA: Float32Array.from(this.si), boneW: norm(this.sw, Uint16Array, 65535),
      index: n > 65535 ? new Uint32Array(this.ix) : new Uint16Array(this.ix)
    }
  }
}
export function unpack(p) {
  const g = new T.BufferGeometry()
  for (const [name, size, flag] of [['position', 3], ['normal', 3], ['color', 3, true], ['finish', 4, true], ['cloth', 2, true], ['boneA', 4], ['boneW', 4, true]]) g.setAttribute(name, new T.BufferAttribute(p[name], size, !!flag))
  g.setIndex(new T.BufferAttribute(p.index, 1))
  return g
}
Clay.v = new T.Vector3()
Clay.n = new T.Matrix3()
