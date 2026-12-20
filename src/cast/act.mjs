// An actor owns a body and decides where every bone goes this frame. Feet are
// planted on the street and only leave it for a step that lands on the beat,
// so nobody slides. Hands are solved onto the thing they hold. Nothing here
// creates objects while it runs.
import {J, Skeleton, parentOf} from './rig.mjs'
import {I, vec, add, sub, mul, unit, dot, cross, len, rot, times, turn, turn3, frame, basis, arc, about, blendTurn, blend3, keep, set3} from './swift.mjs'
import {list, count, id as ID, moveFor, neutral, P, hitch, hash, frac} from './moves.mjs'
import {clamp, mix, ease, tau} from './clay.mjs'

export const SPB = 60 / 112
const PI = Math.PI, sin = Math.sin, cos = Math.cos, N = P.N
const near = a => Math.atan2(sin(a), cos(a))
const Q = new Float32Array(N), V = new Float32Array(N)
const STAND = ID.stand, STRIDE = ID.stride, STARTLE = ID.startle
const own = new Uint8Array(count), lively = new Uint8Array(count)
for (const n of ['sneak', 'march', 'waltz', 'startle', 'bop']) own[ID[n]] = 1      // moves that bring their own walk
for (const n of ['dance', 'waltz', 'cheer', 'bop']) lively[ID[n]] = 1
const C = {b: 0, t: 0, s: 0, v: null, tier: 0, walk: 0, phase: 0, run: 0, loose: 1, age: 0}
const ground = [new Float64Array(5), new Float64Array(5)], ankP = [[0.5, 0, 0], [0.5, 0, 0]], ankR = [null, null]

export class Actor {
  constructor(built, flock, o = {}) {
    this.sk = new Skeleton(built.body, flock)
    this.seed = o.seed ?? Math.random()
    this.v = Array.from({length: 6}, (_, i) => hash(this.seed * 91 + i * 3.7))
    this.size = o.size ?? 1
    this.loose = o.loose ?? 1
    this.sway = o.sway ?? 1
    this.lag = o.lag ?? 0                       // how far from the beat they step
    this.w = new Float32Array(count); this.w[STAND] = 1
    this.ages = new Float32Array(count)
    this.feet = [0, 1].map(() => ({x: 0, z: 0, y: 0, yaw: 0, pitch: 0, f: new Float64Array(5), swing: false, home: 1, going: false, wait: 0}))
    this.phase = Math.floor(this.seed * 8); this.cad = 2; this.walk = 0; this.drop = 0
    this.yaw = 0; this.born = true; this.vx = this.vz = 0; this.speed = 0; this.lean = 0; this.leanV = 0; this.roll = 0
    this.blink = 1 + this.v[1] * 4; this.shut = 0; this.squash = 0
    this.m = new Float32Array(16)
    this.look = [0.5, 0.5]; this.look[0] = this.look[1] = 0
    this.pos = [0.5, 0, 0]; this.over = new Float32Array(14); this.overW = 0
    this.wear(built, o.hold ?? built.body.hold)
  }
  get row() { return this.sk.row }
  free() { this.sk.free() }
  // Change clothes without losing the pose. Springs start from where they hang.
  wear(built, hold) {
    this.built = built; this.body = built.body; this.sk.reshape(built.body); this.sk.used = built.used ?? null
    this.springs = (built.body.springs || []).map(s => ({...s, p: [0.5, 0, 0], v: [0.5, 0, 0], on: false}))
    this.kit = this.prop = this.grips = this.after = null
    const setup = hold && instruments[hold]
    if (setup) setup(this)
  }

