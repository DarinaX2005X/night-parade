// Heads, faces and hair. A head is one smooth volume. Eyes are real spheres
// under real lids, the mouth is a set of layers that stretch between four
// bones, so every expression is a pose and never a texture swap.
import {J} from './rig.mjs'
import {paint, blend, ball, egg, pill, join, carve, clamp, mix, ease, add, sub, mul, unit, cross, len, tau} from './clay.mjs'

export const ink = {
  white: paint('#fff6e6', {r: .22}), glint: paint('#ffffff', {r: .3, g: .55}),
  pupil: paint('#120b1c', {r: .12}), lash: paint('#1c1026', {r: .5}),
  teeth: paint('#fffaf0', {r: .3}), maw: paint('#4a1220', {r: .7}), tongue: paint('#e8566a', {r: .45}),
  gold: paint('#ffb43f', {r: .3, m: .72}), deepgold: paint('#d98a2a', {r: .36, m: .72}),
  brass: paint('#f5a53a', {r: .2, m: .85}), butter: paint('#ffe9b1', {r: .7}), ivory: paint('#fff3d6', {r: .78}),
  navy: paint('#1b2550', {r: .62}), night: paint('#12183a', {r: .55}), coral: paint('#f4523f', {r: .66}),
  wine: paint('#a5253c', {r: .7}), petrol: paint('#16777b', {r: .5}), mint: paint('#72e0c0', {r: .55}),
  patent: paint('#141a3a', {r: .16}), copper: paint('#e8744a', {r: .26, m: .8}), silver: paint('#cdd8f0', {r: .24, m: .85})
}

// The shape of a skull, as one function the rest of the face sits on.
export function skull(s, o = {}) {
  const H = s.head, k = s.headR / 9, w = o.wide ?? 1, jaw = o.jaw ?? 1, chin = o.chin ?? 1, long = o.long ?? 0
  const e = (x, y, z, ...r) => egg(x * k, H + y * k, z * k, ...r.map(v => v * k))
  const b = (x, y, z, r) => ball(x * k, H + y * k, z * k, r * k)
  const cheek = o.cheek ?? 1, nose = o.nose ?? {}
  const base = join(4.4 * k,
    e(0, 1.3, -.7, 8.35 * w, 8.1, 8.6), e(0, -3.1 - long * .5, 1.3, 6.7 * jaw, 6.4 + long * .5, 6.3),
    b(0, -7.3 - long, 4 , 2.2 * chin), b(4.1 * w, -2.7, 4.2, 3.1 * cheek), b(-4.1 * w, -2.7, 4.2, 3.1 * cheek))
  const lug = o.ear ?? 1
  const ears = lug ? [e(8.5 * w, -.9, -.5, 1.35, 2.4 * lug, 1.8 * lug), e(-8.5 * w, -.9, -.5, 1.35, 2.4 * lug, 1.8 * lug)] : []
  const n = {size: 1, up: 0, bridge: 1, len: 0, wing: 1, ...nose}
  const beak = join(1.1 * k,
    pill([0, H + 1.6 * k, 7.6 * k], [0, H + (-2 + n.up - n.len) * k, (8.7 + .9 * n.size) * k], .7 * k * n.bridge, 1.22 * k * n.size),
    b(1.05 * n.size, -2.35 + n.up * .8 - n.len, 8.35, .82 * n.size * n.wing), b(-1.05 * n.size, -2.35 + n.up * .8 - n.len, 8.35, .82 * n.size * n.wing))
  const full = join(.9 * k, base, ...ears)
  const sdf = p => { const a = full(p), c = beak(p), q = 1.5 * k, h = Math.max(q - Math.abs(a - c), 0) / q; return Math.min(a, c) - h * h * q * .25 }
  const face = (x, y) => {                     // front surface height, nose left out
    let z = 13 * k
    for (let i = 0; i < 40; i++) { const d = base([x, y, z]); if (d < .004) break; z -= d * .92 }
    return z
  }
  return {sdf, base, face, k, H}
}

