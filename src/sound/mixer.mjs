// The desk. Music, street and the player's own drum each have a fader, one
// short street echo is shared, and a limiter and a soft ceiling end the chain.
import {clamp} from './dsp.mjs'

// Measured loudness of the finished patches differs, so each one gets a trim.
const trim = {
  bass: .62, slap: .4, brass: .25, roar: .24, mute: .24, reeds: .2, pad: .17, oh: .17, ah: .15, mm: .24,
  glass: .24, pencil: .4, oboe: .17
}
export const pitched = new Set(Object.keys(trim))
// [level, pan, echo]
const strips = {
  drums: [1, 0, .1], bass: [1, -.05, .03], brass: [1, -.2, .2], keys: [1, .24, .14], crowd: [1, 0, .2], clerk: [1, 0, .24], sting: [1, 0, .24]
}

export function createMixer(ctx, destination, bank) {
  const gain = (out, value = 1) => { const g = ctx.createGain(); g.gain.value = value; if (out) g.connect(out); return g }
  const filter = (out, type, f, q = .5) => {
    const b = ctx.createBiquadFilter()
    b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(out)
    return b
  }
  // --- End of the chain
  const fade = gain(destination, 0)
  const ceiling = ctx.createWaveShaper()
  // Straight to .6, then bends so nothing leaves above .88.
  ceiling.curve = Float32Array.from({length: 4097}, (_, i) => {
    const x = (i / 2048 - 1) * 2, a = Math.abs(x)
    return Math.sign(x) * (a < .6 ? a : .6 + .28 * Math.tanh((a - .6) / .28))
  })
  ceiling.connect(fade)
  const into = gain(ceiling, .5) // the curve spans -2..2
  const limiter = ctx.createDynamicsCompressor()
  limiter.threshold.value = -11; limiter.knee.value = 8; limiter.ratio.value = 9
  limiter.attack.value = .004; limiter.release.value = .16
  // Undo the make-up gain the browser adds on its own.
  limiter.connect(gain(into, .62))
  const sum = filter(limiter, 'highpass', 34, .7)

  const musicFader = gain(sum), streetFader = gain(sum), drumFader = gain(into)
  const room = ctx.createConvolver()
  room.normalize = false
  const echo = gain(sum, .34)
  room.connect(echo)
  const musicEcho = gain(room), streetEcho = gain(room), drumEcho = gain(room, .2)
  const music = filter(musicFader, 'lowpass', 19000, .3)
  const musicEchoTone = filter(musicEcho, 'lowpass', 19000, .3)
  const duck = gain(music), duckEcho = gain(musicEchoTone)
  const street = gain(streetFader), far = filter(streetFader, 'lowpass', 1700, .4)
  street.connect(gain(streetEcho, .22)); far.connect(gain(streetEcho, .8))
  const drum = gain(drumFader); drum.connect(drumEcho)

  const desk = {}
  for (const [name, [level, pan, send]] of Object.entries(strips)) {
    const p = ctx.createStereoPanner(); p.pan.value = pan; p.connect(duck)
    const s = gain(duckEcho, send)
    const tone = filter(p, 'lowpass', 18000, .4)
    tone.connect(s)
    desk[name] = {in: gain(tone, level), gain: null, pan: p.pan, tone: tone.frequency, send: s.gain, home: pan, base: level, dry: send, level: 1}
    desk[name].gain = desk[name].in.gain
  }

  desk.street = {in: street}

  const live = new Set()
  let busy = 0
  // An echo has to be at the desk's own rate.
  function roomReady() {
    const from = bank.get('room')
    if (room.buffer || !from) return
    const ratio = from.sampleRate / ctx.sampleRate, to = ctx.createBuffer(2, Math.floor(from.length / ratio) - 1, ctx.sampleRate)
    for (let c = 0; c < 2; c++) {
      const x = from.getChannelData(c), y = to.getChannelData(c)
      for (let i = 0; i < y.length; i++) { const p = i * ratio, j = p | 0; y[i] = (x[j] + (x[j + 1] - x[j]) * (p - j)) * Math.sqrt(ratio) }
    }
    room.buffer = to
  }

  // A sound already in the air is stopped by its handle; one not yet started
  // simply never happens.
  function start(buffer, out, time, {rate = 1, level = 1, pan, offset = 0, loop = false, hold, release = .04, bend} = {}) {
    if (!buffer) return null
    // Beyond this many voices nobody can tell one is missing.
    if (busy > 88 && level < .3 && !loop) return null
    const src = ctx.createBufferSource(), g = ctx.createGain()
    src.buffer = buffer
    src.playbackRate.value = rate
    src.loop = loop
    const now = Math.max(time, ctx.currentTime)
    g.gain.setValueAtTime(level, now)
    let end = loop ? Infinity : now + (buffer.duration - offset) / rate
    if (hold !== undefined && now + hold < end) {
      g.gain.setValueAtTime(level, now + hold)
      g.gain.setTargetAtTime(0, now + hold, release)
      end = Math.min(end, now + hold + release * 7)
    }
    if (bend) {
      src.detune.setValueAtTime(bend.from ?? 0, now)
      src.detune.linearRampToValueAtTime(bend.via ?? 0, now + (bend.at ?? .04))
      if (bend.to) { src.detune.setValueAtTime(bend.via ?? 0, now + bend.later); src.detune.linearRampToValueAtTime(bend.to, now + bend.later + .16) }
    }
    src.connect(g)
    let tail = g
    if (pan) { tail = ctx.createStereoPanner(); tail.pan.value = clamp(pan, -1, 1); g.connect(tail) }
    for (const o of Array.isArray(out) ? out : [out]) tail.connect(o)
    src.start(now, offset)
    if (end < Infinity) src.stop(end + .005)
    const voice = {src, g, time: now, end}
    live.add(voice); busy++
    src.onended = () => { live.delete(voice); busy--; src.disconnect(); tail.disconnect() }
    return voice
  }
  function cut(voice, at = ctx.currentTime, over = .03) {
    if (!voice || voice.cut) return
    voice.cut = true
    if (voice.time >= at) { voice.src.stop(at); return }
    voice.g.gain.cancelScheduledValues(at)
    voice.g.gain.setTargetAtTime(0, at, over / 3)
    voice.src.stop(at + over * 2.5)
  }

  // Nearest built key, shifted the rest of the way.
  function key(name, want) {
    const keys = bank.family(name)
    if (!keys) return null
    let best = keys[0]
    for (const k of keys) if (Math.abs(k - want) < Math.abs(best - want)) best = k
    return {buffer: bank.get(name + '-' + best), rate: 2 ** ((want - best) / 12)}
  }
  const last = {}
  function take(name) {
    const whole = bank.get(name)
    if (whole) return whole
    const list = bank.family(name)
    if (!list) return null
    let i = Math.random() * list.length | 0
    if (list.length > 1 && list[i] === last[name]) i = (i + 1) % list.length
    last[name] = list[i]
    return bank.get(name + '-' + list[i])
  }

  // One note or stroke of the band.
  function note(strip, name, time, level, {key: want, seconds, art, rate = 1, pan} = {}) {
    const out = desk[strip]?.in ?? desk.sting.in
    if (want === undefined) return start(take(name), out, time, {rate, level, pan})
    const found = key(name, want)
    if (!found) return null
    const choir = name === 'oh' || name === 'ah' || name === 'mm' || name === 'pad' || name === 'glass'
    const release = choir ? .11 : name === 'bass' || name === 'slap' ? .03 : seconds > .5 ? .05 : .022
    const bend = art === 'lift' ? {from: -190, at: .075} : art === 'fall' && seconds > .3 ? {to: -240, later: Math.max(.05, seconds - .1)} : undefined
    return start(found.buffer, out, time, {rate: found.rate * rate, level: level * trim[name], pan, hold: seconds, release, bend})
  }

  const ramp = (param, value, at = ctx.currentTime, over = .05) => param.setTargetAtTime(value, at, over)
  let dip = 1
  return {
    ctx, desk, note, start, cut, take, key, live, roomReady,
    buses: {street, far, drum},
    ramp,
    // Music steps back for `seconds`, then returns. The deepest request wins.
    duck(depth, seconds, at = ctx.currentTime, attack = .012, release = .13) {
      for (const g of [duck.gain, duckEcho.gain]) {
        g.cancelScheduledValues(at)
        g.setTargetAtTime(depth, at, attack)
        g.setTargetAtTime(dip, at + seconds, release)
      }
    },
    floor(value, over = .2) { dip = value; for (const g of [duck.gain, duckEcho.gain]) { g.cancelScheduledValues(ctx.currentTime); ramp(g, value, undefined, over) } },
    tone(hz, over = .1, at = ctx.currentTime) { for (const f of [music.frequency, musicEchoTone.frequency]) ramp(f, hz, at, over) },
    faders({music: m, street: s}) {
      const now = ctx.currentTime, curve = v => v * v
      ramp(musicFader.gain, curve(m), now, .03); ramp(musicEcho.gain, curve(m), now, .03)
      ramp(streetFader.gain, curve(s), now, .03); ramp(streetEcho.gain, curve(s), now, .03)
      // The drum is the player's hand. It follows whichever fader is higher.
      ramp(drumFader.gain, curve(Math.max(m, s)), now, .03)
    },
    open(over = .012) { ramp(fade.gain, 1, ctx.currentTime, over) },
    close(over = .012) {
      const now = ctx.currentTime
      fade.gain.cancelScheduledValues(now)
      ramp(fade.gain, 0, now, over)
    },
    silence(at = ctx.currentTime) { for (const v of [...live]) cut(v, at) },
    get voices() { return busy }
  }
}
