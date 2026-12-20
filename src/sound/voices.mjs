// Wordless street voices. A buzzing source runs through three moving mouth
// shapes, so nobody ever says a word and everybody sounds like somebody.
import {TAU, contour, finish, mix, lowpass} from './dsp.mjs'

const mouth = {
  a: [760, 1180, 2550], o: [480, 820, 2500], u: [320, 760, 2300], e: [520, 1780, 2500],
  i: [300, 2200, 3000], x: [500, 1450, 2500], m: [250, 950, 2200]
}
// shape: [[time, vowel, voice level, breath level], ...]
function speak(sr, seconds, rnd, {pitch, shape, size = 1, rough = .02, vibrato = 0}) {
  const n = Math.round(sr * seconds), out = new Float32Array(n)
  const f0 = contour(pitch), voiced = contour(shape.map(s => [s[0], s[2]])), airy = contour(shape.map(s => [s[0], s[3]]))
  const formants = [0, 1, 2].map(j => contour(shape.map(s => [s[0], mouth[s[1]][j] * size])))
  const bands = [[90, 1], [120, .58], [190, .3]].map(([width, level]) => ({width, level, a: 0, b: 0, g: 0, y1: 0, y2: 0}))
  const soft = lowpass(sr, 3800), hiss = lowpass(sr, 6200)
  let phase = rnd(), jitter = 0, last = 0
  for (let i = 0; i < n; i++) {
    const t = i / sr
    if ((i & 31) === 0) {
      jitter += .3 * ((rnd() - .5) * rough * 6 - jitter)
      bands.forEach((b, j) => {
        const f = Math.min(sr * .45, formants[j](t)), r = Math.exp(-Math.PI * b.width * size / sr)
        b.a = 2 * r * Math.cos(TAU * f / sr); b.b = -r * r; b.g = (1 - r) * 2.2 * Math.sqrt(1 + f / 900)
      })
    }
    const f = f0(t) * (1 + jitter + vibrato * Math.sin(TAU * 5.4 * t))
    phase = (phase + f / sr) % 1
    // Smooth opening, sharp closing of the folds.
    const open = phase < .62 ? Math.sin(Math.PI * phase / .62) ** 2 * (phase / .62) : 0
    const pulse = (open - last) * 6; last = open
    const x = soft(pulse) * voiced(t) * 3 + hiss(rnd() * 2 - 1) * airy(t) * (.35 + .65 * open)
    let y = 0
    for (const b of bands) {
      const v = b.g * x + b.a * b.y1 + b.b * b.y2
      b.y2 = b.y1; b.y1 = v
      y += v * b.level
    }
    out[i] = y
  }
  return out
}

const person = rnd => {
  const kind = rnd()
  return kind < .42 ? {size: 1.14 + rnd() * .1, base: 205 + rnd() * 60} : kind < .85 ? {size: .96 + rnd() * .08, base: 108 + rnd() * 42} : {size: 1.28 + rnd() * .1, base: 290 + rnd() * 60}
}
const scale = (points, base) => points.map(([t, r]) => [t, r * base])

