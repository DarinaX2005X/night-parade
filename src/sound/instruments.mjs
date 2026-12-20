// The band's instruments and the drums, built note by note from partials,
// plucked strings, struck skins and filtered noise. Nothing here is recorded.
import {TAU, hz, clamp, table, read, resonator, lowpass, highpass, struck, burst, mix, finish} from './dsp.mjs'

// --- Inez, trumpet --------------------------------------------------------
// Louder brass is brighter brass: the cutoff climbs with the player's breath.
function brassTables(sr, f, mute) {
  return [420, 800, 1450, 2500, 4200, 6500].map(cut =>
    table(Math.min(60, Math.floor(sr * .46 / f)), k => {
      const x = k * f
      const body = 1 / (1 + (x / cut) ** 3.4)
      if (mute) return body * (.1 + 1.5 * Math.exp(-(((x - 1650) / 420) ** 2)) + .8 * Math.exp(-(((x - 2900) / 600) ** 2)))
      return body * (1 + .9 * Math.exp(-(((x - 1250) / 520) ** 2))) * (k === 1 ? .82 : 1)
    }))
}
export function brass(sr, n, rnd, {key, force = .7, mute = false}) {
  const f = hz(key), tables = brassTables(sr, f, mute), out = new Float32Array(n)
  const breath = resonator(sr, mute ? 1700 : 1350, 1.1), air = lowpass(sr, 5200)
  let phase = rnd(), wander = 0
  const wobble = rnd() * TAU, rate = 5.1 + rnd() * .5
  for (let i = 0; i < n; i++) {
    const t = i / sr
    // The lip speaks low and settles; the upper partials arrive last.
    const speak = 1 - Math.exp(-t * 95)
    const push = Math.exp(-(((t - .045) / .034) ** 2))
    const swell = .06 * Math.min(1, t * .8)
    const bright = clamp(speak * (.28 + .56 * force) + .24 * force * push + swell, 0, .995) * 5
    const j = bright | 0, u = bright - j
    wander += .0006 * ((rnd() - .5) * 2 - wander)
    const vibrato = Math.min(1, Math.max(0, t - .26) * 2.6) * 9 * Math.sin(TAU * rate * t + wobble)
    const cents = -62 * Math.exp(-t * 48) + vibrato + wander * 130
    phase = (phase + f * (1 + cents * .000578) / sr) % 1
    const tone = read(tables[j], phase) * (1 - u) + read(tables[j + 1], phase) * u
    const level = (1 - Math.exp(-t * 130)) * (.83 + .3 * push + swell)
    out[i] = level * tone + breath(air(rnd() * 2 - 1)) * (.5 * Math.exp(-t * 60) + .035) * (mute ? 1.4 : 1)
  }
  return finish([out], sr, {tail: .25})
}

// --- Sol, accordion -------------------------------------------------------
export function reeds(sr, n, rnd, {key, soft = false}) {
  const f = hz(key), top = Math.floor(sr * .46 / f)
  const rich = table(Math.min(50, top), k => k ** -1.02 * (1 + 1.1 * Math.exp(-(((k * f - 1050) / 480) ** 2)) +
    .55 * Math.exp(-(((k * f - 2700) / 900) ** 2))) * (k & 1 ? 1 : .72) / (1 + (k * f / (soft ? 2100 : 4700)) ** 3))
  // Straight reed, a sharp partner that shimmers against it and one an octave below.
  const set = soft ? [[-3.5, 1], [4.5, .7]] : [[0, 1], [9.5, .72], [-1200, .36]]
  const voices = set.map(([cents, level]) => ({step: f * 2 ** (cents / 1200) / sr, level, phase: rnd(), lag: rnd() * .009}))
  const out = new Float32Array(n), knock = resonator(sr, 1400, 3)
  for (let i = 0; i < n; i++) {
    const t = i / sr
    const bellows = 1 + .05 * Math.sin(TAU * .7 * t + 1) + .022 * Math.sin(TAU * 4.6 * t)
    let x = 0
    for (const v of voices) {
      if (t < v.lag) continue
      const a = 1 - Math.exp(-(t - v.lag) * (soft ? 24 : 58))
      v.phase = (v.phase + v.step * (1 - .004 * Math.exp(-(t - v.lag) * 40))) % 1
      x += read(rich, v.phase) * v.level * a
    }
    out[i] = x * bellows + knock(rnd() * 2 - 1) * .34 * Math.exp(-t * 190)
  }
  return finish([out], sr, {tail: .3})
}

