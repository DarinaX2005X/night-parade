// Shutters, latches, lamps, boots, water and paper. Each takes a seed, so a
// street of windows never repeats the same one twice in a row.
import {TAU, resonator, lowpass, highpass, struck, burst, mix, finish, seamless} from './dsp.mjs'
import {murmur} from './voices.mjs'

// Stick and slip: a toothed drag exciting whatever it is attached to.
function creak(sr, n, rnd, {from = 24, to = 70, body = [430, 960, 1710], level = 1, at = 0, seconds = .3, out = new Float32Array(n)}) {
  const rings = body.map((f, i) => resonator(sr, f * (1 + rnd() * .06), 18 - i * 3))
  let phase = 0, tooth = 1
  const start = Math.round(at * sr), m = Math.min(n - start, Math.round(seconds * sr))
  for (let i = 0; i < m; i++) {
    const u = i / m
    phase += (from + (to - from) * Math.sin(Math.PI * u)) * tooth / sr
    let x = 0
    if (phase >= 1) { phase -= 1; tooth = .7 + rnd() * .6; x = 9 * (rnd() * .5 + .6) }
    let y = 0
    for (const r of rings) y += r(x)
    out[start + i] += y * level * Math.sin(Math.PI * u ** .7)
  }
  return out
}
function board(sr, n, rnd, f, {at = 0, level = 1, decay = 1, out = new Float32Array(n)} = {}) {
  const part = struck(sr, n, f, [[1, .9, 34 * decay], [1.83, .5, 44 * decay], [2.71, .34, 60 * decay], [4.3, .14, 90]], {bend: .06})
  burst(sr, n, rnd, {level: .75, decay: 130, low: 4200, high: 250, out: part})
  return mix(out, part, at * sr, level)
}
function metal(sr, n, rnd, f, {at = 0, level = 1, decay = 1, out = new Float32Array(n)} = {}) {
  const part = struck(sr, n, f, [[1, .5, 30 * decay], [2.63, .45, 38 * decay], [4.21, .3, 52 * decay], [6.9, .16, 80]])
  burst(sr, n, rnd, {level: .5, decay: 300, high: 1800, out: part})
  return mix(out, part, at * sr, level)
}

