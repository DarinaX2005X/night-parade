// What bodies do. Each performance writes a pose for one moment of the music.
// They are small on purpose: the actor mixes them, so any mood can fade into
// any other without a cut.
import {clamp, mix, ease, tau} from './clay.mjs'

const PI = Math.PI, sin = Math.sin, cos = Math.cos
export const frac = v => v - Math.floor(v)
// A hit that rings: 1 on the beat, gone before the next.
export const hitch = (b, k = 5) => Math.exp(-k * frac(b))
const wave = (b, p = 0) => sin((b + p) * tau)
export const hash = n => frac(sin(n * 127.1 + 11.7) * 43758.5453)

// Pose channels. Hands hold position, finger direction, palm direction, curl,
// thumb and elbow, all relative to the chest of Mara's body plan.
export const P = {hx: 0, hy: 1, hz: 2, hp: 3, hyaw: 4, hr: 5, cp: 6, cy: 7, cr: 8, np: 9, ny: 10, nr: 11,
  L: 12, R: 26, lid: 40, low: 41, brow: 42, frown: 43, smile: 44, open: 45, wide: 46, lx: 47, ly: 48, wink: 49,
  fLx: 50, fLz: 51, fLy: 52, fRx: 53, fRz: 54, fRy: 55, fLr: 56, fRr: 57, legs: 58, bob: 59,
  pp: 60, py: 61, pr: 62, px: 63, pu: 64, pz: 65, bellows: 66, spin: 67, hop: 68, squash: 69, gripL: 70, gripR: 71, play: 72, N: 73}
export const neutral = new Float32Array(P.N)
for (const o of [P.L, P.R]) neutral.set([9.6, 29.6, 1.6, .12, -1, .12, -1, 0, 0, .35, .25, .25, -.2, -1], o)
neutral[P.lid] = 1; neutral[P.smile] = .25; neutral[P.bob] = 1; neutral[P.gripL] = 1; neutral[P.gripR] = 1

const hand = (q, k, x, y, z, fx, fy, fz, nx, ny, nz, curl = .4, px = .35, py = -.6, pz = -.8) => {
  const o = k ? P.R : P.L
  q[o] = x; q[o + 1] = y; q[o + 2] = z; q[o + 3] = fx; q[o + 4] = fy; q[o + 5] = fz; q[o + 6] = nx; q[o + 7] = ny; q[o + 8] = nz
  q[o + 9] = curl; q[o + 10] = Math.min(1, curl * .9); q[o + 11] = px; q[o + 12] = py; q[o + 13] = pz
}
const both = (q, x, y, z, fx, fy, fz, nx, ny, nz, curl, px, py, pz) => {
  hand(q, 0, x, y, z, fx, fy, fz, nx, ny, nz, curl, px, py, pz); hand(q, 1, x, y, z, fx, fy, fz, nx, ny, nz, curl, px, py, pz)
}