  // a: {x,y,z,dx,dz,act,also,tier,look,play}  f: {dt,beat,t,reduced,snap}
  update(a, f) {
    const b = this.body, sk = this.sk, S = this.size, dt = Math.min(f.dt, .1), still = !!f.reduced, plain = this.plain
    const beat = f.beat + this.lag, X = a.x, Y = a.y || 0, Z = a.z
    const mx = X - this.pos[0], mz = Z - this.pos[2]
    const fresh = this.born || !!f.snap || mx * mx + mz * mz > 8100
    this.born = false
    const want = Math.atan2(a.dx || 0, a.dz ?? 1)
    if (fresh) { this.yaw = want; this.vx = this.vz = 0 }
    else if (dt > 1e-4) {
      const k = 1 - Math.exp(-dt * 16)
      this.vx += (mx / f.dt - this.vx) * k; this.vz += (mz / f.dt - this.vz) * k
    }
    this.pos[0] = X; this.pos[1] = Y; this.pos[2] = Z
    const speed = Math.sqrt(this.vx * this.vx + this.vz * this.vz), old = this.yaw, gap = near(want - this.yaw)
    this.yaw += gap * (1 - Math.exp(-dt * (speed > 20 ? 11 : 7)))
    const turnRate = dt > 1e-4 ? (this.yaw - old) / dt : 0
    this.roll += (clamp(-turnRate * .035 * ease(10, 120, speed), -.16, .16) - this.roll) * (1 - Math.exp(-dt * 7))
    // Weight arrives late: a lean into the start, a rock over the toes at the stop.
    const acc = (speed - this.speed) / Math.max(dt, .004); this.speed = speed
    if (dt > 0) {
      const h = Math.min(dt, .034)
      this.leanV += (clamp(acc * .0012, -.34, .3) * 130 + clamp(speed / S * .0006, 0, .15) * 130 - this.lean * 130 - this.leanV * 13) * h
      this.lean = clamp(this.lean + this.leanV * h, -.3, .4)
    }

    const u = speed / S, leg = b.hip - b.ankle, going = u > 9
    if (fresh) this.walk = going ? 1 : 0
    const walk = this.walk += ((going ? 1 : 0) - this.walk) * (1 - Math.exp(-dt * 9))
    // Steps per beat that suit this leg at this speed.
    this.cad = u * SPB > leg * (this.cad === 1 ? 1.02 : .86) ? 2 : 1
    const cad = this.cad, L = u * SPB / cad, rate = cad / SPB
    const err = frac(beat * cad - frac(this.phase) + .5) - .5
    if (dt > 0) this.phase += dt * rate + (fresh ? err : err * (1 - Math.exp(-dt * 7)))
    const phase = this.phase, run = clamp((L / leg - .85) / .9)

    // --- the mix of performances
    let key = a.act ? moveFor(a.act) : STAND
    if (still && lively[key]) key = ID.listen
    const moving = walk > .01 && !own[key], c = C
    c.b = beat; c.t = f.t + this.seed * 50; c.s = this.seed; c.v = this.v; c.tier = a.tier || 0; c.walk = walk; c.phase = phase; c.run = run; c.loose = this.loose
    const slow = 1 - Math.exp(-dt * 7.5)
    V.fill(0)
    let sum = 0
    for (let k = 0; k < count; k++) {
      const w = this.w[k], to = k === key ? (moving && k !== STRIDE ? 1 - walk * .92 : 1) : k === STRIDE && moving ? walk : 0
      if (!w && !to) continue
      const n = fresh ? to : w + (to - w) * (k === STARTLE && to ? 1 - Math.exp(-dt * 26) : slow)
      if (n < .004 && !to) { this.w[k] = 0; this.ages[k] = 0; continue }
      c.age = this.ages[k] += dt
      this.w[k] = n
      if (n < .002) continue
      Q.set(neutral); list[k](Q, c)
      sum += n
      for (let i = 0; i < N; i++) V[i] += Q[i] * n
    }
    if (sum < 1e-4) V.set(neutral); else { sum = 1 / sum; for (let i = 0; i < N; i++) V[i] *= sum }
    const also = a.also === 'carry' || a.also === 'aloft'
    this.overW += ((also ? 1 : 0) - this.overW) * (fresh ? 1 : 1 - Math.exp(-dt * 6))
    if (also) {
      Q.set(neutral); list[ID[a.also]](Q, c)
      const k = fresh ? 1 : 1 - Math.exp(-dt * 10)
      for (let i = 0; i < 14; i++) this.over[i] += (Q[P.L + i] - this.over[i]) * k
    }
    if (this.overW > .01) for (let i = 0; i < 14; i++) V[P.L + i] = mix(V[P.L + i], this.over[i], this.overW)
    const v = V
    if (this.kit) this.kit(v, c, a, dt)

    // --- hips. Phase is whole on a landing; even landings are the left foot.
    const down = cos((phase - .1) * tau), side = sin(phase * PI), fore = cos(phase * PI)
    const bounce = still ? 0 : walk * v[P.bob] * mix(.75, 1.7, run), hop = still ? 0 : v[P.hop]
    const hipY = -bounce * down * (run > .4 ? 1.35 : 1) - walk * mix(.7, 1.9, run) + v[P.hy] + hop
    const yaw = this.yaw + (still ? 0 : v[P.spin]), cs = cos(yaw), sn = sin(yaw)

    // --- feet
    const duty = L > 1 ? Math.min(1.16, leg * 1.06 / L) : 1.16, seat = v[P.legs] > 1.4, free = v[P.legs] > .5
    for (let k = 0; k < 2; k++) {
      const F = this.feet[k], d = k ? -1 : 1, o = k ? P.fRx : P.fLx, G = F.f
      const hx = d * (b.hipX * 1.02 + v[o]), hz = v[o + 1], hy = v[o + 2], tap = v[k ? P.fRr : P.fLr]
      const homeX = X + (hx * cs + hz * sn) * S, homeZ = Z + (-hx * sn + hz * cs) * S, yawHome = yaw + d * (seat ? .12 : .2)
      if (fresh || seat) { F.x = homeX; F.z = homeZ; F.yaw = yawHome; F.home = 1; F.swing = F.going = false; F.y = hy; F.pitch = -tap }
      else if (going) {
        // Foot k lands when the phase reaches its parity, then rests for `duty`.
        const p = ((phase - k) % 2 + 2) % 2
        F.home = 0; F.going = false
        if (p < duty) {
          F.swing = false; F.y = 0
          const far = -((F.x - X) * sn + (F.z - Z) * cs) / S / (leg * .55)
          F.pitch = clamp((far - .35) * .9, 0, .95) + (p < .16 ? -.22 * (1 - p / .16) * (1 - run * .6) : 0)
        } else {
          if (!F.swing) { F.swing = true; G[0] = F.x; G[1] = F.z; G[2] = F.yaw; G[3] = F.pitch }
          const s = clamp((p - duty) / (2 - duty)), left = (2 - p) / rate, e = ease(0, 1, s) * .55 + s * .45
          const q = speed || 1, ahead = L * duty * .5 * S
          const tx = X + this.vx * left + this.vx / q * ahead + cs * hx * .55 * S, tz = Z + this.vz * left + this.vz / q * ahead - sn * hx * .55 * S
          F.x = mix(G[0], tx, e); F.z = mix(G[1], tz, e)
          F.yaw = G[2] + near(yaw + d * .1 - G[2]) * e
          F.y = (still ? .5 : 1) * (mix(3, 8.5, run) * v[P.bob] + hy) * sin(PI * s) ** .85 * (1.12 - .3 * s)
          F.pitch = mix(G[3], -.3, ease(.15, .9, s)) + .75 * run * sin(PI * s) * (1 - s)
        }
      } else if (F.home < 1) {                 // coming to rest, trailing foot second
        if (!F.going) { F.going = true; G[0] = F.x; G[1] = F.z; G[2] = F.yaw; G[3] = F.y; G[4] = F.pitch; F.wait = this.feet[1 - k].going ? .13 : 0; F.home = 0; F.swing = false }
        if (F.wait > 0) F.wait -= dt; else F.home = Math.min(1, F.home + dt / .24)
        const e = ease(0, 1, F.home)
        F.x = mix(G[0], homeX, e); F.z = mix(G[1], homeZ, e); F.yaw = G[2] + near(yawHome - G[2]) * e
        F.y = mix(G[3], hy, e) + sin(PI * F.home) * 1.8; F.pitch = mix(G[4], -tap, e)
        if (F.home >= 1) F.going = false
      } else if (free) { F.x = homeX; F.z = homeZ; F.yaw = yawHome; F.y = hy + hop; F.pitch = -tap + (hop > .4 ? Math.min(.5, hop * .12) : 0) }
      else {                                   // stay put until the body has drifted far enough to step
        const ox = F.x - homeX, oz = F.z - homeZ
        if ((ox * ox + oz * oz > 11.5 * S * S || Math.abs(near(yawHome - F.yaw)) > .5) && this.feet[1 - k].home >= 1) { F.home = 0; F.going = false }
        F.y = hy; F.pitch = -tap
      }
      const g = ground[k], px = (F.x - X) / S, pz = (F.z - Z) / S
      g[0] = px * cs - pz * sn; g[1] = F.y; g[2] = px * sn + pz * cs; g[3] = F.yaw - yaw; g[4] = F.pitch
    }

    // --- trunk
    const bend = this.lean
    const hipR = rot(v[P.hp] + bend * .45, v[P.hyaw] + (still ? 0 : -fore * walk * .14), v[P.hr] + this.roll + side * walk * .05 * this.sway)
    const hip = vec(v[P.hx] + side * walk * (1 - run * .7) * 1.2 * this.sway, b.hip + hipY, v[P.hz])
    for (let k = 0; k < 2; k++) {
      const g = ground[k], R = ankR[k] = rot(g[4], g[3], 0), ball = g[4] > 0 ? 3.6 : -1.2
      // Pitch about the ball of the foot so the toe stays where it is planted.
      const t = turn3(R, 0, b.ankle, -ball), p = ankP[k]
      p[0] = g[0] + sin(g[3]) * ball + t[0]; p[1] = g[1] + t[1]; p[2] = g[2] + cos(g[3]) * ball + t[2]
    }
    if (!seat) {                               // never stretch past a planted foot
      let drop = 0
      for (let k = 0; k < 2; k++) {
        if (ground[k][1] > 2) continue
        const h = add(hip, turn3(hipR, (k ? -1 : 1) * b.hipX, 0, 0)), q = ankP[k], fx = h[0] - q[0], fz = h[2] - q[2]
        drop = Math.max(drop, h[1] - q[1] - Math.sqrt(Math.max(9, (leg * .992) ** 2 - fx * fx - fz * fz)))
      }
      this.drop = mix(this.drop, drop, drop > this.drop ? .8 : .25)
      hip[1] -= Math.min(this.drop, 6)
    }
    const land = still ? 0 : walk * Math.max(0, down) * .04 * (1 + run)
    sk.put(J.hips, hipR, hip)
    sk.set(J.chest, rot(v[P.cp] + bend * .55 + land, v[P.cy] + fore * walk * .22, v[P.cr] - this.roll * .5 - side * walk * .075 * this.sway))
    // The head steadies itself against the body and leads a turn.
    const lead = clamp(gap * .55, -.6, .6), gaze = plain ? this.look : this.gaze(a, dt, yaw)
    const nod = still ? 0 : .055 * hitch(beat, 4) * (.5 + (a.tier || 0) * .3)
    const np = v[P.np] - bend * .6, ny = v[P.ny] + lead + gaze[0] * .6
    sk.set(J.neck, rot(np * .4 + nod * .4, ny * .4, v[P.nr] * .4))
    sk.set(J.head, rot((np - land) * .6 + nod * .6 - gaze[1] * .6, ny * .6 - fore * walk * .1, v[P.nr] * .6 - this.roll * .5))

    // --- limbs, and whatever the hands are holding
    for (let k = 0; k < 2; k++) sk.leg(k, ankP[k], ankR[k], vec(hipR[6] * .6 + sin(ground[k][3]) * .6 + (k ? -1 : 1) * (seat ? .22 : .06), .05, hipR[8] * .6 + cos(ground[k][3]) * .6))
    if (this.prop) this.prop(v, c, dt, a)
    const ratio = (b.upper + b.fore) / 18.8, Rc = sk.R[J.chest], Tc = sk.T[J.chest]
    for (let k = 0; k < 2; k++) {
      const o = k ? P.R : P.L, d = k ? -1 : 1
      let p = add(turn3(Rc, d * (v[o] > 5 ? v[o] - 7.2 + b.shoulderX : v[o]), b.shoulder - b.waist + (v[o + 1] - 47) * ratio, v[o + 2] * ratio), Tc)
      let pole = turn3(Rc, d * v[o + 11], v[o + 12], v[o + 13])
      const y = unit(turn3(Rc, d * v[o + 3], v[o + 4], v[o + 5]))
      let n = turn3(Rc, d * v[o + 6], v[o + 7], v[o + 8])
      n = add(n, y, -dot(y, n)); n = len(n) < 1e-3 ? unit(cross(y, vec(.1, .2, 1))) : unit(n)
      const z = k ? cross(y, n) : cross(n, y)
      let M = times(basis(cross(y, z), y, z), b.armBack[k]), curl = v[o + 9], thumb = v[o + 10]
      const g = this.grips ? this.grips(k, c, v, a) : null
      if (g) {
        const w = clamp(v[k ? P.gripR : P.gripL]) * g.w
        if (w > .001) {
          M = blendTurn(M, g.R, w); p = blend3(p, g.p, w); pole = blend3(pole, g.pole, w)
          curl = mix(curl, g.curl, w); thumb = mix(thumb, g.thumb, w)
        }
        if (g.holds) curl = Math.max(curl, .88)
      }
      sk.arm(k, p, M, pole)
      if (!plain) {
        const q = b.armRest[k]                  // fingers close toward the palm, about the thumb axis
        sk.set(k ? J.curlR : J.curlL, about(q[6], q[7], q[8], (curl - .25) * 1.55 * -d))
        sk.set(k ? J.thumbR : J.thumbL, about(q[3], q[4], q[5], (thumb - .2) * .8 * d))
        sk.set(k ? J.stickR : J.stickL)
      }
    }
    if (b.holds || this.light) this.carry(c, b)
    if (b.eye) plain ? this.simple(v, dt, c) : this.face(v, dt, c)
    sk.set(J.hat)
    if (plain) this.hang(c, speed, S); else this.trail(dt, X, Y, Z, cs, sn, S, still)
    const m = this.m, sq = still ? 0 : this.squash + v[P.squash], sy = S * (1 - sq), sx = S * (1 + sq * .5)
    m[0] = cs * sx; m[2] = -sn * sx; m[5] = sy; m[8] = sn * sx; m[10] = cs * sx; m[12] = X; m[13] = Y; m[14] = Z; m[15] = 1
    sk.write()
    return this
  }
  // What the left hand carries. A lantern hangs and sways; a pole keeps the
  // angle of the fist.
  carry(c, b) {
    const sk = this.sk, at = sk.point(J.handL, b.fistL), s = sin(c.phase * PI) * c.walk
    if (b.holds === 'hang' || !b.holds) sk.put(J.extra, rot(.10 * s - this.lean * .6, 0, .10 * sin(c.b * PI) + .06 * s), at)
    else if (b.holds === 'rigid') { sk.set(J.extra); for (let i = 0; i < 3; i++) sk.T[J.extra][i] = at[i] }
    else { const R = sk.R[J.chest]; sk.put(J.extra, times(R, rot(-.35, 0, 0)), at) }
  }
  // Between pose updates of someone far away: carry the body along.
  glide(a) { const m = this.m; m[12] = a.x; m[13] = a.y || 0; m[14] = a.z }