// --- Kai, upright bass ----------------------------------------------------
// A plucked string with a wooden body. The knock and the upper partials carry
// the line on a laptop that cannot move air below 150 Hz.
export function bass(sr, n, rnd, {key, slap = false}) {
  const f = hz(key), period = sr / f, size = Math.floor(period - .5 - .46)
  const line = new Float32Array(size), lp = lowpass(sr, slap ? 5200 : 2300)
  for (let i = 0; i < size; i++) line[i] = lp(rnd() * 2 - 1)
  const pick = Math.floor(size * .19)
  const plucked = line.map((x, i) => x - line[(i - pick + size) % size] * .86)
  // The damping filter delays by about its own mix; the allpass makes up the rest.
  const frac = Math.max(.1, period - size - .46), ap = (1 - frac) / (1 + frac)
  const loss = Math.exp(-(slap ? 2.6 : 1.75) / f), soft = .46
  const out = new Float32Array(n)
  const body = [[96, 7, .9], [184, 9, .8], [290, 11, .6], [610, 8, .34]].map(([a, q, g]) => [resonator(sr, a, q), g])
  const finger = resonator(sr, slap ? 1900 : 760, 2)
  let at = 0, previous = 0, x1 = 0, y1 = 0
  for (let i = 0; i < n; i++) {
    const t = i / sr, x = plucked[at]
    const damp = (x * (1 - soft) + previous * soft) * loss
    previous = x
    const y = ap * (damp - y1) + x1
    x1 = damp; y1 = y
    plucked[at] = y
    if (++at >= size) at = 0
    let wood = 0
    for (const [r, g] of body) wood += r(x) * g
    const s = x * .72 + wood * 2.2 + finger(rnd() * 2 - 1) * (slap ? 1.6 : .9) * Math.exp(-t * 120)
    out[i] = Math.tanh(s * 1.7) * .7
  }
  return finish([out], sr, {tail: .2})
}

// --- Clerks: pencils on ledgers and one dry reed --------------------------
export function pencil(sr, n, rnd, {key}) {
  const out = struck(sr, n, hz(key), [[1, 1, 17], [3.93, .46, 44], [9.2, .16, 90], [.5, .12, 22]])
  return finish([burst(sr, n, rnd, {level: .5, decay: 260, high: 1400, out})], sr)
}
export function oboe(sr, n, rnd, {key}) {
  const f = hz(key)
  const nasal = table(Math.min(40, Math.floor(sr * .45 / f)), k => (k & 1 ? 1 : .36) * k ** -.55 *
    (.16 + Math.exp(-(((k * f - 470) / 210) ** 2)) + .72 * Math.exp(-(((k * f - 1180) / 260) ** 2))))
  const out = new Float32Array(n), air = resonator(sr, 1200, 1)
  let phase = 0
  for (let i = 0; i < n; i++) {
    const t = i / sr
    phase = (phase + f * (1 - .018 * Math.exp(-t * 70) + .0016 * Math.sin(TAU * 4.4 * t)) / sr) % 1
    out[i] = (1 - Math.exp(-t * 120)) * read(nasal, phase) * (.8 + .2 * Math.exp(-t * 9)) + air(rnd() * 2 - 1) * .035
  }
  return finish([out], sr, {tail: .12})
}

// A wet finger round a glass. Used for lamps, stars and the tender serenade.
export function glass(sr, n, rnd, {key}) {
  const f = hz(key), out = new Float32Array(n), a = rnd() * TAU
  for (const [ratio, level, rise, fall] of [[1, 1, 13, .9], [1.0035, .5, 8, .8], [2.02, .2, 26, 1.8], [4.95, .035, 90, 5]]) {
    let phase = a * ratio
    for (let i = 0; i < n; i++) {
      const t = i / sr
      phase += TAU * f * ratio / sr
      out[i] += level * (1 - Math.exp(-t * rise)) * Math.exp(-t * fall) * Math.sin(phase)
    }
  }
  return finish([out], sr, {tail: .3, head: .004})
}

