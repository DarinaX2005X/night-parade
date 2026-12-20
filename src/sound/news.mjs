// What happened, told in music. Each piece of news waits for the beat it
// belongs on, and the first breath of it is heard straight away.
import {chordAt, nearest} from './score.mjs'

const kinds = ['bass', 'brass', 'keys'], voiceOf = {bass: 'slap', brass: 'roar', keys: 'reeds'}

export function createNews(band) {
  const {s, desk, street, clock, put, sing, line, nowBeat} = band
  const duck = (depth, beats, at, attack = .03, release = .2) => desk.duck(depth, beats * clock.spb, clock.timeAt(at), attack, release)
  const many = n => s.people > n

  // Short news from the band, in whatever voices are there to play it.
  // Notes are [beat, key, beats, accent].
  function fanfare(notes, {at = 1, level = 1, depth = .55, beats = 2} = {}) {
    const base = line(at)
    for (const [b, key, len, v = 1] of notes) {
      const l = level * v
      if (s.has.brass) {
        put(base + b, 'sting', 'roar', l * .9, {key, beats: len, pan: -.15})
        put(base + b, 'sting', 'brass', l * .5, {key: key - 5, beats: len, pan: .3})
      }
      if (s.has.keys || !s.has.brass) put(base + b, 'sting', 'reeds', l * .8, {key: s.has.brass ? key - 12 : key, beats: len, pan: .22})
      if (s.has.bass && b % 1 === 0) put(base + b, 'sting', 'slap', l, {key: nearest(38 + (key % 12), chordAt(Math.floor(base / 4))), beats: len})
      put(base + b, 'drums', 'tomHigh', l * .4, {rate: 2 ** ((key - 69) / 12)})
    }
    duck(depth, beats, base)
    return base
  }

  const told = {
    // The drum normally sounds from hit(). This covers a ring nobody drummed.
    ring(e) { if (band.fresh()) band.hit(e) },
    wake(e) { street.wake(e) },
    lamp(e) { street.lamp(e, chordAt(Math.floor(nowBeat() / 4)).palette[Math.random() * 8 | 0] + 12) },

    join(e) {
      if (!kinds.includes(e.kind)) return street.fan(e)
      s.has[e.kind] = true
      if (s.stage) return
      // A breath and a run up into the next bar, then the bar is theirs.
      const bar = Math.ceil(Math.max(band.next, nowBeat() * 4 + 3) / 16) * 4, run = {bass: [33, 35, 37], brass: [64, 67, 73], keys: [57, 61, 64]}[e.kind]
      s.solo = {kind: e.kind, from: bar * 4}
      s.dance = null
      put(nowBeat() + .05, 'sting', e.kind === 'bass' ? 'wood' : 'breath', .4, {rate: e.kind === 'bass' ? .7 : 1.2})
      run.forEach((key, j) => put(bar - (3 - j) / 4, e.kind, voiceOf[e.kind], .7 + j * .12, {key, beats: .24}))
      if (s.people) put(bar + 4, 'crowd', many(3) ? 'gang-yeah' : 'ooh', .4)
    },
    leave(e) { if (e.count) street.one(e.happy ? 'laugh' : 'gang-aww', e.happy ? .2 : .26, {delay: .25, pan: .2}) },

    // A stamp, and the song runs out through the floor for two bars.
    caught() {
      const b = nowBeat(), at = line(1)
      s.drain = b + 7
      s.cap = {tier: 0, until: Math.ceil((b + 8) / 4) * 4}
      s.alarmed = false
      s.dance = s.solo = null
      band.forget(e => e.beat < b + .1)
      street.one('stamp', .6, {pan: s.watch.pan})
      sing([[0, 'clerk', 'oboe', 57, .9, 1], [1, 'clerk', 'oboe', 56, .9, .95], [2, 'clerk', 'oboe', 51, .9, .95], [3, 'clerk', 'oboe', 50, 2.4, 1, 'fall'], [3, 'clerk', 'stamp', 0, 0, .6]], {at, group: 'office'})
      put(at + 5.5, 'crowd', 'sigh', .4)
    },

    power(e) {
      const b = nowBeat()
      if (e.kind === 'bass') {
        // The string is pulled back now and let go on the half beat. Then boots.
        const at = line(.5, .08)
        put(b + .01, 'sting', 'breath', .3, {rate: 1.6})
        for (const [d, key, v] of [[0, 26, 1.5], [0, 38, 1.2], [.5, 38, .8], [.75, 41, .8], [1, 33, 1.2]]) put(at + d, 'sting', 'slap', v, {key, beats: d ? .4 : .6})
        put(at, 'drums', 'boom', 1.1)
        put(at + 1, 'drums', 'boom', .8)
        put(at, 'sting', 'stomp', .8)
        for (let j = 0; j < 5; j++) put(at + .12 + j * .11 + (j % 2) * .03, 'street', 'shutter', .34 - j * .045, {pan: (j % 2 ? 1 : -1) * (.2 + j * .15), rate: .84 + j * .07})
        duck(.5, 1.1, at, .01)
        s.march = at + (e.solo ? 16 : 12)
      } else if (e.kind === 'brass') {
        const at = line(1), chord = chordAt(Math.floor(at / 4)), top = nearest(81, chord), mid = nearest(74, chord)
        put(b + .01, 'sting', 'breath', .4, {rate: 1.5})
        for (const [d, key, len] of [[0, mid, .22], [.25, mid, .22], [.5, top, 1.9]]) {
          put(at + d, 'sting', 'roar', 1.25, {key, beats: len, art: len > 1 ? 'lift' : undefined})
          put(at + d, 'sting', 'roar', .6, {key: nearest(key - 5, chord), beats: len, pan: -.35})
        }
        // High windows hand it back from both sides.
        for (const [d, key, pan, v] of [[1.5, top, .85, .42], [2.25, top, -.85, .32], [3, mid, .6, .24]]) put(at + d, 'street', 'mute', v, {key, beats: .6, pan})
        put(at + 2.5, 'street', 'ooh', .3, {pan: -.7})
        put(at + 3.1, 'street', 'ooh', .24, {pan: .75, rate: 1.15})
        if (s.people) put(at + 2.5, 'crowd', many(3) ? 'gang-hey' : 'hey', .5)
        duck(.34, 2.2, at, .03, .3)
      } else if (e.kind === 'keys' && !s.stage) {
        // The bellows open now. Three starts on the next beat still unwritten.
        const from = Math.ceil(Math.max(band.next, b * 4 + 1) / 4) * 4, run = [57, 60, 64, 67, 69, 72, 76]
        put(b + .02, 'sting', 'reeds', .5, {key: 57, beats: (from / 4 - b) * .9})
        for (let j = 0, at = Math.ceil(b * 4 + .4) / 4; at < from / 4 - .01; j++, at += .25) put(at, 'sting', 'reeds', .6, {key: run[Math.min(6, j)], beats: .26})
        s.dance = {from, to: from + (e.solo ? 48 : 36)}
        s.solo = null
      }
    },

    // A corner reaches its ending: glad, wry or quiet.
    scene(e) {
      const {mood, pan} = street.scene(e, s.state.scenes)
      if (mood === 'wry') {
        const base = sing([[0, 'sting', 'mute', 69, .4, .8], [.5, 'sting', 'mute', 68, .4, .75], [1, 'sting', 'mute', 67, .4, .75], [1.5, 'sting', 'mute', 66, 1.2, .85, 'fall'],
          [2.5, 'drums', 'wood', 0, 0, .4], [2.75, 'drums', 'tomLow', 0, 0, .5]], {pan})
        if (s.people) put(base + 2.4, 'crowd', 'laugh', .4, {pan: .3})
        duck(.6, 2.6, base)
      } else if (mood === 'quiet') {
        const base = sing([[0, 'sting', 'glass', 77, 2, .8], [.5, 'sting', 'glass', 81, 2, .7], [1, 'sting', 'glass', 84, 3, .75], [1, 'crowd', 'mm', 65, 2.6, .7], [1, 'crowd', 'mm', 69, 2.6, .6], [1, 'bass', 'bass', 41, 2.4, .8]], {pan})
        duck(.4, 3.4, base, .05, .4)
      } else if (mood === 'glad') {
        const base = fanfare([[0, 72, .22, .8], [.25, 74, .22, .8], [.5, 77, .45, .95], [1, 76, .22, .8], [1.25, 77, .22, .9], [1.5, 81, 1.2, 1.05]], {level: .8, beats: 2.6})
        put(base + 1.5, 'drums', 'tambourine', .3)
        if (s.people) put(base + 1.5, 'crowd', many(8) ? 'gang-yeah' : 'laugh', .46)
      }
    },

    reward(e) { street.reward(e) },
    rank(e) {
      const base = fanfare([[0, 69, .2], [.25, 69, .2], [.5, 69, .2], [.75, 74, .9, 1.05], [1.75, 77, .4], [2.25, 76, .22], [2.5, 81, 1.8, 1.15]], {at: 2, beats: 4.4, depth: .36})
      for (let j = 0; j < 6; j++) put(base - .375 + j / 16, 'drums', 'snare', .1 + j * .04)
      put(base + 2.5, 'drums', 'crash', .34)
      put(base + 2.5, 'drums', 'boom', .8)
      for (const key of [62, 65, 69]) put(base + 2.5, 'sting', 'reeds', .4, {key, beats: 1.8})
      put(base + 2.5, 'crowd', many(3) ? 'gang-yeah' : 'ooh', .6)
      if (e.item) put(base + 4.2, 'street', 'cloth', .4)
    },
    achievement() {
      const base = fanfare([[0, 74, .2, .9], [.25, 77, .2, .9], [.5, 74, .7]], {beats: 1.2, depth: .6, level: .8})
      put(base + 1, 'crowd', many(3) ? 'gang-hey' : 'clap', .6)
      put(base + 1, 'drums', 'tambourine', .34)
      put(base + 1, 'drums', 'boom', .5)
    },
    bond({kind}) {
      if (!kinds.includes(kind)) return
      const down = kind === 'bass' ? 24 : 0, name = voiceOf[kind]
      sing([[0, kind, name, 69 - down, .4, .7], [.5, kind, name, 72 - down, .4, .75], [1, kind, name, 77 - down, 1.4, .9], [1, 'drums', 'tomHigh', 0, 0, .4], [1.5, 'drums', 'tomLow', 0, 0, .45]])
    },
    // Every window in the district on one chord.
    star({n = 1}) {
      const at = line(2)
      for (const key of [62, 65, 69, 74].slice(0, 2 + Math.min(2, n))) put(at, 'crowd', 'ah', .62, {key, beats: 3.6})
      ;[74, 77, 81, 86, 89].slice(0, 2 + n).forEach((key, j) => put(at + j * .25, 'sting', 'glass', .55, {key, beats: 2.6, pan: -.8 + j * .4}))
      for (const key of [50, 57]) put(at, 'sting', 'reeds', .4, {key, beats: 3.4})
      put(at, 'drums', 'boom', .7)
      put(at, 'drums', 'crash', .2 + .06 * n)
      if (n === 3) put(at + 2, 'crowd', 'gang-yeah', .6)
      duck(.45, 3, at, .04, .35)
    },

    set(e) {
      if (e.phase !== 'bow') { if (!s.stage) band.openStage(e); return }
      if (!s.people || !e.grade) return
      const at = s.stage ? s.stage.start + 33 : line(1)
      if (e.grade > 1) put(at, 'crowd', 'gang-yeah', .4 + .1 * e.grade)
      if (e.grade > 2) put(at + 2, 'crowd', 'applause', .5, {rate: 1.06})
    },

    // The band stops dead. The crash belongs to the timber.
    bridge(e) {
      if (e.state !== 'breaking') return
      const b = nowBeat(), now = desk.ctx.currentTime
      band.forget()
      s.dance = s.solo = null
      s.cap = {tier: 0, until: Math.ceil((b + 12) / 4) * 4}
      band.next = Math.ceil((b + 7) / 4) * 16
      for (const v of desk.live) if (v.end < Infinity && v.time > now) desk.cut(v)
      desk.duck(.02, 3.1, now, .02, .4)
      // Two wet notes from somebody's trumpet once the water has settled.
      put(b + 6.6, 'sting', 'mute', .8, {key: 62, beats: .4})
      put(b + 7.1, 'sting', 'mute', .8, {key: 61, beats: 1.2, art: 'fall'})
    },
    say(e) { street.speak(e) },
    night() {
      const at = line(4)
      put(at, 'street', 'horn', .5, {pan: -.5})
      put(at + 3, 'street', 'horn', .3, {rate: .89, pan: .4})
      ;[81, 77, 74, 69].forEach((key, j) => put(at + j, 'sting', 'glass', .5, {key, beats: 3}))
    },
    book(e) {
      street.one(e.sealed ? 'wax' : 'pen', .5)
      if (!e.sealed) street.one('wood', .2, {delay: .5, rate: 1.3})
    },
    equip() { street.one('cloth', .34) }
  }

  return {
    tell(e) { if (Object.hasOwn(told, e.type)) told[e.type](e) },
    // A beam has found the drum: the office tune jumps a half step and points.
    seen(pan) { sing([[0, 'clerk', 'oboe', 57, .3, .8], [.25, 'clerk', 'oboe', 58, .3, .85], [.5, 'clerk', 'oboe', 63, 1.1, .95]], {pan}) },
    // They lost you. Breath out, the lid comes off, the band lands in the sun.
    missed() {
      street.one('breath', .34)
      street.one('sigh', .2, {pan: .3, delay: .12})
      const base = sing([[0, 'keys', 'reeds', 60, .22, .5], [.25, 'keys', 'reeds', 64, .22, .5], [.5, 'keys', 'reeds', 67, .4, .55],
        ...[65, 69, 72].map(key => [1, 'keys', 'reeds', key, 1.6, .5]), [1, 'bass', 'bass', 41, 1.6, 1], [1, 'drums', 'tambourine', 0, 0, .24], [1, 'sting', 'glass', 84, 2, .5]])
      if (many(3)) put(base + 1.1, 'crowd', 'laugh', .34, {pan: -.4})
      if (many(8)) put(base + 1.4, 'crowd', 'laugh', .3, {pan: .5, rate: 1.1})
    },
  }
}