  gaze(a, dt, yaw) {
    let gx = 0, gy = 0
    const l = a.look
    if (l) {
      const x = l.x - a.x, z = l.z - a.z, d = Math.sqrt(x * x + z * z)
      if (d > 4) {
        const e = near(Math.atan2(x, z) - yaw)
        gx = clamp(e, -1.1, 1.1) * (Math.abs(e) > 2 ? .3 : 1)
        gy = clamp(((l.h ?? 55) - 58 * this.size) / Math.max(30, d), -.4, .5)
      }
    }
    const k = 1 - Math.exp(-dt * 6)
    this.look[0] += (gx - this.look[0]) * k; this.look[1] += (gy - this.look[1]) * k
    return this.look
  }
  lidded(dt, t) {                               // blinks come in ones and twos
    this.blink -= dt
    if (this.blink < 0) { this.shut = .17; this.blink = hash(t) < .22 ? .28 : 1.6 + hash(t * 3.1) * 3.6 }
    this.shut = Math.max(0, this.shut - dt)
    return sin(PI * clamp(this.shut / .17)) ** .6
  }
  face(v, dt, c) {
    const sk = this.sk, b = this.body, e = b.eye, m = b.mouth, k = b.headR / 9, rad = PI / 180, q = this.lidded(dt, c.t)
    const gx = clamp(v[P.lx] + this.look[0] * .55, -.42, .42), gy = clamp(v[P.ly] + this.look[1] * .5, -.3, .3)
    for (let i = 0; i < 2; i++) {
      const d = i ? -1 : 1, open = Math.min(v[P.lid], 1.4) * (1 - q) * (i ? 1 : 1 - v[P.wink]), tired = 1 - Math.min(1, open)
      sk.set(i ? J.lidR : J.lidL, rot((1 - open) * (e.open + 9) * rad - gy * .5, 0, 0))
      sk.set(i ? J.lowR : J.lowL, rot(-clamp(v[P.low] + tired * .5) * 20 * rad, 0, 0))
      sk.set(i ? J.eyeR : J.eyeL, rot(-gy, gx - d * .05, 0))
      const by = v[P.brow] * 1.25 - v[P.frown] * .75 - tired * .35
      sk.set(i ? J.browR : J.browL, rot(0, 0, d * (v[P.frown] * .36 - v[P.brow] * .07)), -d * v[P.frown] * .35 * k, by * k, (v[P.frown] * .25 + Math.max(0, -by) * .5) * k)
    }
    this.lips(v, m, k)
  }
  lips(v, m, k) {
    const sk = this.sk, s = v[P.smile], o = clamp(v[P.open], 0, 1.15), w = v[P.wide], mid = -s * .36 * k
    for (let i = 0; i < 2; i++) sk.set(i ? J.mouthR : J.mouthL, I, (i ? -1 : 1) * (s * .5 + w * .5 - o * .18) * k, (s * 1.15 - .12) * k, (-Math.max(0, s) * .36 - .05) * k)
    sk.set(J.lipU, I, 0, mix(-m.up, .35 * k, o) + mid, .1 * k * o)
    sk.set(J.lipD, I, 0, mix(m.down, -.5 * k, o) + mid, (1 - o) * .35 * k)
  }
  // Townspeople: both eyes work together, hair and fingers stay put.
  simple(v, dt, c) {
    const sk = this.sk, b = this.body, e = b.eye, k = b.headR / 9, open = Math.min(v[P.lid], 1.35) * (1 - this.lidded(dt, c.t))
    const R = rot((1 - open) * (e.open + 9) * PI / 180, 0, 0)
    sk.set(J.lidL, R); sk.set(J.lidR, R); sk.set(J.eyeL); sk.set(J.eyeR); sk.set(J.lowL); sk.set(J.lowR)
    const y = v[P.brow] * 1.4 - v[P.frown] * .8
    sk.set(J.browL, rot(0, 0, v[P.frown] * .4), 0, y * k, 0); sk.set(J.browR, rot(0, 0, -v[P.frown] * .4), 0, y * k, 0)
    this.lips(v, b.mouth, k)
  }
  // Hems and hat tails swing with the step, without a spring of their own.
  hang(c, speed, S) {
    const sk = this.sk, back = Math.min(.5, speed / S * .0022), s = sin(c.phase * PI - .7) * c.walk
    sk.set(J.skirt, rot(back * .5, 0, s * .06))
    sk.set(J.plumeA, rot(-back * .7 + .06 * cos(c.phase * tau - .9) * c.walk, 0, s * .12)); sk.set(J.plumeB, rot(-back * .5, 0, s * .16))
    sk.set(J.scarfA, rot(-back, 0, s * .1))
  }