const recipes = {
  // Two leaves swing and knock against the wall, the second a moment later.
  shutter(sr, n, rnd, {take}) {
    const out = creak(sr, n, rnd, {from: 18 + take * 7, to: 46 + take * 12, body: [520 + take * 70, 1180, 2100], seconds: .17, level: .42})
    const f = 205 + take * 31, gap = .07 + rnd() * .09
    board(sr, n, rnd, f, {at: .13, out})
    board(sr, n, rnd, f * 1.14, {at: .13 + gap, level: .72, out})
    return board(sr, n, rnd, f * 1.02, {at: .13 + gap + .085, level: .2, out})
  },
  latch(sr, n, rnd, {take}) {
    const out = metal(sr, n, rnd, 1250 + take * 210, {level: .8, decay: 1.6})
    metal(sr, n, rnd, 880 + take * 150, {at: .045 + rnd() * .03, level: .55, decay: 1.4, out})
    burst(sr, n, rnd, {at: .1, level: .2, decay: 12, low: 2600, high: 500, attack: .05, out})
    return board(sr, n, rnd, 330 + take * 40, {at: .23, level: .42, decay: 1.3, out})
  },
  sash(sr, n, rnd, {take}) {
    const out = new Float32Array(n), lp = lowpass(sr, 2100 + take * 500), hp = highpass(sr, 420)
    const m = Math.round(sr * .25)
    for (let i = 0; i < m; i++) out[i] += hp(lp(rnd() * 2 - 1)) * Math.sin(Math.PI * i / m) ** 2 * (.5 + .3 * Math.sin(TAU * 31 * i / sr))
    return board(sr, n, rnd, 260 + take * 48, {at: .24, level: .7, decay: 1.2, out})
  },
  door(sr, n, rnd, {take}) {
    const out = metal(sr, n, rnd, 690 + take * 90, {level: .5, decay: 1.5})
    creak(sr, n, rnd, {from: 14, to: 38 + take * 9, body: [340, 790, 1500], at: .07, seconds: .34, level: .34, out})
    return board(sr, n, rnd, 118 + take * 14, {at: .45, level: .9, decay: .8, out})
  },
  // Striker, the gas taking, then the mantle settling into a low glow.
  lamp(sr, n, rnd, {take}) {
    const out = burst(sr, n, rnd, {level: .5, decay: 70, low: 7200, high: 2400, attack: .006})
    const lp = lowpass(sr, 620 + take * 120), from = .06 + rnd() * .03
    for (let i = Math.round(from * sr); i < n; i++) {
      const t = i / sr - from
      out[i] += lp(rnd() * 2 - 1) * 2.8 * Math.min(1, t * 55) * (Math.exp(-t * 17) + .16 * Math.exp(-t * 4) * (1 + .4 * Math.sin(TAU * 23 * t)))
    }
    return mix(out, struck(sr, n, 146.8, [[1, .3, 7], [2, .16, 8], [3.01, .08, 11]], {bend: -.2, bendRate: 22}), from * sr, 1)
  },
  knock(sr, n, rnd) {
    const out = board(sr, n, rnd, 265)
    return board(sr, n, rnd, 272, {at: .17, level: .8, out})
  },
  // Shoes: a heel, the sole rolling through and whatever the ground gives back.
  step(sr, n, rnd, {ground}) {
    const [body, cut, ring, tail, wet] = grounds[ground]
    const out = struck(sr, n, body * (1 + rnd() * .05), [[1, .72, 52], [2.4, .16, 70]], {bend: .18, bendRate: 150})
    struck(sr, n, ring * (1 + rnd() * .04), [[1, .2, tail], [2.36, .1, tail * 1.7]], {out})
    burst(sr, n, rnd, {level: .7, decay: 85, low: cut, high: 120, out})
    burst(sr, n, rnd, {at: .052 + rnd() * .012, level: .34, decay: 62, low: cut * 1.5, high: 320, attack: .006, out})
    if (wet) burst(sr, n, rnd, {at: .02, level: wet, decay: 24, low: 7200, high: 1700, attack: .012, out})
    return out
  },
  // Marks dropped into a cap.
  marks(sr, n, rnd) {
    const out = burst(sr, n, rnd, {level: .5, decay: 30, low: 1800, high: 180, attack: .004})
    for (let i = 0; i < 6; i++) metal(sr, n, rnd, 2100 + rnd() * 1700, {at: .012 + i * .027 + rnd() * .016, level: .3 * .86 ** i, decay: 1.9, out})
    return out
  },
  wax(sr, n, rnd) {
    const out = burst(sr, n, rnd, {level: .2, decay: 9, low: 5200, high: 1900, attack: .05})
    board(sr, n, rnd, 132, {at: .2, decay: 1.5, out})
    return metal(sr, n, rnd, 480, {at: .2, level: .22, decay: 1.3, out})
  },
  stamp(sr, n, rnd) {
    const out = metal(sr, n, rnd, 560, {level: .4, decay: 1.6})
    board(sr, n, rnd, 96, {at: .07, level: 1.1, decay: 1.2, out})
    return burst(sr, n, rnd, {at: .07, level: .6, decay: 90, low: 1600, high: 90, out})
  },
  cloth(sr, n, rnd, {take}) {
    const out = new Float32Array(n), lp = lowpass(sr, 2600 + take * 900), hp = highpass(sr, 380)
    for (let i = 0; i < n; i++) {
      const t = i / sr, flap = Math.abs(Math.sin(TAU * (5.5 + take) * t * (1 + t))) ** 3
      out[i] = hp(lp(rnd() * 2 - 1)) * (.25 + flap) * Math.sin(Math.PI * i / n) ** .6
    }
    return out
  },
  pen(sr, n, rnd, {take}) {
    const out = new Float32Array(n), nib = resonator(sr, 3100 + take * 420, 2.2), hp = highpass(sr, 1500)
    let grip = 0, next = 0, stroke = 0
    for (let i = 0; i < n; i++) {
      if (i >= next) { stroke = rnd() < .24 ? 0 : .4 + rnd() * .6; next = i + sr * (.028 + rnd() * .05) }
      grip += .006 * (stroke - grip)
      out[i] = nib(hp(rnd() * 2 - 1)) * grip * 3
    }
    return out
  },
  paper(sr, n, rnd) {
    const out = new Float32Array(n)
    for (let i = 0; i < 26; i++) burst(sr, n, rnd, {at: .01 + rnd() * (n / sr - .09), level: .1 + rnd() * .4, decay: 160 + rnd() * 260, low: 8000, high: 900 + rnd() * 1500, out})
    return out
  },
  dough(sr, n, rnd) {
    const out = burst(sr, n, rnd, {level: .8, decay: 38, low: 900, high: 60, attack: .003})
    struck(sr, n, 88, [[1, .9, 30], [2.2, .25, 44]], {bend: .5, bendRate: 50, out})
    return burst(sr, n, rnd, {at: .05, level: .2, decay: 22, low: 3600, high: 1200, attack: .02, out})
  },
  tram(sr, n, rnd) {
    const out = new Float32Array(n)
    for (const at of [0, .24]) mix(out, struck(sr, n, 698, [[1, .5, 5], [2.41, .3, 8], [2.98, .2, 10], [5.1, .12, 18]]), at * sr, 1 - at)
    const low = lowpass(sr, 170), lp = lowpass(sr, 900)
    for (let i = 0; i < n; i++) {
      const t = i / sr, swell = Math.sin(Math.PI * i / n) ** 1.4
      const joint = Math.exp(-((t % .43) * 28)) + .7 * Math.exp(-(((t + .31) % .43) * 28))
      out[i] += swell * (low(rnd() * 2 - 1) * 3.2 + lp(rnd() * 2 - 1) * .5 * joint)
    }
    return out
  },
  brake(sr, n, rnd) {
    const out = new Float32Array(n)
    let a = 0, b = 0
    for (let i = 0; i < n; i++) {
      const u = i / n, f = 1480 - 420 * u
      a += TAU * f / sr; b += TAU * f * 1.507 / sr
      out[i] = Math.sin(Math.PI * u) ** .6 * (.4 * Math.sin(a + .7 * Math.sin(b)) * (.6 + .4 * Math.sin(TAU * 27 * u)) + (rnd() - .5) * .16)
    }
    return burst(sr, n, rnd, {at: n / sr - .34, level: .6, decay: 9, low: 3800, high: 500, attack: .02, out})
  },
  stone(sr, n, rnd) {
    const out = creak(sr, n, rnd, {from: 60, to: 150, body: [96, 210, 470], seconds: n / sr - .2, level: 1.1})
    burst(sr, n, rnd, {level: .5, decay: 3.4, low: 420, high: 50, attack: .1, out})
    return struck(sr, n, 58, [[1, .5, 8]], {out})
  },
  reel(sr, n, rnd) {
    const out = new Float32Array(n), m = Math.round(sr * .05)
    for (let t = 0, gap = .035; t < n / sr - .06; t += gap, gap *= 1.045) mix(out, metal(sr, m, rnd, 1900 + rnd() * 260, {level: .5, decay: 3}), t * sr)
    return out
  },
  // A bottle bowed by the wind. Also the Salt Pans' pipes.
  pipe(sr, n, rnd, {f = 146.83}) {
    const out = new Float32Array(n), wind = resonator(sr, f * 2, 6)
    let a = 0
    for (let i = 0; i < n; i++) {
      const u = i / n
      a += TAU * f * (1 + .003 * Math.sin(TAU * 4 * u)) / sr
      out[i] = Math.sin(Math.PI * u) ** .8 * (Math.sin(a) + .42 * Math.sin(a * 1.5 + 1) + .2 * Math.sin(a * 3) + wind(rnd() * 2 - 1) * .5)
    }
    return out
  },
  horn(sr, n, rnd) {
    const out = new Float32Array(n)
    let a = 0
    for (let i = 0; i < n; i++) {
      const u = i / n
      a += TAU * (73.4 - 2 * Math.exp(-u * 9)) / sr
      out[i] = Math.sin(Math.PI * u) ** .7 * (.6 * Math.sin(a) + Math.sin(a * 2.004) + .62 * Math.sin(3 * a) + .3 * Math.sin(4.01 * a) + .18 * Math.sin(6 * a) + (rnd() - .5) * .05)
    }
    return out
  },
  // Water and timber, carried over from the first Copper Bridge.
  drop(sr, n, rnd, {take}) {
    const out = new Float32Array(n)
    let a = 0
    for (let i = 0; i < n; i++) {
      const t = i / sr
      a += TAU * (720 + take * 170 + 3900 * t) / sr
      out[i] = (Math.sin(a) + (rnd() - .5) * .4 * Math.exp(-t * 130)) * Math.exp(-t * 27) * Math.min(1, t * 900)
    }
    return out
  },
  wash(sr, n, rnd) {
    const out = new Float32Array(n)
    let low = 0, grit = 0
    for (let i = 0; i < n; i++) {
      const t = i / sr, x = rnd() * 2 - 1
      low += .03 * (x - low); grit += .24 * (x - grit)
      const foam = .79 + .14 * Math.sin(41 * t) + .1 * Math.cos(63 * t)
      out[i] = .53 * Math.sin(TAU * 49 * t + 13 * (1 - Math.exp(-26 * t))) * Math.exp(-11 * t) +
        3.4 * low * Math.exp(-3.7 * t) + 1.24 * foam * grit * Math.min(1, t * 7) * Math.exp(-2.96 * t)
    }
    return out
  },
  bubbles(sr, n, rnd) {
    const out = new Float32Array(n)
    for (let t = 0; t < n / sr - .08; t += .014 + rnd() * .03) mix(out, drip(sr, rnd, 520 + rnd() * 900), t * sr, Math.exp(-1.8 * t))
    return out
  },
  groan: (sr, n, rnd, {take}) => creak(sr, n, rnd, {from: 16 + take * 6, to: 62 + take * 18, body: [179, 434, 953], seconds: n / sr}),
  snap(sr, n, rnd) {
    const out = struck(sr, n, 178, [[1, .7, 33], [9.8, .5, 90]])
    for (const [at, level] of [[0, 1], [.023, .61], [.058, .42]]) burst(sr, n, rnd, {at, level, decay: 190, high: 500, out})
    return burst(sr, n, rnd, {level: .5, decay: 18, low: 2400, out})
  },
  beam(sr, n, rnd) {
    const out = struck(sr, n, 58, [[1, .65, 5.6], [2.42, .4, 6.4], [3.9, .2, 12]], {bend: 1.1, bendRate: 15})
    return burst(sr, n, rnd, {level: .8, decay: 12, low: 700, out})
  },
  plank: (sr, n, rnd) => board(sr, n, rnd, 216, {decay: .7}),
  coupling(sr, n, rnd) {
    const out = metal(sr, n, rnd, 410, {level: .8, decay: .5})
    metal(sr, n, rnd, 366, {at: .13, level: .7, decay: .4, out})
    return struck(sr, n, 92, [[1, .5, 11]], {out})
  },
  breath(sr, n, rnd) {
    const out = new Float32Array(n), lp = lowpass(sr, 1500), r = resonator(sr, 640, 1.4)
    for (let i = 0; i < n; i++) { const u = i / n; out[i] = (r(rnd() * 2 - 1) + .4 * lp(rnd() * 2 - 1)) * Math.min(1, u * 9) * (1 - u) ** 1.6 }
    return out
  }
}
export const thing = (sr, n, rnd, spec) => finish([recipes[spec.name](sr, n, rnd, {take: 0, ...spec})], sr)