export function head(c, s, o) {
  const form = skull(s, o.shape), {k, H, face} = form
  const skin = paint(o.skin, {r: .5, skin: 1}), flush = paint(o.flush || '#f4523f', {r: .5, skin: 1})
  const shade = paint(o.lid || o.skin, {r: .42, skin: 1}), lipTone = paint(o.lips || '#d4483f', {r: .28, skin: .6})
  const stubble = o.stubble && paint(o.stubble, {r: .7, skin: .6})
  c.bone = J.head
  const small = c.detail < .75
  const w = form.k * (9.6 * (o.shape?.wide ?? 1)), eyeY = H + (o.eyeY ?? .35) * k
  const pink = o.blush ?? .5
  c.nets(form.sdf, [-w - k, H - (11.6 + (o.shape?.long || 0)) * k, -10 * k], [w + k, H + 10 * k, 12.2 * k], (small ? 1.5 : .74) * k, {
    skin: J.head,
    paint: p => {
      const x = Math.abs(p[0]) / k, y = (p[1] - H) / k, z = p[2] / k
      let t = skin
      if (pink && z > 2) t = blend(t, flush, pink * Math.exp(-((x - 4.9) ** 2 + (y + 2.5) ** 2) / 3.4))
      if (z > 8.6 && y > -3.6 && y < 0) t = blend(t, flush, pink * .42 * ease(8.6, 10, z))
      if (Math.abs(p[0]) / k > 7.8 * (o.shape?.wide ?? 1)) t = blend(t, flush, .22)
      if (stubble && z > 0 && y < -2.8) t = blend(t, stubble, .55 * ease(-2.8, -4.2, y) )
      return t
    }
  })

  // Eyes
  const ex = (o.eyeX ?? 3.35) * k, er = (o.eye ?? 2.75) * k
  const ez = face(ex, eyeY) - er * (o.sink ?? .60)
  const open = o.open ?? 30, lashy = o.lash ?? 1
  const iris = paint(o.iris || '#7a3f22', {r: .12}), glowy = paint(o.irisLow || '#d98a3a', {r: .12})
  s.eye = {x: ex, y: eyeY, z: ez, r: er, open}
  for (const [d, lid, low, eye, brow] of [[1, 'lidL', 'lowL', 'eyeL', 'browL'], [-1, 'lidR', 'lowR', 'eyeR', 'browR']]) {
    const E = [d * ex, eyeY, ez]
    for (const n of [lid, low, eye]) s.put(n, ...E)
    const toe = d * (o.toe ?? 5) * Math.PI / 180            // eyes look slightly outward with the skull
    const dir = (az, el) => { const a = az + toe; return [Math.sin(a) * Math.cos(el), Math.sin(el), Math.cos(a) * Math.cos(el)] }
    c.blob(...E, er, er, er, {nu: 22, nv: 16, paint: ink.white, skin: J.head})
    const cap = (rad, lift, ang, tone, bone, off = [0, 0], nu = 22) => c.grid(c.q(nu, 8), c.q(5, 2), (u, v) => {
      const a = u * tau, b = v * ang, f = dir(off[0], off[1]), X = unit(cross([0, 1, 0], f)), Y = cross(f, X)
      return add(E, add(add(mul(f, Math.cos(b)), X, Math.sin(b) * Math.cos(a)), Y, Math.sin(b) * Math.sin(a)), rad + lift)
    }, {paint: tone, skin: bone, wrap: true, flip: true})
    const ring = o.pupil ?? 1
    cap(er, .05 * k, .66 * ring, small ? iris : (u, v) => v > .82 ? ink.pupil : blend(iris, glowy, clamp(-Math.sin(u * tau) * .9 + .1) * ease(.2, .7, v)), J[eye])
    cap(er, .085 * k, .36 * ring, ink.pupil, J[eye])
    if (!small || o.glint) cap(er, .12 * k, .15, ink.glint, J[eye], [-.27, .3], 12)
    if (!small) cap(er, .11 * k, .07, ink.glint, J[eye], [.25, -.28], 10)

    // Upper lid: a shell that turns about the line between the eye corners.
    const R = er + (small ? .18 : .16) * k
    const onlid = (t, phi, r) => { // t -1..1 across, phi up from front
      const x = t * r * .997, rr = Math.sqrt(Math.max(0, r * r - x * x))
      const q = [x, rr * Math.sin(phi), rr * Math.cos(phi)], a = toe
      return [E[0] + q[0] * Math.cos(a) + q[2] * Math.sin(a), E[1] + q[1], E[2] - q[0] * Math.sin(a) + q[2] * Math.cos(a)]
    }
    const rad = Math.PI / 180, up = open * rad, tilt = (o.tilt ?? 6) * rad * d
    const edge = t => up + tilt * t - (o.almond ?? 5) * rad * (1 - t * t) * 0
    c.grid(c.q(18, 8), c.q(9, 4), (u, v) => onlid(Math.sin((u - .5) * Math.PI), mix(edge(2 * u - 1), up + 115 * rad, v), R), {paint: shade, skin: J[lid], flip: false})
    const low0 = -(o.low ?? 36) * rad
    c.grid(c.q(18, 8), c.q(6, 3), (u, v) => onlid(Math.sin((u - .5) * Math.PI), mix(low0, low0 - 80 * rad, v), er + .09 * k), {paint: skin, skin: J[low], flip: true})
    // Lash line thickens outward and lifts off at the corner.
    const lp = []
    for (let i = 0; i <= 8; i++) { const t = -0.97 + i / 8 * 1.94; lp.push(onlid(t * d, edge(t * d), R + .06 * k)) }
    if (lashy) {
      const last = lp[lp.length - 1], wing = lashy * .95 * k
      lp.push(add(last, [d * .62 * wing, .34 * wing, -.22 * wing]), add(last, [d * 1.2 * wing, .95 * wing, -.55 * wing]))
    }
    const lw = (o.line ?? (lashy ? .26 : .15)) * k * (small ? 1.5 : 1)
    c.tube(lp, t => lw * (.45 + .9 * ease(0, .7, t)) * (lashy ? 1 - .92 * ease(.82, 1, t) : 1), {nv: 18, nu: 7, paint: ink.lash, skin: J[lid]})
    if (lashy > .8 && !small) for (const [t, l] of [[.5, .8], [.74, 1.05]]) {
      const a = onlid(t * d, edge(t * d), R), out = unit(sub(a, E))
      c.tube([a, add(add(a, out, l * .5 * k), [d * .2 * k, .12 * k, 0]), add(add(a, out, l * .8 * k), [d * .5 * k, l * .62 * k, 0])], [.13 * k, .02 * k], {nv: 5, nu: 6, paint: ink.lash, skin: J[lid]})
    }
    // Brow
    if (o.brow !== 0) {
      const b = {y: 4.3, tilt: .5, arch: .75, w: .52, in: 1.35, out: 6, ...o.brows}
      const pts = []
      for (let i = 0; i <= 6; i++) {
        const t = i / 6, x = mix(b.in, b.out, t) * k * d, y = H + (b.y + b.tilt * t + b.arch * Math.sin(Math.PI * Math.min(1, t * 1.15) ** 1.2) - .9 * ease(.6, 1, t)) * k
        pts.push([x, y, face(x, y) + .12 * k])
      }
      s.put(brow, pts[2][0], pts[2][1], pts[2][2])
      c.tube(pts, t => b.w * k * (small ? 1.25 : 1) * (.72 + .5 * ease(0, .25, t)) * (1 - .78 * ease(.45, 1, t)), {nv: 14, nu: 8, flat: .55, face: (t, p) => [p[0] * .05, .15, 1], paint: paint(o.browTone || o.hair || '#1c1026', {r: .8}), skin: J[brow]})
    }
  }

  // Mouth. Modelled open; the pose closes it.
  const m = {y: -4.75, w: 2.7, up: .35, down: 1.9, lipU: .62, lipD: .72, bow: .16, ...o.mouth}
  const MY = H + m.y * k, MW = m.w * k
  const mid = t => 1 - Math.abs(t) ** 2.2
  const lineY = (t, v) => MY + mix(m.up, -m.down, v) * k * mid(t)
  const on = (x, y, lift) => [x, y, face(x, y) + lift * k]
  s.mouth = {x: MW, y: MY, z: face(0, MY), up: m.up * k, down: m.down * k}
  s.put('mouthL', MW, MY, face(MW, MY)); s.put('mouthR', -MW, MY, face(MW, MY))
  s.put('lipU', 0, MY, s.mouth.z); s.put('lipD', 0, MY, s.mouth.z)
  const weigh = (t, v) => {
    const a = mid(t), side = t > 0 ? J.mouthL : J.mouthR
    return [[side, Math.max(0, 1 - a)], [J.lipU, a * clamp(1 - v)], [J.lipD, a * clamp(v)]]
  }
  const strip = (nu, nv, f, tone, w2) => c.grid(c.q(nu, 8), c.q(nv, 1), f, {paint: tone, flip: false, skin: (p, u, v) => w2(u, v)})
  const T = u => -(2 * u - 1)
  if (!small) {
    strip(20, 4, (u, v) => on(T(u) * MW, lineY(T(u), v), .05), ink.maw, (u, v) => weigh(T(u), v))
    strip(14, 2, (u, v) => { const t = T(u) * .72, y = lineY(t, mix(1, .52 + .25 * t * t, v)); return on(t * MW, y, .10) }, ink.tongue, (u, v) => weigh(T(u) * .72, mix(1, .52 + .25 * (T(u) * .72) ** 2, v)))
    strip(18, 2, (u, v) => { const t = T(u) * .93; return on(t * MW, lineY(t, v * .4), .15) }, ink.teeth, (u, v) => weigh(T(u) * .93, v * .4))
  } else strip(10, 2, (u, v) => on(T(u) * MW, lineY(T(u), v), .12), v => ink.maw, (u, v) => weigh(T(u), v))
  if (m.lipU) {
    const lip = (dir, thick, v0) => strip(22, small ? 2 : 6, (u, v) => {
      const t = T(u), taper = (1 - Math.abs(t) ** 3) * .95 + .05, a = v * Math.PI
      const bow = dir > 0 ? 1 - m.bow * 1.8 * Math.exp(-t * t * 40) + .12 * Math.exp(-((Math.abs(t) - .24) ** 2) * 30) : 1
      const y = lineY(t, v0) + dir * (1 - Math.cos(a)) / 2 * thick * k * taper * bow * (dir > 0 ? 1 : 1)
      const q = on(t * MW * 1.03, y, .06 + .42 * Math.sin(a) ** .8 * taper)
      return q
    }, lipTone, (u, v) => weigh(T(u), v0))
    lip(-1, m.lipD, 1)
    // The upper lip runs the other way round, so its face is mirrored.
    c.grid(c.q(22, 8), c.q(small ? 2 : 6, 2), (u, v) => {
      const t = -T(u), taper = (1 - Math.abs(t) ** 3) * .95 + .05, a = v * Math.PI
      const bow = 1 - m.bow * 2.4 * Math.exp(-t * t * 44) + .14 * Math.exp(-((Math.abs(t) - .26) ** 2) * 30)
      return on(t * MW * 1.03, lineY(t, 0) + (1 - Math.cos(a)) / 2 * m.lipU * k * taper * bow, .06 + .36 * Math.sin(a) ** .8 * taper)
    }, {paint: lipTone, flip: false, skin: (p, u) => weigh(-T(u), 0)})
  } else if (!small) {
    c.tube(Array.from({length: 9}, (_, i) => { const t = -1 + i / 4; return on(t * MW, lineY(t, 1), .08) }), .16 * k, {nv: 16, nu: 6, paint: blend(skin, ink.maw, .45), skin: p => weigh(clamp(p[0] / MW, -1, 1), 1)})
  }
  if (o.freckles && !small) for (const [x, y, r] of [[3.1, -1.6, .2], [4, -2, .24], [4.9, -1.5, .2], [3.7, -2.9, .17], [5.5, -2.3, .18], [4.6, -3, .15]])
    for (const d of [-1, 1]) { const p = on(d * x * k, H + y * k, 0); c.blob(...p, r * k, r * k, .09 * k, {nu: 8, nv: 5, paint: paint(o.freckles, {r: .4}), skin: J.head}) }
  return {...form, skinPaint: skin, on}
}