  // Plumes, hair, tails and scarves arrive a moment later.
  trail(dt, X, Y, Z, cs, sn, S, still) {
    const sk = this.sk
    sk.set(J.hair); sk.set(J.tailL); sk.set(J.tailR); sk.set(J.plumeA); sk.set(J.plumeB); sk.set(J.scarfA); sk.set(J.scarfB); sk.set(J.scarfC)
    const back = Math.min(.5, this.speed / S * .0016)
    sk.set(J.skirt, rot(back * .5, 0, sin(this.phase * PI - .7) * this.walk * .07))
    const steps = dt > .05 ? 6 : dt > .02 ? 3 : 2, h = dt / steps
    for (let n = 0; n < this.springs.length; n++) {
      const g = this.springs[n], bone = g.bone, parent = sk.R[parentOf[bone]], p = g.p, w = g.v
      sk.set(bone)
      const T = sk.T[bone], rest = turn(parent, g.tip), tx = T[0] + rest[0], ty = T[1] + rest[1], tz = T[2] + rest[2]
      const wx = X + (tx * cs + tz * sn) * S, wy = Y + ty * S, wz = Z + (-tx * sn + tz * cs) * S
      const ex = p[0] - wx, ey = p[1] - wy, ez = p[2] - wz
      if (!g.on || still || ex * ex + ey * ey + ez * ez > 1600 * S * S) { g.on = true; p[0] = wx; p[1] = wy; p[2] = wz; w[0] = w[1] = w[2] = 0 }
      for (let i = 0; i < steps; i++) {
        w[0] += ((wx - p[0]) * g.k - w[0] * g.damp) * h; w[1] += ((wy - p[1]) * g.k - w[1] * g.damp - g.g) * h; w[2] += ((wz - p[2]) * g.k - w[2] * g.damp) * h
        p[0] += w[0] * h; p[1] += w[1] * h; p[2] += w[2] * h
      }
      const qx = (p[0] - X) / S, qz = (p[2] - Z) / S, a = unit(rest)
      let q = unit(vec(qx * cs - qz * sn - T[0], (p[1] - Y) / S - T[1], qx * sn + qz * cs - T[2]))
      const ang = Math.acos(clamp(dot(a, q), -1, 1))
      if (ang > g.lim) q = unit(add(mul(a, sin(ang - g.lim) / sin(ang)), q, sin(g.lim) / sin(ang)))
      const R = times(arc(a, q), parent), o = sk.R[bone]
      for (let i = 0; i < 9; i++) o[i] = R[i]
    }
  }
}