// c: {b beat, t seconds, s seed 0..1, v personal numbers, tier, walk, phase, run, age}
export const acts = {
  stand(q, c) {
    const o = wave(c.b / 4, c.s), n = hitch(c.b, 4), w = wave(c.b / 8, c.s)
    q[P.hx] = 1.3 * w; q[P.hr] = .04 * w; q[P.cr] = -.05 * w; q[P.cp] = .02 + .012 * o; q[P.hy] = -.45 * n * (1 - c.walk); q[P.np] = .05 * n; q[P.ny] = .18 * sin(c.t * .37 + c.s * 20); q[P.smile] = .4
  },
  listen(q, c) {
    const n = hitch(c.b, 3.4)
    q[P.hx] = 1.5; q[P.hr] = .05; q[P.cr] = -.09; q[P.np] = .07 * n + .03; q[P.nr] = .14; q[P.hy] = -.6 * n; q[P.smile] = .55; q[P.brow] = .25; q[P.fRz] = 2.4; q[P.fRx] = 1; q[P.fRr] = .25 * hitch(c.b, 2.5)
    hand(q, 0, 8.8, 34.4, 2, -.75, -.5, .35, -.5, -.2, -.8, .5, 1, -.1, -.5)
    if (c.s > .45) hand(q, 1, 3.6, 42.5, 8.4, -.75, .3, .2, 0, -.2, -1, .55, .5, -1, -.1)
  },
  sleepy(q, c) {
    const s = sin(c.t * 1.1 + c.s * 9), rub = ease(.35, .6, sin(c.t * .8 + c.s * 30))
    q[P.hy] = -1.3; q[P.hp] = .04; q[P.cp] = .17 + .03 * s; q[P.cr] = .05 * s; q[P.np] = .18 + .06 * s; q[P.nr] = .12 * sin(c.t * .7 + c.s * 6); q[P.lid] = .42 + .08 * s; q[P.smile] = -.1; q[P.brow] = -.15; q[P.hx] = .8 * s; q[P.bob] = .55; q[P.open] = .5 * ease(.5, 1, rub)
    hand(q, 1, mix(9.4, 3.4, rub), mix(29.5, 57, rub), mix(2, 8.4, rub), -.4 * rub, mix(-1, .85, rub), .2, -1, 0, -rub, mix(.4, .85, rub), .8, -.7, -.2)
  },
  sleep(q, c) {
    const s = sin(c.t * 1.3 + c.s * 9)
    q[P.hy] = -1.5; q[P.cp] = .24 + .03 * s; q[P.np] = .42 + .04 * s; q[P.nr] = .18; q[P.lid] = 0; q[P.smile] = 0; q[P.open] = .12 + .1 * s; q[P.bob] = .4
  },
  wake(q, c) {
    q[P.hy] = .4; q[P.cp] = -.16; q[P.np] = -.22; q[P.lid] = .3; q[P.open] = .8; q[P.brow] = .5; q[P.smile] = .2; q[P.cr] = sin(c.t * 5) * .04
    both(q, 9.5, 66, -1, .35, .9, -.2, 0, .3, 1, .9, 1, .1, -.3)
  },
  startle(q, c) {
    const s = sin(c.t * 34) * .03
    q[P.hy] = .6; q[P.hz] = -2.4; q[P.cp] = -.2; q[P.np] = -.12 + s; q[P.ny] = s; q[P.lid] = 1.35; q[P.brow] = 1.2; q[P.open] = .75; q[P.smile] = -.2; q[P.wide] = -.3; q[P.fLz] = 2; q[P.fRz] = -3; q[P.hop] = 3.5 * sin(PI * clamp(c.age * 4)); q[P.legs] = 1
    both(q, 10.5, 51, 7, .35, .9, .1, 0, 0, 1, .05, 1, -.7, -.2)
  },
  cheer(q, c) {
    const b = c.b + c.s * .12, j = Math.abs(sin(b * PI)), k = c.s > .5 ? 1 : 0, two = c.v[2] > .4
    q[P.hop] = 4.6 * j ** .8 * (c.v[0] > .25 ? 1 : .35); q[P.hy] = -2.4 * (1 - j) ** 2; q[P.cp] = -.14; q[P.np] = -.2; q[P.cr] = .07 * sin(b * PI * .5); q[P.low] = .55; q[P.smile] = 1; q[P.open] = .8; q[P.brow] = .8; q[P.bob] = .3; q[P.legs] = 1
    const pump = 63 + 5.5 * j
    hand(q, k, 9.5, pump, 2.5, .12, 1, .15, 0, -.1, 1, c.v[1] > .5 ? .95 : .1, 1, -.2, -.3)
    hand(q, 1 - k, two ? 9.5 : 10, two ? pump - 2 : 39, two ? 2 : 7, two ? .2 : -.3, two ? 1 : .5, two ? .1 : .6, 0, 0, 1, .8, 1, -.4, -.4)
  },
  clap(q, c) {
    const d = Math.abs(cos(frac(c.b - .5 + c.s * .04) * PI)) ** 2.2
    q[P.cr] = .06 * wave(c.b / 2); q[P.hx] = 1.4 * sin(c.b * PI); q[P.hr] = .05 * sin(c.b * PI); q[P.np] = .08 * hitch(c.b); q[P.low] = .4; q[P.smile] = .9; q[P.open] = .35; q[P.hy] = -.8 * hitch(c.b, 4)
    both(q, mix(6.2, .75, d), 47, 12.5, -.12, .88, .5, -1, 0, 0, .05, 1, -.6, -.1)
  },
  // Six ways to dance. Which one a person does is part of who they are.
  dance(q, c) {
    const b = c.b + (c.s - .5) * .1, kind = Math.floor(c.v[3] * 6), big = .72 + .12 * c.tier
    const s1 = sin(b * PI), s2 = sin(b * PI * 2), h = hitch(b, 3.6), bar = Math.floor(b / 4)
    const l = Math.max(0, s1), r = Math.max(0, -s1)
    q[P.low] = .5; q[P.smile] = .95; q[P.open] = .28 + .3 * h; q[P.brow] = .35; q[P.bob] = .4; q[P.legs] = 1
    if (kind === 0) {                           // step and touch
      const x = 4.2 * s1 * big
      q[P.hx] = x; q[P.hy] = -1.4 * h; q[P.hr] = .1 * s1; q[P.cr] = -.16 * s1 * big; q[P.cy] = .25 * s1; q[P.ny] = -.2 * s1; q[P.nr] = .12 * s1; q[P.fLx] = 2 + x * .5 - 2.4 * r; q[P.fRx] = 2 - x * .5 - 2.4 * l; q[P.fRy] = 2.2 * l; q[P.fLy] = 2.2 * r
      hand(q, 0, 10.5, 41 + 5 * s1, 8 - 2 * s1, -.2, .6, .7, -.5, 0, -.8, .9); hand(q, 1, 10.5, 41 - 5 * s1, 8 + 2 * s1, -.2, .6, .7, -.5, 0, -.8, .9)
    } else if (kind === 1) {                    // arms overhead, hips
      q[P.hx] = 3 * s1 * big; q[P.hr] = .17 * s1 * big; q[P.cr] = -.22 * s1 * big; q[P.hy] = -1.8 * h; q[P.hyaw] = .2 * s1; q[P.nr] = .14 * s1; q[P.fLx] = 2; q[P.fRx] = 2; q[P.fLy] = 1.2 * r; q[P.fRy] = 1.2 * l; q[P.low] = .8; q[P.lid] = .55
      hand(q, 0, 7 + 4 * s1, 62 + 2 * s2, 3, -.45, .85, .1, -.3, -.3, .9, .3, 1, .2, -.2); hand(q, 1, 7 - 4 * s1, 62 - 2 * s2, 3, -.45, .85, .1, -.3, -.3, .9, .3, 1, .2, -.2)
    } else if (kind === 2) {                    // the knees-up
      q[P.hy] = -1 + 1.6 * Math.abs(s1); q[P.hop] = 1.6 * Math.abs(s1) * big; q[P.fLy] = 9.5 * l * big; q[P.fRy] = 9.5 * r * big; q[P.fLz] = 4 * l; q[P.fRz] = 4 * r; q[P.cp] = -.06; q[P.cr] = .1 * s1; q[P.cy] = -.28 * s1
      hand(q, 0, 8.5, 36 + 9 * r, 8, -.2, .5, .8, -.8, .3, 0, .95); hand(q, 1, 8.5, 36 + 9 * l, 8, -.2, .5, .8, -.8, .3, 0, .95)
    } else if (kind === 3) {                    // a slow turn every other bar, one arm out
      q[P.spin] = ease(0, 1, clamp(frac(b / 8) * 4 - 2.6)) * tau; q[P.hx] = 2 * s1; q[P.hy] = -1.2 * h; q[P.cr] = -.1 * s1; q[P.nr] = -.14; q[P.np] = -.06; q[P.fLx] = 1.5; q[P.fRx] = 1.5; q[P.fLy] = 1.8 * r; q[P.fRy] = 1.8 * l; q[P.lid] = .45; q[P.low] = .7
      hand(q, 0, 19, 49 + 2 * s1, 3, .9, .25, .1, 0, -1, .2, .12, .2, -1, -.3); hand(q, 1, 3, 42, 8.5, -.8, .2, .2, 0, 0, -1, .2, 1, -.5, -.1)
    } else if (kind === 4) {                    // the pointing one
      const k = bar % 2, up = ease(0, 1, frac(b) * 3) * (Math.floor(b) % 2 ? -1 : 1)
      q[P.hx] = (k ? -2.4 : 2.4) + s1; q[P.hy] = -1.5 * h; q[P.cr] = (k ? .12 : -.12) * big; q[P.cy] = (k ? -.3 : .3); q[P.ny] = (k ? .25 : -.25); q[P.fLx] = 3; q[P.fRx] = 3; q[P.fLr] = k ? .5 * Math.abs(s1) : 0; q[P.fRr] = k ? 0 : .5 * Math.abs(s1)
      hand(q, k, 13 + 2 * up, 62 + 3 * up, 5, .5, .85, .2, -.4, .3, .9, .75, 1, 0, -.3); hand(q, 1 - k, 8.8, 34.4, 2, -.75, -.5, .35, -.5, -.2, -.8, .5, 1, -.1, -.5)
    } else {                                    // shoulders, hardly any feet
      q[P.hx] = 1.6 * s1; q[P.hy] = -2 * h; q[P.cr] = .13 * s2 * big; q[P.cy] = .12 * s1; q[P.np] = .18 * h; q[P.hr] = -.05 * s1; q[P.fLx] = 2.5; q[P.fRx] = 2.5; q[P.fRr] = .35 * l
      hand(q, 0, 9.5, 37 + 3 * s2, 9, -.35, .3, .9, -.4, -.9, 0, .92); hand(q, 1, 9.5, 37 - 3 * s2, 9, -.35, .3, .9, -.4, -.9, 0, .92)
    }
  },
  waltz(q, c) {                                 // what Sol's bellows do to a clerk
    const b = c.b, s = sin(b * PI * 2 / 3), k = sin(b * PI * 4 / 3)
    q[P.spin] = b * tau / 12; q[P.hx] = 3.4 * s; q[P.hy] = -1.1 + 1.6 * Math.abs(k); q[P.cr] = -.14 * s; q[P.cp] = -.08; q[P.nr] = .16 * s; q[P.np] = -.1; q[P.lid] = .35; q[P.smile] = .8; q[P.low] = .6; q[P.brow] = .6; q[P.legs] = 1; q[P.fLx] = 1.5; q[P.fRx] = 1.5; q[P.fLy] = 2.4 * Math.max(0, -s); q[P.fRy] = 2.4 * Math.max(0, s); q[P.gripL] = 0; q[P.gripR] = 0
    hand(q, 0, 17.5, 50, 5, .8, .3, .4, 0, -1, 0, .2, .2, -1, -.4); hand(q, 1, 4.5, 43, 10, -.9, .1, .3, 0, 0, -1, .15, 1, .1, -.1)
  },
  wait(q, c) {
    q[P.hx] = -2.1; q[P.hr] = -.07; q[P.cr] = .1; q[P.cy] = .12; q[P.ny] = .25 * sin(c.t * .45 + c.s * 8); q[P.np] = .03 * hitch(c.b, 4); q[P.fLz] = 3.2; q[P.fLx] = 1.6; q[P.fLr] = .35 * hitch(c.b, 3); q[P.smile] = .15; q[P.brow] = .1
  },
  talk(q, c) {
    const g = c.t * 1.7 + c.s * 9, a = .5 + .5 * sin(g), b = .5 + .5 * sin(g * .73 + 2)
    const m = Math.abs(sin(c.t * 10.3) * sin(c.t * 6.1 + 1)) ** .8 * ease(-.4, .1, sin(c.t * 2.1))
    q[P.cp] = .03 + .03 * a; q[P.cr] = .05 * sin(g * .5); q[P.np] = .06 * sin(c.t * 3.1); q[P.nr] = .1 * sin(g * .6); q[P.ny] = .1 * sin(g * .41); q[P.open] = .16 + .62 * m; q[P.smile] = .45; q[P.brow] = .25 + .45 * a; q[P.hx] = 1.2 * sin(g * .3); q[P.wide] = .2 * b; q[P.fRz] = 2; q[P.fRx] = .8
    hand(q, 1, 8.5 + 3.5 * a, 39 + 5.5 * b, 10.5, .1 + .5 * a, .3 + .4 * b, .8, -.5 + a * .3, .7, .2, .22 + .2 * b, .8, -1, -.2)
    if (c.s > .4) hand(q, 0, 8.8, 34.4, 2, -.75, -.5, .35, -.5, -.2, -.8, .5, 1, -.1, -.5)
  },
  argue(q, c) {
    acts.talk(q, c)
    const s = Math.abs(sin(c.t * 4.1 + c.s * 9))
    q[P.frown] = .9; q[P.smile] = -.5; q[P.cp] = .14; q[P.np] = -.05 + .1 * s; q[P.hz] = 1.5; q[P.brow] = -.1
    hand(q, 1, 8, 46 + 4 * s, 13, .1, .6, .8, -.6, .2, .4, .62, .8, -1, 0)
  },
  refuse(q, c) {
    q[P.hx] = -1.6; q[P.hr] = -.05; q[P.cp] = -.07; q[P.cy] = -.12; q[P.ny] = .3 * sin(c.t * 5.6) * ease(-.2, .3, sin(c.t * 1.4)); q[P.np] = -.04; q[P.frown] = .85; q[P.brow] = -.35; q[P.smile] = -.65; q[P.lid] = .66; q[P.fRz] = 3; q[P.fRx] = 1.5; q[P.fRr] = .25 * hitch(c.b, 3)
    hand(q, 0, -2.5, 41.2, 7.6, -1, .1, .1, 0, -.3, -1, .5, 1, -.8, .1); hand(q, 1, -3.4, 39.6, 8.9, -1, .16, .05, 0, -.3, -1, .5, 1, -.8, .1)
  },
  point(q, c) {
    q[P.cy] = -.2; q[P.cr] = -.05; q[P.ny] = .12; q[P.brow] = .5; q[P.smile] = .6; q[P.hx] = 1.4; q[P.open] = .3
    hand(q, 0, 10, 49, 17.5, .12, .15, 1, 0, -1, 0, .5, .4, -1, 0); hand(q, 1, 8.8, 34.4, 2, -.75, -.5, .35, -.5, -.2, -.8, .5, 1, -.1, -.5)
  },
  wave(q, c) {
    const s = sin(c.t * 8.5)
    q[P.cr] = -.07; q[P.nr] = -.1; q[P.smile] = .95; q[P.open] = .5; q[P.low] = .4; q[P.brow] = .6; q[P.hx] = -1.2
    hand(q, 1, 13 + 2.4 * s, 62, 4, .25 * s, 1, .1, 0, 0, 1, .04, 1, -.5, -.2)
  },
  proud(q, c) {                                 // the poster: chin up, weight on one hip
    const n = hitch(c.b, 3)
    q[P.hx] = 2.8; q[P.hr] = .09; q[P.hyaw] = -.12; q[P.cr] = -.12; q[P.cy] = -.2; q[P.cp] = -.09; q[P.ny] = .3; q[P.np] = -.1 + .04 * n; q[P.nr] = -.1; q[P.smile] = 1; q[P.low] = .35; q[P.open] = .45; q[P.brow] = .5; q[P.lid] = .9; q[P.fRz] = 4.5; q[P.fRx] = 2.6; q[P.fRr] = .4 * n; q[P.hy] = -.5 * n
    hand(q, 1, 8.8, 34.4, 2, -.75, -.5, .35, -.5, -.2, -.8, .5, 1, -.1, -.5); hand(q, 0, 8.8, 34.4, 2, -.75, -.5, .35, -.5, -.2, -.8, .5, 1, -.1, -.5)
  },
  sneak(q, c) {
    q[P.hy] = -4.6; q[P.hp] = .3; q[P.cp] = .34; q[P.np] = -.5; q[P.ny] = .3 * sin(c.t * 1.3); q[P.lid] = 1.2; q[P.low] = .2; q[P.brow] = .7; q[P.smile] = .1; q[P.wide] = -.4; q[P.bob] = .5; q[P.cr] = .06 * sin(c.phase * PI); q[P.fLy] = 3; q[P.fRy] = 3
    both(q, 6.5, 41, 13, -.05, -.35, .95, 0, -1, -.2, .25, 1, -.3, -.2)
  },
  sit(q, c) {
    const n = hitch(c.b, 4)
    q[P.hy] = -15.2; q[P.hz] = -2; q[P.cp] = .08 + .02 * n; q[P.np] = .03 * n; q[P.legs] = 2; q[P.fLx] = 1.4; q[P.fRx] = 1.4; q[P.fLz] = 13; q[P.fRz] = 12; q[P.smile] = .4; q[P.bob] = 0; q[P.fLr] = .3 * n
    both(q, 5.6, 31.5, 12.5, -.2, -.35, .9, 0, -1, 0, .3, 1, -.6, -.4)
  },
  lean(q) {
    q[P.hx] = 2.6; q[P.hz] = -2.2; q[P.hr] = .1; q[P.cr] = -.02; q[P.cp] = -.08; q[P.np] = .08; q[P.nr] = -.08; q[P.fRx] = 5; q[P.fRz] = 4.2; q[P.fLz] = 1; q[P.lid] = .7; q[P.smile] = .5
    both(q, 7, 33, 4.5, -.3, -.9, .2, -1, 0, 0, .7)
  },
  write(q, c) {
    const w = sin(c.t * 21) * .55 * ease(-.2, .2, sin(c.t * 2.3)), look = ease(.75, .95, sin(c.t * .9 + c.s * 6))
    q[P.cp] = .16 - .12 * look; q[P.np] = .34 - .36 * look; q[P.ny] = .06; q[P.lid] = .8; q[P.frown] = .55; q[P.brow] = -.15; q[P.smile] = -.4; q[P.hy] = -.5; q[P.hx] = -.8
    hand(q, 0, 3.4, 41.5, 11.6, -.55, .25, .75, -.25, .95, .1, .4, 1, -.7, -.1); hand(q, 1, 1.2 + w, 43.6, 12.2, -.5, -.55, .6, -.5, -.7, -.3, .75, 1, -.4, -.2)
  },
  lantern(q, c) {                               // held high and swept about
    const s = sin(c.t * .9 + c.s * 7)
    q[P.cy] = .3 * s; q[P.cp] = .06; q[P.ny] = .25 * s; q[P.np] = .06; q[P.lid] = .85; q[P.frown] = .4; q[P.brow] = .1; q[P.smile] = -.35
    hand(q, 0, 8.4, 50.5 + .8 * sin(c.phase * tau), 12.8, .05, .3, 1, -1, .2, 0, .95, .6, -1, -.1)
  },
  alert(q) {
    q[P.cp] = .2; q[P.np] = -.08; q[P.hz] = 1.5; q[P.hy] = -1.6; q[P.lid] = 1.25; q[P.frown] = 1; q[P.brow] = -.1; q[P.open] = .4; q[P.smile] = -.7; q[P.fRz] = -4; q[P.fLz] = 3
    hand(q, 0, 7.5, 52, 15.5, .02, .25, 1, -1, .2, 0, .95, .6, -1, -.1); hand(q, 1, 10.5, 47, 14, .1, .35, .95, 0, -1, 0, .55, .8, -1, 0)
  },
  carry(q, c) {                                 // a light at the ribs
    hand(q, 0, 8.4, 42.5 + .5 * sin(c.phase * tau), 10.2, 0, .25, 1, -1, .1, 0, .95, .8, -1, -.1)
  },
  aloft(q, c) {                                 // the same light, up and rocking
    const s = sin(c.b * PI)
    hand(q, 0, 9.5 + 3 * s, 64 + 1.5 * Math.abs(s), 4, .14 * s, 1, .2, -1, 0, .2, .95, 1, -.3, -.2)
  },
  fish(q, c) {
    q[P.hy] = -15.4; q[P.hz] = -2; q[P.legs] = 2; q[P.fLx] = 1.5; q[P.fRx] = 1.5; q[P.fLz] = 12.5; q[P.fRz] = 13.5; q[P.cp] = .12; q[P.np] = -.12 + .04 * sin(c.t * .8); q[P.lid] = .72; q[P.smile] = .3; q[P.bob] = 0
    hand(q, 0, 1.5, 38, 13.5, -.35, .2, .9, -.6, -.7, .2, .95); hand(q, 1, 2.2, 35.4, 9.6, -.35, .2, .9, -.6, -.7, .2, .95)
  },
  statue(q) {                                   // marble until something is worth it
    q[P.hx] = 2.4; q[P.hr] = .07; q[P.cr] = -.1; q[P.cy] = .25; q[P.ny] = .4; q[P.np] = -.16; q[P.lid] = .55; q[P.smile] = .1; q[P.fRz] = 4; q[P.fRx] = 1.6; q[P.fRr] = .2
    hand(q, 0, 8.5, 65, 5, .15, 1, .25, -.6, 0, .8, .2, 1, -.1, -.3); hand(q, 1, 8.8, 34.4, 2, -.75, -.5, .35, -.5, -.2, -.8, .5, 1, -.1, -.5)
  },
  chess(q, c) {
    const th = ease(.5, .8, sin(c.t * .5 + c.s * 4))
    q[P.hy] = -15.2; q[P.hz] = -1.5; q[P.legs] = 2; q[P.fLx] = 1.6; q[P.fRx] = 1.6; q[P.fLz] = 10.5; q[P.fRz] = 9; q[P.cp] = .3 - .1 * th; q[P.np] = .24 + .1 * th; q[P.lid] = .75; q[P.frown] = .4; q[P.brow] = .1; q[P.smile] = -.15; q[P.bob] = 0
    hand(q, 0, 2.4, 49.2, 9.6, -.5, .8, .1, -.2, .3, -1, .8, .9, -1, .4); hand(q, 1, 4, mix(37, 42, th), mix(12, 17, th), -.2, mix(-.2, -.7, th), .8, 0, -1, 0, .4, .9, -.8, .1)
  },
  knead(q, c) {
    const s = sin(c.b * PI), p = Math.max(0, cos(c.b * tau)) ** .7
    q[P.cp] = .26 + .16 * p; q[P.hy] = -1.5 * p; q[P.np] = -.05 - .08 * p; q[P.hx] = s; q[P.smile] = .5; q[P.fRz] = -4; q[P.fLz] = 3
    both(q, 3.5, 35 - 2.5 * p, 12 + 4 * p, -.1, -.5, .85, 0, -1, .2, .55)
  },
  row(q, c) {
    const s = sin(c.b * PI / 2)
    q[P.hy] = -15.2; q[P.legs] = 2; q[P.fLx] = 1.4; q[P.fRx] = 1.4; q[P.fLz] = 14; q[P.fRz] = 14; q[P.cp] = .1 + .28 * s; q[P.np] = -.1 * s; q[P.bob] = 0; q[P.smile] = .1
    both(q, 6, 40 + 2 * s, 12 + 7 * s, -.2, .1, 1, 0, -1, 0, .95)
  },
  hum(q, c) {
    const s = sin(c.b * PI / 2)
    q[P.hx] = 1.4 * s; q[P.hr] = .05 * s; q[P.cr] = -.08 * s; q[P.nr] = .16 * s; q[P.np] = -.08; q[P.lid] = .12; q[P.low] = .4; q[P.smile] = .5; q[P.brow] = .7; q[P.open] = .1 + .08 * sin(c.t * 3)
    both(q, 1.5, 36.5, 9, -.8, -.2, .4, -.3, -.1, -1, .6, 1, -.5, -.3)
  },
  wet(q, c) {
    const s = sin(c.t * 26) * .12
    q[P.hy] = -1.8; q[P.cp] = .16; q[P.cy] = s; q[P.ny] = -s * 1.4; q[P.np] = .1; q[P.lid] = .7; q[P.smile] = -.3; q[P.brow] = .5; q[P.open] = .3
    both(q, 12, 41, 3, .6, -.6, .3, 0, -1, 0, .05, .8, -.4, -.5)
  },
  march(q, c) {
    const s = cos(c.phase * PI), l = Math.max(0, -s), r = Math.max(0, s)
    q[P.cp] = -.1; q[P.np] = -.06; q[P.cy] = .1 * s; q[P.smile] = .7; q[P.brow] = .35; q[P.open] = .2; q[P.bob] = 1.3; q[P.fLy] = 5; q[P.fRy] = 5
    hand(q, 0, 9.2, 33 + 9 * l, 3 + 9 * l - 5 * r, 0, -.3 + .6 * l, .6, -1, 0, 0, .95); hand(q, 1, 9.2, 33 + 9 * r, 3 + 9 * r - 5 * l, 0, -.3 + .6 * r, .6, -1, 0, 0, .95)
  },
  bow(q, c) {
    const k = ease(0, .5, c.age) * ease(2.2, 1.5, c.age)
    q[P.hp] = .35 * k; q[P.cp] = .6 * k; q[P.np] = .2 * k; q[P.hz] = -3 * k; q[P.smile] = .8; q[P.lid] = 1 - .8 * k; q[P.fRz] = -5 * k
    hand(q, 0, mix(9, 18, k), mix(30, 42, k), mix(2, -3, k), .8, -.2, -.1, 0, .4, 1, .1, .3, -1, -.4); hand(q, 1, mix(9, 0, k), mix(30, 40, k), mix(2, 9, k), -1, 0, .2, 0, 0, -1, .2, 1, -.5, 0)
  },
  crank(q, c) {                                 // one end of a very long skipping rope
    const a = c.b * PI, s = sin(a), k = cos(a)
    q[P.hx] = 1.5 * s; q[P.cr] = .06 * s; q[P.cp] = .04; q[P.smile] = .8; q[P.open] = .2; q[P.hy] = -.8 + .6 * k; q[P.fLz] = 3; q[P.fRz] = -3
    both(q, 4 + 4 * s, 44 + 6 * k, 12, -.1, .1, 1, 0, -1, 0, .95)
  },
  stir(q, c) {                                  // a vat and a long paddle
    const a = c.b * PI / 2, s = sin(a), k = cos(a)
    q[P.cp] = .16 + .08 * k; q[P.cr] = .1 * s; q[P.cy] = .18 * s; q[P.hx] = 1.6 * s; q[P.smile] = .5; q[P.np] = .05; q[P.fLz] = 3
    hand(q, 0, 4 + 3 * s, 38, 13 + 3 * k, -.2, -.3, .9, -.4, -.8, 0, .95); hand(q, 1, 2 - 3 * s, 46, 12 + 3 * k, -.3, .1, .9, -.4, -.8, 0, .95)
  },
  salute(q, c) {
    q[P.cp] = -.08; q[P.np] = -.1; q[P.lid] = .7; q[P.smile] = .05; q[P.brow] = .2; q[P.ny] = .1
    hand(q, 1, 8.4, 62, 7, -.85, .5, 0, 0, -.3, 1, .05, 1, 0, -.1); hand(q, 0, 8.6, 30, 0, 0, -1, 0, -1, 0, 0, .7); void c
  },
  telescope(q) {
    q[P.cp] = -.02; q[P.np] = -.06; q[P.wink] = 1; q[P.fRz] = 4; q[P.fRx] = 1.5
    hand(q, 1, 4, 59, 10, -.5, .3, .8, -.8, 0, -.2, .9, 1, -.2, 0); hand(q, 0, 1.5, 59.5, 17, -.3, .3, .9, -.9, 0, 0, .9, 1, -.3, 0)
  },
  oneleg(q, c) {
    const s = sin(c.t * 2.3)
    q[P.hx] = 3 + .4 * s; q[P.hr] = .05 + .03 * s; q[P.cr] = -.1 + .06 * s; q[P.legs] = 1; q[P.fRy] = 14; q[P.fRz] = -5; q[P.lid] = 1.2; q[P.brow] = .6
    both(q, 19, 50 + 2 * s, 1, .95, .2, .1, 0, -1, 0, .1, .2, -1, -.4)
  },
  // Dancing without losing your place in the parade.
  bop(q, c) {
    const s = sin(c.phase * PI), b = c.b + (c.s - .5) * .1, h = hitch(b, 4), k = Math.floor(b / 4 + c.s * 2) % 2, big = .6 + .15 * c.tier
    q[P.cp] = -.05; q[P.cr] = .13 * s * big; q[P.cy] = .2 * cos(c.phase * PI); q[P.nr] = -.1 * s; q[P.np] = .1 * h - .08; q[P.smile] = 1; q[P.open] = .35 + .35 * h; q[P.low] = .5; q[P.brow] = .4; q[P.bob] = 1.35; q[P.fLy] = 2; q[P.fRy] = 2
    if (c.v[4] < .35) { hand(q, k, 10.5 + 1.5 * s, 60 + 5 * h, 4, .2, 1, .1, 0, -.1, 1, .9, 1, -.3, -.3); hand(q, 1 - k, 9, 38 + 4 * h, 8, -.2, .5, .8, -.8, .3, 0, .9) }
    else if (c.v[4] < .7) both(q, 9.5, 39 + 5 * h, 9, -.3, .4, .85, -.4, -.9, 0, .92)
    else { hand(q, 0, 10 + 4 * s, 61 + 2 * h, 3, .2 + .3 * s, 1, .1, 0, 0, 1, .08, 1, -.1, -.3); hand(q, 1, 10 - 4 * s, 61 + 2 * h, 3, .2 - .3 * s, 1, .1, 0, 0, 1, .08, 1, -.1, -.3) }
  },
  // Walking arms. The swing answers the opposite leg.
  stride(q, c) {
    const s = -cos(c.phase * PI - .25), r = c.run, a = mix(6.2, 10, r) * c.loose, bend = mix(.15, .95, r)
    q[P.cp] = mix(.02, .14, r); q[P.np] = mix(0, -.1, r); q[P.smile] = .45 + .12 * c.tier; q[P.open] = .12 * c.tier * r
    for (let k = 0; k < 2; k++) {
      const w = k ? -s : s, f = Math.max(0, w)
      hand(q, k, 9.4 + c.v[0] * .8 - 1.2 * f, mix(30.2, 38, bend) + f * mix(2.6, 8.5, r), 1.8 + a * w + 2 * r, 0, mix(-1, -.1, bend * .9), .25 + .6 * w + r * .6, -1, 0, 0, mix(.4, .85, r), .3, -.4 - .3 * r, -1)
    }
  }
}
// carry and aloft only speak for the left arm and sit on top of everything else.

// Which performance a mood or a scene pose asks for.
export const moods = {
  walk: 'stand', play: 'stand', idle: 'stand', asleep: 'sleep', leave: 'sleepy', creep: 'sneak', hide: 'sneak', startled: 'startle', patrol: 'lantern',
  writing: 'write', read: 'write', think: 'chess', happy: 'cheer', angry: 'refuse', sad: 'sleepy', sing: 'talk', row: 'row', pose: 'proud', nod: 'listen'
}
// Performances by number, so an actor can keep its mix in flat arrays.
export const names = Object.keys(acts), count = names.length, list = names.map(n => acts[n])
export const id = Object.fromEntries(names.map((n, i) => [n, i]))
const known = new Map()
export const moveFor = m => {
  let n = known.get(m)
  if (n === undefined) known.set(m, n = id[m] ?? id[moods[m]] ?? id.stand)
  return n
}
