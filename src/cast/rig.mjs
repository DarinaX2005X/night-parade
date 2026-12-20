// The skeleton and its solver. All bones rest unrotated, so a bone's skin
// matrix is just its world rotation around its rest point. Arms and legs are
// solved from where the hands and feet should be.
import {I, vec, add, sub, mul, dot, cross, len, unit, frame, times, flip, turn, about, basis, set3, set9, keep} from './swift.mjs'

export const names = ['root', 'hips', 'chest', 'neck', 'head',
  'armL', 'foreL', 'handL', 'curlL', 'thumbL', 'armR', 'foreR', 'handR', 'curlR', 'thumbR',
  'legL', 'shinL', 'footL', 'legR', 'shinR', 'footR',
  'lidL', 'lidR', 'browL', 'browR', 'eyeL', 'eyeR', 'mouthL', 'mouthR', 'lipU', 'lipD',
  'lowL', 'lowR', 'plumeA', 'plumeB', 'hair', 'tailL', 'tailR', 'scarfA', 'scarfB', 'scarfC',
  'prop', 'propB', 'stickL', 'stickR', 'hat', 'skirt', 'extra']
export const BONES = names.length
export const J = Object.fromEntries(names.map((n, i) => [n, i]))

const parents = {root: 'root', hips: 'root', chest: 'hips', neck: 'chest', head: 'neck',
  armL: 'chest', foreL: 'armL', handL: 'foreL', curlL: 'handL', thumbL: 'handL',
  armR: 'chest', foreR: 'armR', handR: 'foreR', curlR: 'handR', thumbR: 'handR',
  legL: 'hips', shinL: 'legL', footL: 'shinL', legR: 'hips', shinR: 'legR', footR: 'shinR',
  lidL: 'head', lidR: 'head', browL: 'head', browR: 'head', eyeL: 'head', eyeR: 'head',
  mouthL: 'head', mouthR: 'head', lipU: 'head', lipD: 'head', lowL: 'head', lowR: 'head',
  plumeA: 'hat', plumeB: 'plumeA', hair: 'head', tailL: 'hips', tailR: 'hips',
  scarfA: 'chest', scarfB: 'scarfA', scarfC: 'scarfB', prop: 'chest', propB: 'prop',
  stickL: 'handL', stickR: 'handR', hat: 'head', skirt: 'hips', extra: 'handL'}
export const parentOf = names.map(n => J[parents[n]])