// --- instruments ------------------------------------------------------------
// A grip: the hand's rotation and wrist, worked out from one point in the fist.
const newGrip = () => ({R: null, p: null, pole: null, curl: .9, thumb: .8, w: 1, holds: false})
const gripAt = (G, A, k, R, rest, at, px, py, pz) => {
  const r = A.body.rest, i = (k ? J.handR : J.handL) * 3
  G.R = R; G.p = sub(at, turn3(R, rest[0] - r[i], rest[1] - r[i + 1], rest[2] - r[i + 2])); G.pole = turn3(A.sk.R[J.chest], px, py, pz)
  return G
}
// Rotation that lays the fingers along f with the palm facing n.
const palmTo = (b, k, f, n) => {
  const y = unit(f), q = unit(add(n, y, -dot(y, n))), z = k ? cross(y, q) : cross(q, y)
  return times(basis(cross(y, z), y, z), b.armBack[k])
}
const fist = (b, k) => {                         // centre of a closed hand, at rest
  const d = k ? -1 : 1, W = b.at(k ? 'handR' : 'handL'), D = b.armDir[k], X = b.armRest[k], s = X[0] * d < 0 ? 1 : -1
  return [0, 1, 2].map(i => W[i] + D[i] * 2.9 + X[i] * s * 1.15)
}
const shock = (x, k) => x < 0 ? 0 : x < .04 ? x / .04 : Math.exp(-(x - .04) * k)