// --- Street choir ---------------------------------------------------------
// Vowels are drawn straight into the harmonics of each singer, who then
// drifts, scoops and breathes on their own.
const vowels = {
  oh: [[430, 110, 1], [790, 130, .5], [2500, 240, .05]],
  ah: [[740, 130, 1], [1180, 170, .62], [2650, 260, .14]],
  mm: [[260, 90, 1], [960, 180, .07], [2200, 260, .015]]
}
export function choir(sr, n, rnd, {key, vowel = 'oh', singers = 6}) {
  const left = new Float32Array(n), right = new Float32Array(n), f = hz(key)
  for (let s = 0; s < singers; s++) {
    const size = 1 + (rnd() - .4) * .16
    const tone = table(Math.min(50, Math.floor(sr * .45 / f)), k => {
      let a = .012
      for (const [centre, width, level] of vowels[vowel]) a += level / (1 + ((k * f - centre * size) / width) ** 2)
      return a * k ** -.45
    })
    const lag = rnd() * .07, cents = (rnd() - .5) * 17, rate = 4.6 + rnd() * 1.4, start = rnd() * TAU
    const pan = singers > 1 ? s / (singers - 1) : .5, l = Math.cos(pan * 1.35 + .11), r = Math.sin(pan * 1.35 + .11)
    const breath = resonator(sr, vowels[vowel][1][0] * size, 2.4)
    let phase = rnd(), drift = 0
    for (let i = Math.floor(lag * sr); i < n; i++) {
      const t = i / sr - lag
      if ((i & 31) === 0) drift += .02 * ((rnd() - .5) * 44 - drift)
      const c = cents + drift - 85 * Math.exp(-t * 17) + 10 * Math.min(1, t * 1.4) * Math.sin(TAU * rate * t + start)
      phase = (phase + f * (1 + c * .000578) / sr) % 1
      const x = (1 - Math.exp(-t * 15)) * (read(tone, phase) + breath(rnd() * 2 - 1) * .22)
      left[i] += x * l; right[i] += x * r
    }
  }
  return finish([left, right], sr, {tail: .4})
}

// --- Mara's drum ----------------------------------------------------------
// A deep field drum: the skin drops in pitch as the stroke lands, the shell
// answers, the gut snares rattle after it. Takes differ in strike position.
const skin = [[1, 1, 11], [1.594, .62, 16], [2.136, .4, 21], [2.296, .3, 24], [2.653, .24, 29], [3.155, .16, 35], [3.6, .1, 44]]
export function drum(sr, n, rnd, {quality, take = 0}) {
  const spot = [.06, .17, .1, .22][take % 4] + rnd() * .04
  const f = 121 * (1 + (rnd() - .5) * .018)
  const out = new Float32Array(n)
  if (quality === 'off') {
    // Too close to the hoop: wood first, a choked skin, the second stick late.
    const late = .019 + .011 * take + rnd() * .006
    for (const [at, level, pitch] of [[0, 1, 1], [late, .58, 1.09]]) {
      const part = struck(sr, n, f * 1.31 * pitch, skin.map(([r, a, d], i) => [r, a * (i ? 1 : .34), d * 3.1]), {bend: .05})
      struck(sr, n, (505 + 60 * take) * pitch, [[1, .46, 55], [2.71, .34, 78], [5.2, .14, 120]], {out: part})
      burst(sr, n, rnd, {level: .5, decay: 150, low: 5200, high: 600, out: part})
      mix(out, part, at * sr, level)
    }
    return finish([out], sr)
  }
  const perfect = quality === 'perfect', long = perfect ? .78 : 1.5
  const modes = skin.map(([r, a, d], i) => [r, a * (i === 0 ? 1.25 - spot : .42 + spot * (1 + i * .55)), d * long])
  struck(sr, n, f, modes, {bend: perfect ? .34 : .2, bendRate: 48, out})
  struck(sr, n, 318, [[1, .2, 26], [1.71, .15, 34], [2.9, .09, 52]], {out})
  // Two stages to a stroke: the tip, then the skin giving way under it.
  burst(sr, n, rnd, {level: perfect ? .95 : .55, decay: 420, low: 9500, high: 1500, out})
  burst(sr, n, rnd, {level: perfect ? .62 : .42, decay: 75, low: 2600, high: 180, out})
  const wires = burst(sr, n, rnd, {at: .004, level: perfect ? .5 : .24, decay: perfect ? 19 : 27, low: 8200, high: 1700, attack: .004})
  for (let i = 0; i < n; i++) wires[i] *= .72 + .28 * Math.sin(TAU * f * 1.5 * i / sr)
  mix(out, wires)
  for (let i = 0; i < n; i++) out[i] = Math.tanh(out[i] * (perfect ? 1.15 : .8))
  return finish([out], sr)
}
// What a perfect stroke leaves in the shell: pure pitch, tuned to the chord by rate.
export function shell(sr, n) {
  const out = struck(sr, n, 146.83, [[1, 1, 5.2], [.5, .8, 6.5], [2, .32, 9], [3, .16, 13], [4.02, .06, 20]], {bend: .05, bendRate: 30})
  for (let i = 0; i < n; i++) out[i] *= Math.min(1, i / sr * 160)
  return finish([out], sr)
}