// Body plan in model units. Every figure is a variation of this one.
export const plan = (o = {}) => {
  const s = {
    hip: 31.5, hipX: 4, knee: 17, ankle: 3.6, waist: 37, shoulder: 47, shoulderX: 7.2, neck: 49.5, skull: 52,
    head: 60, headR: 9, upper: 9.6, fore: 9.2, palm: 2.6, spread: .62, ...o
  }
  s.armDir = [1, -1].map(k => keep(unit([k * Math.sin(s.spread), -Math.cos(s.spread), .06])))
  return finish(s)
}
// The parts of a plan that are worked out. Also used on plans that arrive from
// the modelling worker as plain data.
export function finish(s) {
  const rest = s.rest ? Float32Array.from(s.rest) : new Float32Array(BONES * 3)
  const fresh = !s.rest
  const put = (n, x, y, z) => { rest[J[n] * 3] = x; rest[J[n] * 3 + 1] = y; rest[J[n] * 3 + 2] = z }
  const along = (a, d, k) => [a[0] + d[0] * k, a[1] + d[1] * k, a[2] + d[2] * k]
  if (fresh) {
    put('hips', 0, s.hip, 0); put('chest', 0, s.waist, 0); put('neck', 0, s.neck, -.3); put('head', 0, s.skull, 0)
    ;[['L', 1, 0], ['R', -1, 1]].forEach(([k, d, i]) => {
      const A = [d * s.shoulderX, s.shoulder, 0], D = s.armDir[i]
      const E = along(A, D, s.upper), W = along(E, D, s.fore)
      put('arm' + k, ...A); put('fore' + k, ...E); put('hand' + k, ...W)
      put('curl' + k, ...along(W, D, s.palm + .3)); put('thumb' + k, ...along(along(W, D, 1), [0, 0, 1], 1.3))
      put('leg' + k, d * s.hipX, s.hip, 0); put('shin' + k, d * s.hipX, s.knee, .25); put('foot' + k, d * s.hipX, s.ankle, 0)
      put('stick' + k, ...along(W, D, s.palm))
    })
    for (const n of ['lidL', 'lidR', 'browL', 'browR', 'eyeL', 'eyeR', 'mouthL', 'mouthR', 'lipU', 'lipD', 'lowL', 'lowR']) put(n, 0, s.head, s.headR * .8)
    put('hat', 0, s.head + s.headR * .7, 0); put('plumeA', 0, s.head + s.headR * 1.2, 0); put('plumeB', 0, s.head + s.headR * 1.8, -6)
    put('hair', 0, s.head, -s.headR * .8); put('tailL', 3, s.hip + 2, -3); put('tailR', -3, s.hip + 2, -3); put('skirt', 0, s.hip + 1, 0)
    put('scarfA', -4, s.neck - 2, -4); put('scarfB', -5, s.neck - 5, -9); put('scarfC', -6, s.neck - 7, -15)
    put('prop', 0, s.waist, 0); put('propB', 0, s.waist, 0); put('extra', 0, 0, 0)
  }
  s.rest = rest
  Object.defineProperty(s, 'put', {value: put, configurable: true})
  Object.defineProperty(s, 'at', {value: n => [rest[J[n] * 3], rest[J[n] * 3 + 1], rest[J[n] * 3 + 2]], configurable: true})
  // The middle of the closed left hand: things held are modelled around it.
  const W = s.at('handL'), D = s.armDir[0]
  s.fistL = [W[0] + D[0] * 3 - 1, W[1] + D[1] * 3, W[2] + D[2] * 3]
  // Rest frames for the limbs: columns are side, axis, front.
  s.armRest = s.armDir.map(d => keep(frame(d, [0, 0, 1])))
  s.armBack = s.armRest.map(m => keep(flip(m)))
  s.legRest = keep(frame([0, -1, 0], [0, 0, 1])); s.legBack = keep(flip(s.legRest))
  return s
}
export {I, frame, rot, times, flip, turn} from './swift.mjs'

export class Skeleton {
  constructor(body, flock) {
    this.body = body
    this.flock = flock
    this.row = flock.take()
    this.R = Array.from({length: BONES}, () => [1.0, 0, 0, 0, 1.0, 0, 0, 0, 1.0])
    this.T = Array.from({length: BONES}, () => [.5, .5, .5])
    this.used = null                            // bones the mesh asks for
    this.relax()
  }
  free() { this.flock.give(this.row); this.row = null }
  reshape(body) { this.body = body; this.used = null }

  // Bone from its parent: local rotation and a shift in the parent's space.
  set(i, local = I, sx = 0, sy = 0, sz = 0) {
    const p = parentOf[i], r = this.body.rest, R = this.R[p], t = this.T[p], a = i * 3, b = p * 3
    const x = r[a] - r[b] + sx, y = r[a + 1] - r[b + 1] + sy, z = r[a + 2] - r[b + 2] + sz, T = this.T[i]
    T[0] = t[0] + R[0] * x + R[3] * y + R[6] * z; T[1] = t[1] + R[1] * x + R[4] * y + R[7] * z; T[2] = t[2] + R[2] * x + R[5] * y + R[8] * z
    set9(this.R[i], local === I ? R : times(R, local))
  }
  put(i, R, t) { set9(this.R[i], R); set3(this.T[i], t) }
  // Where a point modelled on bone i ends up.
  point(i, p) {
    const r = this.body.rest, a = i * 3
    return add(turn(this.R[i], vec(p[0] - r[a], p[1] - r[a + 1], p[2] - r[a + 2])), this.T[i])
  }