// [heel, sole cutoff, ring, ring decay, wetness]
export const grounds = {
  lane: [174, 1900, 680, 60], market: [210, 3200, 1030, 66], copper: [269, 2400, 1560, 15], quay: [133, 1200, 390, 40],
  stage: [109, 1600, 298, 34], glass: [194, 1580, 464, 46], rail: [237, 3100, 1320, 16], ferry: [119, 960, 354, 38],
  salt: [161, 4600, 748, 70, .42], rain: [222, 2800, 891, 70, .5], rope: [149, 810, 513, 52]
}

function drip(sr, rnd, f) {
  const n = Math.round(sr * .08), out = new Float32Array(n)
  let a = 0
  for (let i = 0; i < n; i++) { const t = i / sr; a += TAU * f * (1 + 4 * t) / sr; out[i] = Math.sin(a) * Math.exp(-t * 60) * Math.min(1, t * 1200, (n - i) / 40) }
  return out
}

// --- Seven airs, one side of the street at a time -------------------------
const airs = {
  // Canal under the lane, a fountain somewhere, the town breathing.
  moon(sr, n, rnd, side) {
    const out = new Float32Array(n), low = lowpass(sr, 360), mid = highpass(sr, 900), lp = lowpass(sr, 2600)
    for (let i = 0; i < n; i++) {
      const t = i / sr, lap = .55 + .45 * Math.sin(TAU * .37 * t + side) * Math.sin(TAU * .11 * t + 1)
      out[i] = low(rnd() * 2 - 1) * lap * 1.5 + mid(lp(rnd() * 2 - 1)) * .055
    }
    for (let i = 0; i < 70; i++) mix(out, drip(sr, rnd, 900 + rnd() * 1500), rnd() * (n - sr * .1), .006 + rnd() * .022)
    return out
  },
  // Wind finding the edges of a thousand panes.
  glass(sr, n, rnd, side) {
    const out = new Float32Array(n), wind = lowpass(sr, 900)
    const panes = [587.3, 880, 1174.7, 1318.5, 1760].map(f => resonator(sr, f * (1 + side * .002), 70))
    for (let i = 0; i < n; i++) {
      const t = i / sr, x = rnd() * 2 - 1
      let y = wind(x) * .5 * (.6 + .4 * Math.sin(TAU * .21 * t + side))
      for (let j = 0; j < 5; j++) y += panes[j](x) * .9 * Math.max(0, Math.sin(TAU * (.07 + j * .031) * t + j * 1.7 + side)) ** 2
      out[i] = y
    }
    return out
  },
  // Yard transformers and a far engine on the idle.
  rail(sr, n, rnd, side) {
    const out = new Float32Array(n), low = lowpass(sr, 130), lp = lowpass(sr, 1400)
    for (let i = 0; i < n; i++) {
      const t = i / sr, hum = Math.sin(TAU * 100 * t) * .05 + Math.sin(TAU * 200 * t + side) * .06 + Math.sin(TAU * 300 * t) * .028
      const idle = .6 + .4 * Math.max(0, Math.sin(TAU * 2.9 * t)) ** 3
      out[i] = hum * (.8 + .2 * Math.sin(TAU * .3 * t)) + low(rnd() * 2 - 1) * 2 * idle + lp(rnd() * 2 - 1) * .05
    }
    for (let i = 0; i < 4; i++) mix(out, metal(sr, sr >> 1, rnd, 520 + rnd() * 500, {decay: .5}), rnd() * (n - sr * .6), .03 + rnd() * .03)
    return out
  },
  // Deep slosh against piles, rope under load.
  ferry(sr, n, rnd, side) {
    const out = new Float32Array(n), deep = lowpass(sr, 240), foam = lowpass(sr, 1700), hp = highpass(sr, 600)
    for (let i = 0; i < n; i++) {
      const w = Math.max(0, Math.sin(TAU * .23 * i / sr + side * .5)) ** 2
      out[i] = deep(rnd() * 2 - 1) * (.5 + 2 * w) + hp(foam(rnd() * 2 - 1)) * .3 * w
    }
    for (let i = 0; i < 3; i++) mix(out, creak(sr, Math.round(sr * .9), rnd, {from: 9, to: 24, body: [160, 390, 720], seconds: .9}), rnd() * (n - sr), .05)
    return out
  },
  // Nothing between here and the sea.
  salt(sr, n, rnd, side) {
    const out = new Float32Array(n), a = lowpass(sr, 520), b = highpass(sr, 1800), p = [73.4, 110, 146.8].map(f => resonator(sr, f, 40))
    for (let i = 0; i < n; i++) {
      const t = i / sr, gust = .45 + .55 * (.5 + .5 * Math.sin(TAU * .12 * t + side) * Math.sin(TAU * .31 * t)), x = rnd() * 2 - 1
      out[i] = a(x) * 1.1 * gust + b(x) * .07 * gust * gust + (p[0](x) + p[1](x) + p[2](x)) * .8 * gust
    }
    return out
  },
  // Rain on stretched cloth, gutters underneath.
  rain(sr, n, rnd) {
    const out = new Float32Array(n), hp = highpass(sr, 700), lp = lowpass(sr, 5200)
    for (let i = 0; i < n; i++) out[i] = hp(lp(rnd() * 2 - 1)) * .09
    for (let t = 0; t < n - 900; t += -Math.log(1 - rnd()) * sr / 95) {
      const m = 260 + rnd() * 420 | 0, level = .05 + rnd() ** 3 * .42, f = 600 + rnd() * 1900, at = t | 0
      for (let i = 0; i < m && at + i < n; i++) out[at + i] += level * Math.exp(-i / m * 6) * (Math.sin(TAU * f * i / sr) * .5 + (rnd() - .5))
    }
    for (let i = 0; i < 26; i++) mix(out, drip(sr, rnd, 500 + rnd() * 700), rnd() * (n - sr * .1), .05 + rnd() * .09)
    return out
  },
  // The long wheel turning, once every 1.6 seconds.
  rope(sr, n, rnd, side) {
    const out = new Float32Array(n), whir = resonator(sr, 310, 3), low = lowpass(sr, 420)
    for (let i = 0; i < n; i++) {
      const turn = .5 + .5 * Math.sin(TAU * i / sr / 1.6 + side * .4), x = rnd() * 2 - 1
      out[i] = whir(x) * (.12 + .25 * turn) + low(x) * .34
    }
    for (let t = .2; t < n / sr - .7; t += 1.6) {
      mix(out, creak(sr, Math.round(sr * .5), rnd, {from: 12, to: 27, body: [260, 570, 1120], seconds: .42}), t * sr, .11)
      mix(out, board(sr, sr >> 2, rnd, 330, {decay: 1.6}), (t + .8) * sr, .07)
    }
    return out
  }
}
export const air = (sr, n, rnd, {name}) => seamless([0, 1].map(side => airs[name](sr, n, rnd, side * 1.9)), sr, .8)
export const crowdAir = (sr, n, rnd, {people}) => seamless(murmur(sr, n, rnd, {people}), sr, .8)

// The facing walls of a narrow street: a few early slaps, then a soft tail.
export function room(sr, n, rnd) {
  return [0, 1].map(side => {
    const out = new Float32Array(n), lp = lowpass(sr, 4200), dark = lowpass(sr, 1700), hp = highpass(sr, 170)
    for (let i = 0; i < n; i++) {
      const t = i / sr, x = rnd() * 2 - 1, u = Math.min(1, t * 2.2)
      out[i] = hp(lp(x) * (1 - u) + dark(x) * 1.6 * u) * Math.exp(-t * 5.6) * Math.min(1, t * 26) * .5
    }
    for (const [at, level] of side ? [[.013, .8], [.029, .5], [.047, .34], [.071, .2]] : [[.017, .78], [.024, .42], [.053, .36], [.079, .22]]) {
      const i = Math.round(at * sr)
      out[i] += level; out[i + 1] += level * .5; out[i + 2] += level * .2
    }
    let sum = 0
    for (const x of out) sum += x * x
    const g = 1 / Math.sqrt(sum)
    for (let i = 0; i < n; i++) out[i] *= g * Math.min(1, (n - i) / (sr * .1))
    return out
  })
}
