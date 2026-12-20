// Small signal toolbox for the workshop. Pure functions, no Web Audio, so the
// same code runs in a worker, on the page and in Node.
export const TAU = Math.PI * 2
export const hz = key => 440 * 2 ** ((key - 69) / 12)
export const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x

export function random(seed) {
  let s = seed >>> 0 || 1
  const next = () => {
    s ^= s << 13; s >>>= 0
    s ^= s >>> 17
    s ^= s << 5; s >>>= 0
    return s / 4294967296
  }
  for (let i = 0; i < 8; i++) next()
  return next
}
export const hash = text => {
  let h = 2166136261
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619)
  return h >>> 0
}

// One cycle built from harmonic amplitudes. Phases are spread a little so a
// section of players does not add up to one tall spike.
const SIZE = 1024
const cycle = Float32Array.from({length: SIZE}, (_, i) => Math.sin(TAU * i / SIZE))
export function table(count, amplitude) {
  const out = new Float32Array(SIZE + 1)
  for (let k = 1; k <= count; k++) {
    const a = amplitude(k)
    if (Math.abs(a) < 1e-5) continue
    const shift = (k * k * 37) % SIZE
    for (let i = 0; i < SIZE; i++) out[i] += a * cycle[(i * k + shift) % SIZE]
  }
  out[SIZE] = out[0]
  return out
}
export function read(t, phase) {
  const x = phase * SIZE, i = x | 0
  return t[i] + (t[i + 1] - t[i]) * (x - i)
}

export function resonator(sr, f, q) {
  const r = Math.exp(-Math.PI * f / q / sr)
  const a = 2 * r * Math.cos(TAU * f / sr), b = -r * r, g = (1 - r * r) * .5
  let y1 = 0, y2 = 0, x1 = 0, x2 = 0
  return x => {
    const y = g * (x - x2) + a * y1 + b * y2
    x2 = x1; x1 = x; y2 = y1; y1 = y
    return y
  }
}
export function lowpass(sr, f) {
  let y = 0
  const a = 1 - Math.exp(-TAU * f / sr)
  return x => y += a * (x - y)
}
export function highpass(sr, f) {
  const low = lowpass(sr, f)
  return x => x - low(x)
}

// Piecewise linear contour: [[time, value], ...]
export function contour(points) {
  let i = 0
  return t => {
    while (i < points.length - 2 && t >= points[i + 1][0]) i++
    const [t0, a] = points[i], [t1, b] = points[Math.min(i + 1, points.length - 1)]
    return t1 === t0 ? b : a + (b - a) * clamp((t - t0) / (t1 - t0))
  }
}

// Struck things: [frequency ratio, level, decay per second]
export function struck(sr, n, f, modes, {bend = 0, bendRate = 60, out = new Float32Array(n)} = {}) {
  for (const [ratio, level, decay] of modes) {
    let phase = 0
    const w = TAU * f * ratio / sr, fade = Math.exp(-decay / sr), glide = Math.exp(-bendRate / sr)
    if (f * ratio > sr * .46) continue
    let a = level, b = bend
    for (let i = 0; i < n; i++) {
      out[i] += a * Math.sin(phase)
      phase += w * (1 + b)
      a *= fade; b *= glide
      if (a < 1e-5) break
    }
  }
  return out
}

// Noise with an exponential body, filtered once at each end.
export function burst(sr, n, rnd, {at = 0, level = 1, decay = 40, low = 18000, high = 20, attack = .0006, out = new Float32Array(n)} = {}) {
  const lp = lowpass(sr, low), hp = highpass(sr, high)
  const start = Math.max(0, Math.round(at * sr)), fade = Math.exp(-decay / sr)
  let a = level
  for (let i = start; i < n; i++) {
    const t = (i - start) / sr
    out[i] += a * Math.min(1, t / attack) * hp(lp(rnd() * 2 - 1))
    a *= fade
    if (a < 1e-5) break
  }
  return out
}

export function mix(out, src, at = 0, level = 1, rate = 1) {
  const start = Math.max(0, Math.round(at))
  const n = Math.min(out.length - start, Math.floor((src.length - 1) / rate))
  if (rate === 1) for (let i = 0; i < n; i++) out[start + i] += src[i] * level
  else for (let i = 0; i < n; i++) {
    const x = i * rate, j = x | 0
    out[start + i] += (src[j] + (src[j + 1] - src[j]) * (x - j)) * level
  }
  return out
}

// Fade the last few milliseconds and bring the peak to a known level.
export function finish(channels, sr, {peak = .9, tail = .012, head = 0} = {}) {
  let top = 1e-6
  for (const c of channels) {
    const n = c.length, t = Math.min(n, Math.round(tail * sr)), h = Math.round(head * sr)
    for (let i = 0; i < t; i++) c[n - 1 - i] *= i / t
    for (let i = 0; i < h; i++) c[i] *= i / h
    for (let i = 0; i < n; i++) top = Math.max(top, Math.abs(c[i]))
  }
  for (const c of channels) for (let i = 0; i < c.length; i++) c[i] *= peak / top
  return channels
}

// Fold the extra tail over the head so the join cannot be heard.
export function seamless(channels, sr, overlap, level = .1) {
  const fold = Math.round(overlap * sr)
  const out = channels.map(c => {
    const n = c.length - fold, loop = c.slice(0, n)
    for (let i = 0; i < fold; i++) {
      const u = i / fold
      loop[i] = c[i] * Math.sin(u * Math.PI / 2) + c[n + i] * Math.cos(u * Math.PI / 2)
    }
    return loop
  })
  let sum = 0
  for (const c of out) for (const x of c) sum += x * x
  const g = level / Math.sqrt(sum / out.length / out[0].length + 1e-12)
  for (const c of out) for (let i = 0; i < c.length; i++) c[i] = clamp(c[i] * g, -.98, .98)
  return out
}