// A neck that follows the head at the top and the chest at the bottom.
export function neck(c, s, tone, r = 2.7) {
  const n = s.neck, t = s.skull
  c.loft([0, n - 4, -.6], [0, t + 2.5, .1], [[0, r * 1.5], [.28, r * 1.12], [.6, r], [1, r * 1.12]], {nu: 18, nv: 10, paint: paint(tone, {r: .5, skin: 1}),
    skin: p => { const v = ease(n - 1.5, t + 1.5, p[1]); return [[J.chest, clamp(1 - v * 2)], [J.neck, 1 - Math.abs(1 - v * 2)], [J.head, clamp(v * 2 - 1)]] }})
}

// Fingers and palm as one soft form around the rest line of the hand.
export function hands(c, s, o) {
  const tone = paint(o.skin, {r: .5, skin: o.glove ? 0 : 1}), k = (o.size ?? 1), small = c.detail < .75
  for (const side of [0, 1]) {
    const d = side ? -1 : 1, hand = side ? J.handR : J.handL, curl = side ? J.curlR : J.curlL, thumb = side ? J.thumbR : J.thumbL
    const W = s.at(side ? 'handR' : 'handL'), D = s.armDir[side], F = [0, 0, 1]
    const fr = s.armRest[side], Z = [fr[6], fr[7], fr[8]], X = [fr[0], fr[1], fr[2]]        // Z thumbward, X across the palm
    const inward = X[0] * d < 0 ? X : mul(X, -1)
    const at = (a, z, i = 0) => add(add(add(W, D, a * k), Z, z * k), inward, i * k)
    const palm = join(1.2 * k, pill(at(-.6, 0), at(.6, 0), 1.35 * k, 1.5 * k), pill(at(1.5, 1.05), at(2.5, 1), 1.12 * k), pill(at(1.4, -.8), at(2.3, -.95), 1.15 * k))
    const bits = [palm]
    const tips = small ? [[.95, 1.25, 4.3], [-.75, 1.25, 4.1]] : [[1.5, .84, 4.75], [.5, .9, 5.15], [-.5, .87, 4.95], [-1.42, .78, 4.35]]
    for (const [z, r, l] of tips) bits.push(pill(at(2.5, z * .92), at(l, z, .55), r * k, r * .84 * k))
    const th = pill(at(.5, 1.5), at(2.3, 3.0, .7), .98 * k, .8 * k)
    const fingers = p => { let v = bits[0](p); for (let i = 1; i < bits.length; i++) { const e = bits[i](p), q = .42 * k, h = Math.max(q - Math.abs(v - e), 0) / q; v = Math.min(v, e) - h * h * q * .25 } return v }
    const sdf = p => { const a = fingers(p), b = th(p), q = .9 * k, h = Math.max(q - Math.abs(a - b), 0) / q; return Math.min(a, b) - h * h * q * .25 }
    const all = [at(-2, 0), at(6, 2), at(6, -2.4), at(2.5, 4), at(2, 0, 2), at(2, 0, -2), at(4, 0, 2.4)]
    const lo = [0, 1, 2].map(i => Math.min(...all.map(p => p[i])) - .6), hi = [0, 1, 2].map(i => Math.max(...all.map(p => p[i])) + .6)
    c.nets(sdf, lo, hi, (small ? 1 : .42) * k, {paint: tone, skin: p => {
      const q = sub(p, W), a = (q[0] * D[0] + q[1] * D[1] + q[2] * D[2]) / k
      if (th(p) < fingers(p) + .12) { const t = ease(.5, 1.6, a); return [[hand, 1 - t], [thumb, t]] }
      const t = ease(1.9, 3.4, a); return [[hand, 1 - t], [curl, t]]
    }})
  }
}

// Curls and other soft masses.
export function mass(c, list, k, cell, tone, skin) {
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]
  for (const [x, y, z, ...r] of list) [x, y, z].forEach((v, i) => { lo[i] = Math.min(lo[i], v - (r[i] ?? r[0]) - .8); hi[i] = Math.max(hi[i], v + (r[i] ?? r[0]) + .8) })
  c.nets(join(k, ...list.map(b => b.length > 4 ? egg(...b) : ball(...b))), lo, hi, c.detail < .75 ? cell * 1.5 : cell, {paint: tone, skin})
}
export {carve}