export const instruments = {
  drum(A) {
    const b = A.body, H = b.drumHead, sk = A.sk, G = [newGrip(), newGrip()]
    if (!A.strike) { A.strike = [9.5, 9.5]; A.nextHand = 1; A.power = 0 }
    A.punch = 0
    // Called on the frame the player strikes. Hands alternate; a big one uses both.
    A.hit = (power = 1) => {
      A.strike[A.nextHand] = 0; A.power = power; A.nextHand = 1 - A.nextHand
      if (power > 1.25) A.strike[A.nextHand] = -.03
    }
    A.kit = (v, c, a, dt) => {
      const s = A.strike; s[0] += dt; s[1] += dt
      const p = Math.max(shock(s[0], 8), shock(s[1], 8)) * A.power
      A.punch = Math.max(shock(s[0], 12), shock(s[1], 12)) * A.power
      v[P.cp] += .09 * p; v[P.np] += .11 * p; v[P.hy] -= 1.2 * p; v[P.cr] += (A.nextHand ? 1 : -1) * .05 * p
      v[P.brow] += .5 * p; v[P.smile] = Math.max(v[P.smile] + .25, .95 * clamp(p)); v[P.open] = Math.max(v[P.open], .6 * clamp(p * 1.4 - .3))
      // At Roar the recoil lifts her off the ground.
      const t = Math.min(s[0] < 0 ? 9 : s[0], s[1] < 0 ? 9 : s[1])
      if (A.power > 1.2 && t < .5) v[P.hop] += 3.4 * (A.power - 1) * sin(PI * clamp((t - .05) / .34))
    }
    A.prop = (v, c) => {
      const bob = c.walk * cos((c.phase - .3) * tau)
      sk.set(J.prop, rot(v[P.pp] + .05 * A.punch - .03 * bob, v[P.py], v[P.pr] + .05 * sin(c.phase * PI) * c.walk), v[P.px], v[P.pu] - .6 * A.punch - .5 * bob, v[P.pz])
      sk.set(J.propB)
    }
    const back = [0, 1].map(k => {
      const st = b.stick[k], X = b.armRest[k].slice(0, 3), d = k ? -1 : 1, m = keep(frame(st.dir, X[0] * d < 0 ? X : X.map(q => -q)))
      return [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]]
    })
    A.grips = (k, c) => {
      const d = k ? -1 : 1, Rp = sk.R[J.prop], n = turn(Rp, H.n), x = turn(Rp, H.x), z = turn(Rp, H.z), O = sk.point(J.prop, H.p), t = A.strike[k]
      // The stick rises into each beat, so a press always finds it raised.
      const own2 = frac(c.b / 2 + (k ? 0 : .5)), rise = ease(.35, .92, own2) * (1 - ease(.965, 1, own2))
      const ready = 1.4 + (2.4 + c.tier * .8) * rise + .3 * c.tier, top = ready + 2.4 + A.power * 2.6
      let h = ready
      if (t < .04) h = top * .85 * (1 - clamp(t / .04) ** 1.6)
      else if (t < .8) { const r = t - .04; h = mix(ready, (top + 1.6) * sin(Math.min(1, r / .2) * PI / 2), Math.exp(-Math.max(0, r - .16) * 8)) }
      const tip = add(add(add(O, x, d * 2.6), z, k ? 1.2 : .2), n, h + .95), open = clamp(h / 13)
      const u2 = unit(add(add(mul(n, -.2 - .62 * open), x, -d * (.62 + .1 * open)), z, .84 - .3 * open))
      const g = gripAt(G[k], A, k, times(frame(u2, mul(n, -1)), back[k]), b.stick[k].tip, tip, d * .95, -.6, -.5)
      g.curl = .92; g.thumb = .9; g.holds = true
      return g
    }
  },

  bass(A) {
    const b = A.body, sk = A.sk, G = [newGrip(), newGrip()], rest = [fist(b, 0), fist(b, 1)]
    A.kit = (v, c, a) => {
      const pl = hitch(c.b, 5), dig = c.tier > 1 ? 1.5 : 1
      v[P.cr] += .05 * sin(c.b * PI) * dig; v[P.np] += .1 * pl * dig; v[P.hx] -= 1.4; v[P.cy] += .16; v[P.ny] -= .06
    }
    A.prop = (v, c) => {
      // It stands on its spike; on the move he tips it back and walks it along.
      const w = c.walk, sw = sin(c.b * PI) * .035 * (1 + c.tier * .5)
      const R = rot(-.16 + .1 * w + .02 * sin(c.phase * tau) * w, -.34, -.1 + sw)
      const C0 = sk.T[J.hips]
      sk.put(J.prop, R, vec(6.4 + C0[0] * .6, .2 + w * (2.6 + .5 * cos(c.phase * tau)), 12.6 + w * 1.6 + C0[2]))
      sk.set(J.propB)
    }
    A.grips = (k, c) => {
      const R = sk.R[J.prop], s = frac(c.b), g = G[k]
      if (!k) {                                // left hand walks the neck
        const b8 = Math.floor(c.b), from = 57 - (b8 * 5 % 4) * 2.6, to = 57 - ((b8 + 1) * 5 % 4) * 2.6, y = mix(from, to, ease(.72, 1, s))
        const at = sk.point(J.prop, vec(0, y, 1.6)), f = turn3(R, -.85, .45, .25), n = turn3(R, -.25, .1, 1)
        gripAt(g, A, 0, palmTo(b, 0, f, mul(n, -1)), rest[0], at, 1, -.7, -.1)
        g.curl = .75 + .1 * hitch(c.b, 6); g.thumb = .3
      } else {                                 // right hand pulls across the strings
        const pull = Math.exp(-s * 7), y = 27.5
        const at = sk.point(J.prop, vec(-1.6 + 2.6 * pull - 1.4 * ease(.6, 1, s), y, 7.2 + 1.8 * pull)), f = turn3(R, .55, -.75, -.15), n = turn3(R, .25, .1, -1)
        gripAt(g, A, 1, palmTo(b, 1, f, n), rest[1], at, -1, -.3, -.25)
        g.curl = .35 + .4 * pull; g.thumb = .3
      }
      return g
    }
  },

  brass(A) {
    const b = A.body, sk = A.sk, G = [newGrip(), newGrip()], rest = [fist(b, 0), fist(b, 1)]
    A.up = 0
    A.kit = (v, c, a, dt) => {
      // The horn comes up to play and hangs from one hand the rest of the time.
      const want = a.play ?? (c.walk > .5 && !(a.tier > 1) ? 0 : 1)
      A.up += (want - A.up) * (1 - Math.exp(-dt * 6))
      const on = A.up, blow = Math.max(0, sin(c.b * PI / 2)) * on
      v[P.cp] = mix(v[P.cp], -.06 - .08 * blow, on); v[P.np] = mix(v[P.np], -.02 - .2 * blow, on); v[P.cy] = mix(v[P.cy], -.36, on); v[P.ny] = mix(v[P.ny], -.42, on); v[P.nr] = mix(v[P.nr], .06, on)
      v[P.lid] = mix(v[P.lid], .06 + .5 * (1 - blow), on * .9); v[P.brow] = mix(v[P.brow], .7, on)
      v[P.smile] = mix(v[P.smile], .05, on); v[P.open] = mix(v[P.open], .02, on); v[P.wide] = mix(v[P.wide], -1.3, on)
      v[P.gripL] *= on; v[P.hx] += 1.6 * sin(c.b * PI / 2) * on
    }
    A.prop = (v, c) => {
      const on = ease(0, 1, A.up), m = b.mouth
      const at = sk.point(J.head, vec(0, m.y, m.z + .35)), H = sk.R[J.head]
      const R1 = times(H, rot(-.12 - .12 * sin(c.b * PI / 2), 0, 0))
      const hang = add(sk.T[J.chest], turn3(sk.R[J.chest], -12.5, -1.5, 6)), R0 = times(sk.R[J.chest], rot(.95 + .12 * sin(c.phase * PI) * c.walk, -.25, 0))
      sk.put(J.prop, blendTurn(R0, R1, on), blend3(hang, at, on)); sk.set(J.propB)
    }
    A.grips = (k, c) => {
      const R = sk.R[J.prop], g = G[k], on = A.up, press = hitch(c.b * 2 + k * .5, 6)
      if (k) {
        const at = sk.point(J.prop, vec(-1, .2 - .35 * press * on, 11.8))
        gripAt(g, A, 1, palmTo(b, 1, turn3(R, .92, -.2, .25), turn3(R, -.05, -1, .1)), rest[1], at, -.5, -1.3, 0)
        g.curl = .62 + .14 * press * on; g.thumb = .5
      } else {
        const at = sk.point(J.prop, vec(.7, -2.6, 10.6))
        gripAt(g, A, 0, palmTo(b, 0, turn3(R, -.2, .62, .72), turn3(R, -1, 0, 0)), rest[0], at, .55, -1.2, .1)
        g.curl = .85; g.thumb = .7
      }
      return g
    }
  },

  keys(A) {
    const b = A.body, sk = A.sk, G = [newGrip(), newGrip()], B = b.box
    A.squeeze = 0
    A.kit = (v, c, a) => {
      const s = sin(c.b * PI / 2), on = a.play ?? 1
      A.squeeze = mix(.12, .5 + .5 * s, .35 + .65 * on)
      v[P.cr] += .09 * s * on; v[P.hx] += 1.8 * s * on; v[P.nr] += .12 * s; v[P.low] += .3; v[P.smile] = Math.max(v[P.smile], .55)
    }
    A.prop = (v, c) => {
      const q = A.squeeze, w = mix(-3.4, 4.4, q), Rc = sk.R[J.chest]
      const at = add(sk.T[J.chest], turn3(Rc, -B.gap - w * .28, b.shoulder - b.waist - 7.2, 11.4)), R = times(Rc, rot(-.06, -.1, .08 + .03 * sin(c.phase * PI) * c.walk))
      sk.put(J.prop, R, at)
      const far = add(at, turn3(R, B.gap * 2 + w * 1.15, -.8 * q, -.6 * q)), R2 = times(R, rot(0, .05 + .16 * q, -.1 - .3 * q))
      sk.put(J.propB, R2, far)
    }
    A.grips = (k, c) => {
      const g = G[k], tap = hitch(c.b * 2 + .25 * k, 7)
      if (k) {
        const R = sk.R[J.prop], run2 = sin(c.b * PI * .75) * 3
        const at = sk.point(J.prop, vec(B.right[0] - 1.2 + .4 * tap, B.right[1] + run2, B.right[2] + .6))
        gripAt(g, A, 1, palmTo(b, 1, turn3(R, .1, .25, .95), turn3(R, 1, 0, .1)), restPalm(b, 1), at, -1, -.5, -.6)
        g.curl = .4 + .25 * tap; g.thumb = .2
      } else {
        const R = sk.R[J.propB], at = sk.point(J.propB, vec(B.left[0] + 1, B.left[1], B.left[2]))
        gripAt(g, A, 0, palmTo(b, 0, turn3(R, .05, .4, .9), turn3(R, -1, 0, 0)), restPalm(b, 0), at, 1, -.6, -.5)
        g.curl = .42 + .2 * tap; g.thumb = .3
      }
      return g
    }
  }
}
const restPalm = (b, k) => {                     // the palm of an open hand
  const c = k ? 'palmR' : 'palmL'
  if (b[c]) return b[c]
  const d = k ? -1 : 1, W = b.at(k ? 'handR' : 'handL'), D = b.armDir[k], X = b.armRest[k], s = X[0] * d < 0 ? 1 : -1
  return b[c] = [0, 1, 2].map(i => W[i] + D[i] * 2.2 + X[i] * s * 1.5)
}

export const spring = (body, bone, tipBone, o = {}) => {
  const a = body.at(bone), t = Array.isArray(tipBone) ? tipBone : body.at(tipBone)
  return {bone: J[bone], tip: [t[0] - a[0], t[1] - a[1], t[2] - a[2]], k: o.k ?? 90, damp: o.damp ?? 7, g: o.g ?? 0, lim: o.lim ?? .8}
}
void set3