// --- The parade's own drums -----------------------------------------------
const kit = {
  boom: (sr, n, rnd) => burst(sr, n, rnd, {level: .5, decay: 60, low: 1500, high: 90,
    out: struck(sr, n, 61, [[1, 1, 6.4], [1.59, .5, 11], [2.3, .34, 17], [3.4, .2, 24], [5.1, .12, 36]], {bend: .7, bendRate: 42})}),
  foot: (sr, n, rnd) => burst(sr, n, rnd, {level: .42, decay: 120, low: 2600, high: 200,
    out: struck(sr, n, 78, [[1, 1, 17], [2.1, .42, 28], [3.7, .2, 45]], {bend: .55, bendRate: 70})}),
  tomLow: (sr, n, rnd) => burst(sr, n, rnd, {level: .4, decay: 130, low: 4200, high: 300,
    out: struck(sr, n, 146.8, skin.map(([r, a, d]) => [r, a, d * 1.15]), {bend: .16, bendRate: 55})}),
  tomHigh: (sr, n, rnd) => burst(sr, n, rnd, {level: .45, decay: 150, low: 5600, high: 500,
    out: struck(sr, n, 220, skin.map(([r, a, d]) => [r, a, d * 1.5]), {bend: .12, bendRate: 60})}),
  snare: (sr, n, rnd) => burst(sr, n, rnd, {level: .8, decay: 21, low: 9000, high: 1300, attack: .0015,
    out: burst(sr, n, rnd, {level: .5, decay: 180, low: 5000, high: 400,
      out: struck(sr, n, 196, [[1, .7, 27], [1.6, .4, 34], [2.4, .22, 46]], {bend: .2, bendRate: 90})})}),
  ghost: (sr, n, rnd) => burst(sr, n, rnd, {level: .7, decay: 38, low: 6400, high: 1500, attack: .003,
    out: struck(sr, n, 205, [[1, .26, 38], [1.6, .16, 45]])}),
  rim: (sr, n, rnd) => burst(sr, n, rnd, {level: .5, decay: 260, low: 7800, high: 900,
    out: struck(sr, n, 742, [[1, .8, 46], [2.32, .5, 62], [4.1, .2, 95], [.46, .22, 30]])}),
  shaker: (sr, n, rnd) => {
    const out = new Float32Array(n), hp = highpass(sr, 4200), hp2 = highpass(sr, 3600)
    for (let i = 0; i < n; i++) {
      const t = i / sr
      out[i] = hp(hp2((rnd() * 2 - 1) * (rnd() < .4 ? 1 : .35))) * Math.min(1, t * 46) * Math.exp(-Math.max(0, t - .022) * 44)
    }
    return out
  },
  tambourine: (sr, n, rnd) => {
    const out = new Float32Array(n)
    for (let j = 0; j < 7; j++) {
      const part = struck(sr, n, 4600 + rnd() * 5200, [[1, .2, 24 + rnd() * 20], [1.41, .13, 34]])
      mix(out, part, (j < 4 ? rnd() * .008 : .03 + rnd() * .03) * sr, .9)
    }
    return burst(sr, n, rnd, {level: .5, decay: 34, high: 5200, attack: .002, out})
  },
  wood: (sr, n, rnd) => burst(sr, n, rnd, {level: .3, decay: 300, high: 700,
    out: struck(sr, n, 590, [[1, 1, 38], [2.76, .3, 62], [.5, .2, 30]])}),
  steel: (sr, n, rnd) => burst(sr, n, rnd, {level: .2, decay: 220, high: 2000,
    out: struck(sr, n, 587.3, [[1, .8, 8], [1.51, .55, 10], [2.74, .4, 13], [4.07, .22, 19], [5.4, .14, 28]])}),
  crash: (sr, n, rnd) => {
    const out = new Float32Array(n)
    for (let j = 0; j < 46; j++) struck(sr, n, 620 * 1.072 ** j * (1 + rnd() * .04), [[1, .05 + rnd() * .05, 2.2 + j * .11]], {out})
    return burst(sr, n, rnd, {level: .9, decay: 4.2, high: 3400, low: 13000, attack: .002, out})
  },
  ride: (sr, n, rnd) => {
    const out = new Float32Array(n)
    for (let j = 0; j < 18; j++) struck(sr, n, 2100 * 1.094 ** j * (1 + rnd() * .03), [[1, .05 + rnd() * .04, 7 + j * .5]], {out})
    return burst(sr, n, rnd, {level: .32, decay: 60, high: 5000, out})
  }
}
export const percussion = (sr, n, rnd, {name}) => finish([kit[name](sr, n, rnd)], sr)