// One utterance for any size and register of person.
const lines = {
  hey: (rnd, p) => ({seconds: .42, size: p.size, rough: .03,
    pitch: scale([[0, 1.25], [.06, 1.55], [.17, 1.42], [.4, .98]], p.base),
    shape: [[0, 'e', 0, 1.1], [.028, 'e', 1, .5], [.15, 'e', 1, .2], [.28, 'i', .6, .2], [.4, 'i', 0, .1]]}),
  ooh: (rnd, p) => ({seconds: .8, size: p.size, vibrato: .006,
    pitch: scale([[0, 1.02], [.22, 1.5], [.48, 1.6], [.8, 1.12]], p.base),
    shape: [[0, 'u', 0, .5], [.09, 'u', .8, .25], [.45, 'o', .9, .25], [.8, 'u', 0, .2]]}),
  yeah: (rnd, p) => ({seconds: .7, size: p.size, rough: .035,
    pitch: scale([[0, 1.15], [.1, 1.7], [.35, 1.62], [.7, 1.05]], p.base),
    shape: [[0, 'i', 0, .3], [.05, 'i', .9, .2], [.16, 'e', 1, .2], [.42, 'a', .9, .3], [.7, 'a', 0, .2]]}),
  aww: (rnd, p) => ({seconds: 1.05, size: p.size,
    pitch: scale([[0, 1.22], [.2, 1.26], [.6, .98], [1.05, .78]], p.base),
    shape: [[0, 'a', 0, .4], [.12, 'a', .8, .3], [.5, 'o', .7, .4], [1.05, 'u', 0, .4]]}),
  mumble: (rnd, p) => {
    const up = rnd() < .5
    return {seconds: .62, size: p.size,
      pitch: scale([[0, .92], [.15, .98], [.3, .86], [.4, up ? 1.05 : .9], [.6, up ? 1.32 : .74]], p.base),
      shape: [[0, 'm', 0, .1], [.06, 'm', .8, .1], [.2, 'x', .55, .2], [.3, 'm', .3, .1], [.4, rnd() < .5 ? 'o' : 'x', .7, .2], [.62, 'm', 0, .1]]}
  },
  yawn: (rnd, p) => ({seconds: 1.35, size: p.size * .97,
    pitch: scale([[0, 1], [.35, 1.42], [.75, 1.25], [1.35, .7]], p.base),
    shape: [[0, 'x', 0, .5], [.25, 'a', .35, .9], [.6, 'a', .7, .7], [1, 'o', .4, .6], [1.35, 'm', 0, .2]]}),
  gasp: (rnd, p) => ({seconds: .32, size: p.size, pitch: scale([[0, 1.5], [.3, 1.9]], p.base),
    shape: [[0, 'a', 0, 0], [.04, 'a', .07, 1.5], [.17, 'x', .12, 1.1], [.32, 'x', 0, 0]]}),
  sigh: (rnd, p) => ({seconds: .85, size: p.size, pitch: scale([[0, 1.1], [.2, 1.12], [.85, .7]], p.base),
    shape: [[0, 'a', 0, .2], [.1, 'a', .3, 1.1], [.4, 'x', .12, .9], [.85, 'u', 0, 0]]}),
  laugh: (rnd, p) => {
    const shape = [[0, 'a', 0, .6]]
    for (let i = 0; i < 4; i++) shape.push([.03 + i * .145, 'a', 1 - i * .18, .3], [.085 + i * .145, 'x', .12, .9], [.13 + i * .145, 'x', 0, .9])
    return {seconds: .66, size: p.size, shape, pitch: scale([[0, 1.5], [.06, 1.62], [.2, 1.45], [.35, 1.32], [.66, 1.05]], p.base)}
  },
  grumble: (rnd, p) => ({seconds: .8, size: p.size * .94, rough: .07,
    pitch: scale([[0, .84], [.2, .94], [.35, .74], [.55, .86], [.8, .62]], p.base),
    shape: [[0, 'm', 0, .1], [.07, 'o', .8, .2], [.22, 'x', .5, .3], [.3, 'm', .25, .1], [.42, 'a', .8, .2], [.58, 'm', .3, .1], [.66, 'u', .6, .2], [.8, 'm', 0, 0]]}),
  argue: (rnd, p) => {
    const shape = [[0, 'm', 0, .2]], pitch = [[0, 1.05]], set = 'aoexiaeo'
    let t = .02
    for (let i = 0; i < 6; i++) {
      const length = .085 + rnd() * .075, stress = i === 1 || i === 4
      shape.push([t + .018, set[rnd() * 8 | 0], stress ? 1.1 : .7, .25], [t + length * .7, set[rnd() * 8 | 0], stress ? .9 : .5, .2], [t + length, 'x', .06, .7])
      pitch.push([t + .03, (stress ? 1.55 : 1.12) + rnd() * .15], [t + length, .95 + rnd() * .15])
      t += length + .012
    }
    shape.push([t + .04, 'x', 0, 0]); pitch.push([t + .04, .8])
    return {seconds: t + .05, size: p.size, rough: .045, shape, pitch: scale(pitch, p.base)}
  },
  hum: () => ({seconds: 1.7, size: .93, vibrato: .009, rough: .008, pitch: [[0, 138], [.08, 146.8], [1.7, 146.8]],
    shape: [[0, 'm', 0, .06], [.1, 'm', 1, .06], [1.2, 'u', .85, .07], [1.7, 'm', 0, .03]]}),
  snore: () => ({seconds: 1.5, size: .9, rough: .25, pitch: [[0, 46], [.6, 62], [.8, 50], [1.5, 40]],
    shape: [[0, 'x', 0, .2], [.5, 'x', .7, .9], [.72, 'm', .1, .2], [.9, 'u', .05, .7], [1.5, 'u', 0, .1]]}),
  meow: () => ({seconds: .62, size: 1.55, rough: .02, pitch: [[0, 520], [.14, 790], [.34, 730], [.62, 430]],
    shape: [[0, 'm', 0, .1], [.06, 'i', .8, .1], [.2, 'e', 1, .1], [.36, 'a', .9, .2], [.62, 'u', 0, .1]]})
}
// size and base pin down one particular speaker.
export function voice(sr, n, rnd, {line, size, base}) {
  const p = size ? {size, base} : person(rnd)
  const spec = lines[line](rnd, p), out = new Float32Array(n)
  mix(out, speak(sr, spec.seconds, rnd, spec))
  return finish([out], sr, {tail: .03})
}

function crowd(sr, n, rnd, people, pick, when) {
  const pair = [new Float32Array(n), new Float32Array(n)]
  for (let i = 0; i < people; i++) {
    const spec = lines[pick(i)](rnd, person(rnd)), take = speak(sr, spec.seconds, rnd, spec)
    let top = 1e-6
    for (const x of take) top = Math.max(top, Math.abs(x))
    const pan = (i + rnd() * .9) / people, level = (.4 + rnd() * .6) / top, at = when(take.length)
    mix(pair[0], take, at, level * Math.cos(pan * 1.57)); mix(pair[1], take, at + 9, level * Math.sin(pan * 1.57))
  }
  return pair
}
// Many people reacting together, each with their own body and reflexes.
export const gang = (sr, n, rnd, {line, people, spread}) =>
  finish(crowd(sr, n, rnd, people, () => line, () => Math.abs(rnd() + rnd() - 1) * spread * sr), sr, {tail: .06})
// A street of people talking among themselves.
export const murmur = (sr, n, rnd, {people}) =>
  crowd(sr, n, rnd, people, i => ['argue', 'mumble', 'argue', 'argue', 'laugh', 'argue', 'ooh'][i % 7], length => rnd() * Math.max(1, n - length))