  arm(k, target, hand, pole) {
    const b = this.body, i = k ? J.armR : J.armL
    this.set(i)
    const A = this.T[i], a = b.upper, c = b.fore, most = (a + c) * .995
    let d = sub(target, A), l = len(d)
    if (l < .01) { d = vec(0, -1, 0); l = 1 }
    const dir = mul(d, 1 / l)
    l = l > most ? most : l < 3 ? 3 : l
    const x = Math.max(-1, Math.min(1, (a * a + l * l - c * c) / (2 * a * l)))
    let up = add(pole, dir, -dot(pole, dir))
    up = len(up) < 1e-4 ? vec(0, -1, 0) : unit(up)
    const E = add(add(A, dir, a * x), up, a * Math.sqrt(1 - x * x)), W = add(A, dir, l), inv = b.armBack[k], front = mul(up, -1)
    const f = unit(sub(W, E))
    set9(this.R[i], times(frame(sub(E, A), front), inv))
    // The forearm rolls part of the way toward the hand so cuffs follow.
    let F = times(frame(f, front), inv)
    const q = b.armRest[k], zx = hand[0] * q[6] + hand[3] * q[7] + hand[6] * q[8], zy = hand[1] * q[6] + hand[4] * q[7] + hand[7] * q[8], zz = hand[2] * q[6] + hand[5] * q[7] + hand[8] * q[8]
    const fz = turn(F, vec(q[6], q[7], q[8])), fx = turn(F, vec(q[0], q[1], q[2]))
    const ang = Math.atan2(zx * fx[0] + zy * fx[1] + zz * fx[2], zx * fz[0] + zy * fz[1] + zz * fz[2]) * .55
    F = times(about(f[0], f[1], f[2], ang), F)
    this.put(i + 1, F, E); this.put(i + 2, hand, W)
  }

  // ankle: where it goes. R: the foot's rotation. Knees point along `front`.
  leg(k, ankle, R, front) {
    const b = this.body, i = k ? J.legR : J.legL
    this.set(i)
    const A = this.T[i], a = b.hip - b.knee, c = b.knee - b.ankle, most = (a + c) * .998
    const d = sub(ankle, A), L = len(d) || 1, l = Math.min(L, most), dir = mul(d, 1 / L)
    const x = Math.max(-1, Math.min(1, (a * a + l * l - c * c) / (2 * a * l)))
    const up = unit(add(front, dir, -dot(front, dir)))
    const K = add(add(A, dir, a * x), up, a * Math.sqrt(1 - x * x)), W = add(A, dir, l), inv = b.legBack
    set9(this.R[i], times(frame(sub(K, A), up), inv))
    this.put(i + 1, times(frame(sub(W, K), up), inv), K)
    this.put(i + 2, R, W)
  }

  write() {
    const data = this.flock.data, base = this.row * BONES * 12, r = this.body.rest, used = this.used
    for (let i = 0; i < BONES; i++) {
      if (used && !used[i]) continue
      const R = this.R[i], t = this.T[i], o = base + i * 12, x = r[i * 3], y = r[i * 3 + 1], z = r[i * 3 + 2]
      data[o] = R[0]; data[o + 1] = R[3]; data[o + 2] = R[6]; data[o + 3] = t[0] - R[0] * x - R[3] * y - R[6] * z
      data[o + 4] = R[1]; data[o + 5] = R[4]; data[o + 6] = R[7]; data[o + 7] = t[1] - R[1] * x - R[4] * y - R[7] * z
      data[o + 8] = R[2]; data[o + 9] = R[5]; data[o + 10] = R[8]; data[o + 11] = t[2] - R[2] * x - R[5] * y - R[8] * z
    }
  }
  // Everything at rest, for modelling and turntables.
  relax() {
    const r = this.body.rest
    for (let i = 0; i < BONES; i++) { set9(this.R[i], I); this.T[i][0] = r[i * 3]; this.T[i][1] = r[i * 3 + 1]; this.T[i][2] = r[i * 3 + 2] }
  }
}
void basis; void cross