// --- Hands and feet -------------------------------------------------------
function palm(sr, n, rnd) {
  const out = new Float32Array(n), centre = 820 + rnd() * 900
  for (let j = 0; j < 3; j++) burst(sr, n, rnd, {at: j * (.005 + rnd() * .005), level: .5 + j * .25, decay: j === 2 ? 46 : 240, low: centre * 3.4, high: centre * .55, out})
  return struck(sr, n, centre, [[1, .22, 85]], {out})
}
export const clap = (sr, n, rnd) => finish([palm(sr, n, rnd)], sr)
// People clap together, never at once. Width grows with the number of hands.
export function hands(sr, n, rnd, {people, spread}) {
  const pair = [new Float32Array(n), new Float32Array(n)]
  for (let i = 0; i < people; i++) {
    const take = palm(sr, Math.min(n, Math.round(sr * .2)), rnd)
    const pan = rnd(), at = (.004 + Math.abs(rnd() + rnd() - 1) * spread) * sr, level = .35 + rnd() * .65
    mix(pair[0], take, at, level * Math.cos(pan * 1.57)); mix(pair[1], take, at + rnd() * 12, level * Math.sin(pan * 1.57))
  }
  return finish(pair, sr)
}
export function stomp(sr, n, rnd, {people, spread}) {
  const pair = [new Float32Array(n), new Float32Array(n)]
  for (let i = 0; i < people; i++) {
    const m = Math.min(n, Math.round(sr * .24))
    const take = struck(sr, m, 70 + rnd() * 46, [[1, .8, 26], [2.7, .24, 48]], {bend: .5, bendRate: 80})
    burst(sr, m, rnd, {level: .5, decay: 70, low: 1500 + rnd() * 1600, high: 130, out: take})
    const pan = rnd(), at = Math.abs(rnd() + rnd() - 1) * spread * sr, level = .4 + rnd() * .6
    mix(pair[0], take, at, level * Math.cos(pan * 1.57)); mix(pair[1], take, at, level * Math.sin(pan * 1.57))
  }
  return finish(pair, sr)
}
export function applause(sr, n, rnd, {people}) {
  const pair = [new Float32Array(n), new Float32Array(n)], length = n / sr
  for (let p = 0; p < people; p++) {
    const pan = rnd(), level = .3 + rnd() * .7, gap = .17 + rnd() * .1
    const takes = [palm(sr, Math.round(sr * .12), rnd), palm(sr, Math.round(sr * .12), rnd)]
    const stop = length * (.5 + rnd() * .5) - .2
    for (let t = .05 + rnd() * .35, j = 0; t < stop; t += gap * (.9 + rnd() * .2), j++) {
      const fade = level * Math.min(1, (stop - t) * 1.6 + .2)
      mix(pair[0], takes[j & 1], t * sr, fade * Math.cos(pan * 1.57)); mix(pair[1], takes[j & 1], t * sr, fade * Math.sin(pan * 1.57))
    }
  }
  return finish(pair, sr, {tail: .4})
}
