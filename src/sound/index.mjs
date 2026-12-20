// Night Parade's sound: a song that knows how the walk is going, a drum that
// answers the hand at once, and a street that wakes up around both.
import {loadBank} from './loader.mjs'
import {createMixer} from './mixer.mjs'
import {createClock} from './clock.mjs'
import {createStreet} from './street.mjs'
import {createNews} from './news.mjs'
import {arrange, ladder} from './tune.mjs'
import {GATE} from './answer.mjs'
import {TEMPO, when, chordAt, nearest, entrances, street as streetChart, districtChime, waltz, office, call, floor, ending} from './score.mjs'
import {clamp} from './dsp.mjs'
import {inside, zoneAt} from '../map.mjs'

export const kinds = ['bass', 'brass', 'keys']
export const voiceOf = {bass: 'slap', brass: 'roar', keys: 'reeds'}
// The stage's own table once the game has loaded; the same rhythms until then.
let phrases = {
  bass: [[0, 1, 2, 3], [0, 1, 2.5, 3], [0, 1.5, 2, 3]],
  brass: [[0, .5, 1, 3], [0, 1, 1.5, 2], [.5, 1, 2, 3]],
  keys: [[0, 1.5, 2.5, 3], [0, 1, 2, 2.5], [0, 2, 2.5, 3]]
}
const setBars = [0, 0, 1, 1, 2, 3, 22, 23] // where each bar of a set sits in the form

export function createSound({houses, lamps, context, offline = !!context} = {}) {
  const bank = loadBank(), clock = createClock({offline})
  let ctx = null, desk = null, street = null, news = null, timer = null, token = 0
  let started = false, held = false, hidden = false
  let levels = {music: .8, street: .8}
  let last, desired, reach = .2
  let next = 0, pending = [], later = [], phrasesReady = false
  let hitAt = -1, streak = 0, lean = 0, inputLag = null
  // What the song knows about the night. Shared with the news desk.
  const s = {
    state: {}, has: {bass: false, brass: false, keys: false}, near: {bass: 0, brass: 0, keys: 0},
    tier: 0, wanted: 0, cap: null, people: 0, place: 'moon', moving: false, hushed: false,
    watch: {near: 0, alarm: 0, pan: 0}, alarmed: false, scribble: 0,
    dance: null, solo: null, stage: null, march: -1, recital: null, drain: -1
  }
  function clean() {
    Object.assign(s, {tier: 0, wanted: 0, cap: null, people: 0, hushed: false, watch: {near: 0, alarm: 0, pan: 0}, alarmed: false, scribble: 0,
      dance: null, solo: null, stage: null, march: -1, recital: null, drain: -1})
    for (const k of kinds) { s.has[k] = false; s.near[k] = 0 }
    pending = []
    later = []
    streak = 0
    desired = {tone: 0, level: 0}
    last = {at: -1, slow: -1, pumped: offline ? 0 : performance.now() / 1000}
  }
  clean()

  // --- Writing music ------------------------------------------------------
  function put(beat, strip, name, level, more = {}) {
    let i = pending.length
    while (i > 0 && pending[i - 1].beat > beat) i--
    pending.splice(i, 0, {beat, strip, name, level, ...more})
  }
  // A pen for one bar: sixteenths in, beats on the clock out.
  const pen = base => (strip, name, i, level, {len, lag = 0, straight, need, ...more} = {}) => {
    if (need && !s.has[need]) return
    const at = straight ? i / 4 : when(i), whole = Math.round(len)
    const beats = len === undefined ? undefined : straight ? len / 4 : when(i + whole) - when(i) + (len - whole) / 4
    put(base + at, strip, name, level, {lag, beats, ...more})
  }
  const nowBeat = () => clock.beatAt(ctx.currentTime)
  // The next line of n beats that can still be written cleanly.
  const line = (n, after = .12) => Math.ceil((nowBeat() + after) / n - 1e-6) * n
  // Some things are only settled as the bar begins. Ask then, not before.
  function late(beat, run) { later.push({beat, run}) }
  // A written phrase: [beat, strip, sound, key, beats, level, art]
  function sing(notes, {at = 1, soon = false, pan, group} = {}) {
    if (!started) return 0
    const base = soon ? nowBeat() + .02 : group ? at : line(at)
    for (const [b, strip, name, key, beats, level, art] of notes) {
      // A musician who is not here cannot play. The street carries it.
      const away = kinds.includes(strip) && !s.has[strip]
      put(base + b, away ? 'sting' : strip, name, away ? level * .8 : level, {key: key || undefined, beats: beats || undefined, art, pan, group})
    }
    return base
  }
  function flush(until) {
    const now = ctx.currentTime, spb = clock.spb
    while (pending.length) {
      const time = clock.timeAt(pending[0].beat)
      if (time > until) return
      const e = pending.shift()
      if (time < now - .05) continue
      const at = Math.max(now, time + (e.lag || 0))
      desk.note(e.strip, e.name, at, e.level, {key: e.key, seconds: e.beats === undefined ? undefined : e.beats * spb, art: e.art, rate: e.rate, pan: e.pan})
    }
  }

  const scene = () => ({tier: s.tier, has: s.has, near: s.near, people: s.people, place: s.place, moving: s.moving, hush: s.hushed || s.watch.alarm > 0, watch: s.watch})
  function writeStep(n) {
    const bar = Math.floor(n / 16), i = n - bar * 16, beat = n / 4
    if (s.recital) return
    if (s.cap && beat >= s.cap.until) s.cap = null
    if (n % 8 === 0) turn(Math.min(s.wanted, s.cap ? s.cap.tier : 3), beat)
    if (s.stage && writeStage(n)) return
    const c = scene(), play = pen(bar * 4), {dance, solo} = s
    if (dance && n >= dance.from) {
      if (n < dance.to) {
        const k = n - dance.from, b = Math.floor(k / 12), short = dance.to - dance.from === 36
        waltz(pen((dance.from + b * 12) / 4), c, short && b === 2 ? 3 : b, k % 12)
        street.write(s.state.scenes, clock.timeAt(beat), bar, i)
        return
      }
      // Back into four: the drums count out whatever is left of the bar.
      if (i !== 0) {
        play('drums', 'snare', i, .12 + .012 * i)
        if (i % 4 === 0) { play('drums', 'tomHigh', i, .34, {rate: 1 - i / 60}); if (s.people) play('crowd', 'claps-few', i, .4) }
        return
      }
      s.dance = null
      play('drums', 'crash', 0, .2)
    }
    if (solo && n >= solo.from) {
      const k = n - solo.from
      if (k < 16) {
        // Everyone else keeps time and listens.
        for (const [at, key, len, v = 1, art] of entrances[solo.kind]) if (at === k) {
          play(solo.kind, voiceOf[solo.kind], k, v * 1.15, {key, len, art})
          if (solo.kind === 'bass') play('bass', 'bass', k, v * .7, {key, len})
          if (solo.kind === 'keys') play('keys', 'reeds', k, v * .4, {key: key + 12 > 84 ? key : key + 12, len})
        }
        streetChart(play, {...c, tier: 0, has: {}, near: {}, people: 0}, bar, k)
        if (s.people && (k === 4 || k === 12)) play('crowd', s.people > 8 ? 'claps-few' : 'clap', k, .4)
        if (k === 15) play('drums', 'snare', k, .2)
        return
      }
      s.solo = null
      play('drums', 'crash', 0, .22)
      play('drums', 'boom', 0, .5)
    }
    streetChart(play, c, bar, i)
    districtChime(play, s.place, bar, i, s.tier)
    office(play, c, bar, i)
    if (s.march > beat && i % 4 === 0) { play('crowd', 'stomp', i, s.people ? .6 : .2); play('drums', 'boom', i, i ? .2 : .4) }
    street.write(s.state.scenes, clock.timeAt(beat), bar, i)
    // A corner that wants a rhythm taps it out on the hoop.
    const asking = s.state.scenes?.find(q => q.cue?.pattern?.length)
    if (asking && i === 0) late(beat, () => {
      const {cue, phase} = asking, {pan} = street.place(asking)
      if (!cue || phase === 'after') return
      for (const b of cue.pattern) {
        if (cue.mine === false) { put(beat + b, 'sting', 'wood', .9, {rate: .62, pan}); put(beat + b, 'sting', 'tomLow', .4, {rate: 1.3, pan}) }
        else put(beat + b, 'drums', 'wood', .2, {rate: 1.2})
      }
    })
  }

  // Moving between the four grooves. Up is announced at once and lands on the
  // next half bar. Down lets go of the top of the arrangement there.
  function turn(to, beat) {
    if (to === s.tier) return
    const play = pen(beat)
    if (to > s.tier) {
      play('drums', 'boom', 0, .3 + .16 * to)
      if (to > 1) play('drums', 'crash', 0, .1 + .07 * to)
      if (s.people > 3) play('crowd', to === 3 ? 'gang-yeah' : 'gang-hey', 0, .24 + .14 * to)
    } else {
      play('drums', 'tomLow', 0, .34)
      play('drums', 'tomLow', 1, .22, {rate: .84})
      if (s.tier === 3 && s.people > 5) play('crowd', 'gang-aww', 2, .2)
    }
    s.tier = to
  }
  function want(tier) {
    if (tier === s.wanted) return
    const up = tier > s.wanted
    s.wanted = tier
    if (!up || tier <= s.tier || s.stage || s.dance || s.solo || s.recital || s.cap) return
    // The roll starts under the player's hand and runs to the change.
    const from = Math.ceil(nowBeat() * 4 + .6) / 4, to = Math.ceil(next / 8) * 2
    for (let b = from, j = 0; b < to - .01; b += .25, j++) put(b, 'drums', 'snare', .1 + .05 * j + .03 * tier, {rate: 1 + .02 * j})
    if (s.people > 3) put(from, 'crowd', 'gang-ooh', .1 + .05 * tier)
  }

  // --- A set on a stage ---------------------------------------------------
  function writeStage(n) {
    const {start, opener, written, rhythm} = s.stage, k = n - start * 4
    if (k < -16) return false
    if (k >= 176) { s.stage = null; return false }
    if (k < 0) {
      // Sticks. The street drops away so the count is clear.
      const play = pen(start - 4), i = k + 16
      if (i % 4 === 0) { play('drums', 'wood', i, .3 + i * .02, {rate: 1.3}); play('drums', 'shaker', i + 2, .12) }
      if (i >= 12) play('drums', 'ghost', i, .12 + (i - 12) * .05)
      return true
    }
    const bar = Math.floor(k / 16), i = k % 16, at = start + bar * 4, play = pen(at), chart = setBars[Math.min(7, bar)], c = scene()
    if (bar < 6) {
      const round = bar >> 1, first = bar % 2 === 0, mine = opener === 'drum' ? first : !first
      floor(play, c, chart, i, mine)
      if (!first || i) { /* only the floor */ } else if (opener !== 'drum') call(play, opener, phrases[opener]?.[round] ?? phrases.brass[0], round, chart)
      // The square claps back what the player just wrote.
      if (opener === 'drum' && !first && i === 0) late(at, () => {
        for (const b of written[bar - 1] ?? [0, 2]) {
          put(at + b, 'drums', 'tomHigh', .4)
          put(at + b, 'crowd', s.people > 8 ? 'claps-many' : 'claps-few', .75)
        }
      })
      return true
    }
    if (bar < 8) {
      streetChart(play, {...c, tier: Math.max(2, s.tier)}, chart, i)
      if (i % 4 === 0) { play('drums', 'tomLow', i, .4); if (s.people) play('crowd', s.people > 8 ? 'claps-many' : 'clap', i, .4) }
      if (bar === 7 && i >= 8) play('drums', 'snare', i, .1 + (i - 8) * .035)
      return true
    }
    if (k === 128) {
      ending(play, c, rhythm(), s.people)
      if (s.people) put(start + 32.7, 'crowd', 'applause', .2 + .4 * Math.min(1, s.people / 30))
      if (s.people > 4) put(start + 41.2, 'crowd', 'gang-yeah', .55)
    }
    return true
  }
  function openStage(e) {
    const start = s.state.set?.start ?? Math.ceil((clock.beat() + 2) / 4) * 4, written = {}
    s.dance = s.solo = null
    s.stage = {
      start, written, opener: e.opener ?? s.state.set?.opener ?? 'drum',
      hit(beat, perfect) {
        const p = beat - start, bar = Math.floor(p / 4 + .03), slot = Math.round((p - bar * 4) * 2) / 2
        if (bar < 0 || bar > 7 || slot < 0 || slot > 3.5) return
        const list = written[bar] ??= []
        if (!list.includes(slot)) { list.push(slot); list.sort((a, b) => a - b) }
        list.clean = (list.clean ?? 0) + (perfect ? 1 : 0)
      },
      // The most particular bar the player has played, rather than four plain beats.
      rhythm() {
        const bars = Object.values(written).filter(b => b.length > 1)
        const taste = b => b.filter(x => x % 1).length * 2 + Math.min(5, b.length) + b.clean * .4
        return bars.length ? bars.reduce((a, b) => taste(b) > taste(a) ? b : a).slice(0, 6) : [0, 1, 1.5, 3]
      }
    }
  }

  // --- The clockwork --------------------------------------------------------
  function pump() {
    if (!started || held || hidden || (!offline && ctx.state !== 'running')) return
    desk.roomReady()
    const now = ctx.currentTime, wall = offline ? now : performance.now() / 1000, gap = wall - last.pumped
    last.pumped = wall
    // After a long frame, write further ahead; relax again when things are calm.
    if (!offline) reach = clamp(gap > .1 ? Math.max(reach, gap * 1.5) : reach * .998, .2, .5)
    const until = now + reach
    next = Math.max(next, Math.ceil((clock.beatAt(now) - .05) * 4))
    while (clock.timeAt(next / 4) < until) writeStep(next++)
    for (const q of later.filter(q => clock.timeAt(q.beat) < now + .05)) { later.splice(later.indexOf(q), 1); q.run() }
    flush(until)
    if (s.recital && clock.beatAt(now) > s.recital.end) finishRecital(false)
    if (now - last.slow > 1) { last.slow = now; street.slow(now) }
    climate()
  }
  // Where the tone and level of the whole song ought to be, decided in one place.
  function climate() {
    const {state, watch, hushed, recital} = s, strain = state.bridge?.state === 'strain' ? clamp(state.bridge.load ?? .5) : 0
    let tone = 19000, level = 1
    if (!recital) {
      if (s.drain > nowBeat()) { tone = 380; level = .42 }
      else if (hushed) { tone = 2600; level = .42 }
      else if (state.talk) { tone = 7000; level = .5 }
      else if (watch.alarm) { tone = 5200; level = .8 }
      else if (strain) level = 1 - .45 * strain
    }
    if (Math.abs(tone - desired.tone) > 1) { desk.tone(tone, tone < desired.tone ? .11 : .22); desired.tone = tone }
    if (Math.abs(level - desired.level) > .04) { desk.floor(level, level < desired.level ? .09 : .25); desired.level = level }
  }

  // Can Mara see them, or is the sound coming round a corner?
  function clear(a, b) {
    const n = Math.min(16, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 70))
    for (let i = 1; i < n; i++) if (!inside(a.x + (b.x - a.x) * i / n, a.y + (b.y - a.y) * i / n)) return false
    return true
  }
  function listen(yaw) {
    const now = ctx.currentTime, {state} = s, lead = state.lead
    if (now - last.at < .03 && now >= last.at) return
    last.at = now
    s.people = state.following ?? state.crowd?.reduce((n, a) => n + (a.joined ? 1 : 0), 0) ?? 0
    s.place = state.district?.id ?? 'moon'
    if (lead && s.place === 'moon' && Math.abs(lead.x + 235) < 60 && zoneAt(lead) === 'copper') s.place = 'copper'
    s.moving = (lead?.speed ?? 0) > 8
    want(clamp(state.tier | 0, 0, 3))
    street.update(state, {tier: s.tier, people: s.people, set: !!s.stage}, yaw)
    s.hushed = street.hush && !s.recital
    if (!s.recital) for (const kind of kinds) seat(kind, state.band?.find(m => m.kind === kind), lead, now)
    // The clerks' little tune, and what happens when it stops.
    let best = {near: 0, pan: 0}, alarm = 0
    for (const c of state.clerks ?? []) {
      if (c.mood === 'leave' || c.mood === 'dance') continue
      const w = street.place(c), near = clamp(1 - (w.d - 90) / 640)
      if (c.mood === 'alert' || c.mood === 'writing') alarm = Math.max(alarm, c.mood === 'writing' ? 1 : .6)
      if (near > best.near) best = {near: near ** .8, pan: w.pan * .85}
      if (c.mood === 'writing' && now >= s.scribble) { street.at(c, 'pen', .5); s.scribble = now + .42 }
    }
    s.watch = {...best, alarm: best.near ? alarm : 0}
    if (alarm && !s.alarmed) news.seen(best.pan)
    if (!alarm && s.alarmed && s.drain < nowBeat()) news.missed()
    s.alarmed = !!alarm
  }
  // A musician in the line stands at their own spot on the desk. One who has
  // not joined is somewhere in the streets, and sounds like it.
  function seat(kind, m, lead, now) {
    const strip = desk.desk[kind], joined = !!m?.joined
    let level = joined ? 1 : 0, to = {tone: 18000, pan: strip.home, send: strip.dry}
    s.has[kind] = joined
    s.near[kind] = 0
    if (m && !joined && lead) {
      const w = street.place(m), open = w.d < 900 && clear(lead, m), presence = clamp(1 - (w.d - 120) / 1300)
      s.near[kind] = s.stage ? 0 : presence
      level = presence ** 1.4 * .8
      to = {tone: (open ? 1600 : 620) + 9000 * presence ** 4 * (open ? 1 : .3), pan: w.pan, send: open ? .5 : 1.1}
    }
    if (Math.abs(strip.now - level) < .01 && Math.abs(strip.tuned - to.tone) < 60) return
    strip.now = level
    strip.tuned = to.tone
    desk.ramp(strip.gain, level * strip.base, now, joined ? .05 : .16)
    for (const [param, value] of [[strip.tone, to.tone], [strip.pan, to.pan], [strip.send, to.send]]) desk.ramp(param, value, now, .14)
  }

  // --- The player's hand ----------------------------------------------------
  function hit({quality = 'good', tier = s.wanted, radius = 1, stamp} = {}) {
    if (!started || held || hidden) return
    const now = ctx.currentTime, b = nowBeat(), drum = desk.buses.drum
    hitAt = now
    if (Number.isFinite(stamp)) {
      const lag = clamp((performance.now() - stamp) / 1000, 0, .2)
      inputLag = inputLag === null ? lag : inputLag + (lag - inputLag) * .2
    }
    const force = .86 + Math.random() * .13, rate = .985 + Math.random() * .03
    lean = clamp(lean + (Math.random() - .5) * .1, -.1, .1)
    if (radius === 0) { desk.start(desk.take('ghost'), drum, now, {level: .2, rate}); return }
    if (quality === 'off') {
      streak = 0
      // Wood where there should have been skin. The band glances up.
      desk.start(desk.take('drum-off'), drum, now, {level: .42 * force, rate: rate * (.96 + Math.random() * .1), pan: lean * 2})
      if (s.tier > 0) desk.duck(.72, .09, now, .008, .07)
      if (s.people > 6 && Math.random() < .16) street.one(Math.random() < .5 ? 'laugh' : 'mumble', .13, {delay: .22, pan: Math.random() - .5})
      return
    }
    const perfect = quality === 'perfect', strong = Math.round(b) % 2 === 0, {stage} = s
    streak = perfect ? streak + 1 : 0
    const chord = chordAt(stage ? setBars[clamp(Math.floor((b - stage.start) / 4 + .03), 0, 7)] : Math.floor(b / 4 + .02))
    desk.start(desk.take(perfect ? 'drum-perfect' : 'drum-good'), drum, now, {level: (perfect ? .5 : .42) * force * (1 + .06 * tier), rate, pan: lean})
    // The shell rings on the chord: root on the strong beats, the fifth between.
    const key = nearest(strong ? 48 : 53, {tones: [chord.tones[strong ? 0 : 2]]})
    desk.start(desk.take('shell'), drum, now, {level: (perfect ? .26 + .03 * tier : .1) * force, rate: 2 ** ((key - 50) / 12), hold: perfect ? .3 : .1, release: perfect ? .16 : .05})
    if (perfect && tier > 1) desk.start(desk.take('boom'), drum, now, {level: .12 + .08 * tier})
    if (perfect) desk.duck(.82, .06, now, .006, .09)
    if (stage) {
      const p = b - stage.start, bar = Math.floor(p / 4 + .03)
      stage.hit(b, perfect)
      // In the answer the drum plays the phrase: the opener doubles each stroke.
      if (bar >= 0 && bar < 6 && bar % 2 && stage.opener !== 'drum') {
        const at = p - bar * 4, j = (phrases[stage.opener]?.[bar >> 1] ?? []).findIndex(x => Math.abs(x - at) < .25)
        if (j >= 0) desk.note(stage.opener, voiceOf[stage.opener], now, perfect ? .8 : .5, {key: chord.palette[[2, 4, 5, 4][j % 4]] - (stage.opener === 'bass' ? 24 : 0), seconds: .28})
      }
    } else if (perfect && tier > 0 && !s.recital) {
      // Land it and somebody answers, on the grid, a moment later.
      const grid = Math.ceil(b * 4 + .35), at = Math.floor(grid / 16) * 4 + when(((grid % 16) + 16) % 16), here = kinds.filter(k => s.has[k])
      if (s.people && streak % 2 === 0) put(at, 'crowd', s.people > 8 ? 'claps-few' : 'clap', .2 + .05 * tier, {rate: 1.1, pan: s.people > 8 ? undefined : Math.random() - .5})
      if (here.length && tier > 1 && streak > 1) {
        const k = here[streak % here.length]
        put(at, k, voiceOf[k], .3 + .06 * tier, {key: chord.palette[2 + streak % 5] - (k === 'bass' ? 24 : 0), beats: .16})
      }
      flush(now + reach)
    }
  }

  // --- Serenades ------------------------------------------------------------
  // With `turn` the song stops after its first verse and waits. round() writes
  // the phrase and an open bar, go() lets the rest of the song follow.
  function serenade(song, {turn = false} = {}) {
    const tune = arrange(song)
    let settle, stopped = false, shift = turn ? null : 0
    const done = new Promise(r => { settle = r })
    const begin = () => {
      if (stopped) return
      if (!started) start()
      s.recital?.settle(false)
      for (const v of desk.live) if (v.end < Infinity && v.end > ctx.currentTime + .12) desk.cut(v, ctx.currentTime, .25)
      const base = Math.ceil((nowBeat() + .5) / 4) * 4
      Object.assign(s, {dance: null, solo: null, stage: null, cap: null, drain: -1, hushed: false, recital: {base, end: turn ? Infinity : base + tune.beats, settle}})
      clock.tempo(tune.bpm, base)
      for (const kind of kinds) {
        const strip = desk.desk[kind]
        s.has[kind] = true
        strip.now = strip.tuned = -1
        for (const [param, value] of [[strip.gain, strip.base], [strip.tone, 18000], [strip.pan, strip.home], [strip.send, strip.dry * 1.5]]) desk.ramp(param, value)
      }
      pending = tune.events.filter(e => !turn || e.at < GATE - .03).map(e => ({...e, beat: base + e.at}))
      handle.base = base
      climate()
      pump()
    }
    const handle = {
      title: tune.title, bpm: tune.bpm, get beats() { return shift === null ? Infinity : tune.beats + shift }, seconds: tune.beats * 60 / tune.bpm, base: null, done,
      // at: the beat() on which each line is sung. Null until the song has begun.
      get lines() { return tune.lines.map(l => ({...l, at: handle.base === null ? null : l.at + handle.base + (l.pass > 1 ? shift ?? Infinity : 0)})) },
      get progress() { return handle.base === null ? 0 : clamp((clock.beat() - handle.base) / tune.beats) },
      // The lead plays the phrase, the floor keeps time, and a bar is left open.
      round({at, twice, guide}, phrase) {
        if (handle.base === null || stopped) return
        const from = handle.base + at, home = tune.chords.verse[0], bars = twice ? 3 : 2
        for (let b = 0; b < bars; b++) {
          const bar = from + b * 4, open = b === bars - 1
          put(bar, 'drums', 'foot', .34); put(bar + 2, 'drums', 'foot', .26)
          put(bar, 'keys', 'pad', open ? .2 : .3, {key: 53, beats: 3.8}); put(bar, 'keys', 'pad', open ? .18 : .26, {key: home === 'Dm' ? 62 : 60, beats: 3.8})
          for (let i = 0; i < 4; i++) put(bar + i, 'drums', 'shaker', i ? .1 : .16, {pan: .3})
          if (!open) for (const n of phrase.notes) {
            voice(phrase, n, bar + n.at, 1.1)
            put(bar + n.at, 'drums', 'wood', .24, {rate: 1.15})
          } else if (guide) for (const n of phrase.notes) put(bar + n.at, 'drums', 'wood', .16, {rate: .9})
        }
        // A small roll hands the bar over.
        for (let j = 0; j < 4; j++) put(from + bars * 4 - 5 + j / 4, 'drums', 'ghost', .1 + j * .05)
        flush(ctx.currentTime + reach)
      },
      // The lead doubles a stroke that landed, on the note it belongs to.
      answer(note, phrase) { if (handle.base !== null && !stopped) voice(phrase, {...note, len: .4}, nowBeat() + .02, .62); flush(ctx.currentTime + reach) },
      // The rest of the song, with the listener's rhythm carried through it.
      go({at, rhythm = [], good = false}) {
        if (handle.base === null || stopped || shift !== null) return
        shift = at - GATE
        const from = handle.base + at
        pending = pending.filter(e => e.beat < from - .03)
        for (const e of tune.events) if (e.at >= GATE - .03) put(handle.base + e.at + shift, e.strip, e.name, e.level, e)
        for (let b = 0; b < 8; b++) for (const r of rhythm) {
          const late = b >= 4
          put(from + b * 4 + r, 'drums', late ? 'tomHigh' : 'wood', (late ? .42 : .3) * (r % 1 ? .85 : 1))
          if (late || b > 1) put(from + b * 4 + r, 'crowd', late && good ? 'claps-many' : 'claps-few', late ? .5 : .26)
        }
        if (good) { put(from, 'drums', 'crash', .2); put(from, 'crowd', 'gang-hey', .4) }
        if (s.recital?.settle === settle) s.recital.end = handle.base + tune.beats + shift
        flush(ctx.currentTime + reach)
      },
      stop() {
        stopped = true
        if (s.recital?.settle === settle) finishRecital(true); else settle(false)
      }
    }
    // One note of the phrase on the instrument the sender chose.
    function voice({lead, mood}, n, beat, level) {
      const key = ladder[n.degree]
      if (lead === 'bass') put(beat, 'bass', mood === 'wild' ? 'slap' : 'bass', level * 1.2, {key: key - 24 < 36 ? key - 12 : key - 24, beats: n.len})
      else if (lead === 'keys') put(beat, 'keys', 'reeds', level, {key, beats: n.len})
      else put(beat, 'brass', mood === 'wild' ? 'roar' : 'brass', level * .9, {key, beats: n.len})
    }
    if (offline) begin()
    else Promise.all([unlock(), bank.band]).then(begin)
    return handle
  }
  function finishRecital(early) {
    const {settle} = s.recital
    s.recital = null
    pending = []
    if (early) for (const v of desk.live) if (v.end < Infinity) desk.cut(v, ctx.currentTime, .4)
    const b = Math.ceil(nowBeat() + .1)
    clock.tempo(TEMPO, b)
    next = Math.ceil((b + 2) / 4) * 16
    for (const kind of kinds) {
      s.has[kind] = false
      desk.desk[kind].now = -1
      if (!s.state.band) desk.ramp(desk.desk[kind].gain, 0, ctx.currentTime, .4)
    }
    s.tier = 0
    settle(!early)
  }

  // --- Power ----------------------------------------------------------------
  function build() {
    if (ctx) return
    ctx = context ?? new AudioContext({latencyHint: 'interactive'})
    clock.attach(ctx)
    desk = createMixer(ctx, ctx.destination, bank)
    desk.faders(levels)
    street = createStreet(desk, {houses, lamps, sing})
    news = createNews({s, desk, street, clock, put, sing, line, nowBeat, openStage, hit,
      fresh: () => ctx.currentTime - hitAt > .16,
      get next() { return next }, set next(n) { next = n },
      forget(keep = () => false) { pending = pending.filter(keep) }})
  }
  async function unlock() {
    build()
    if (!offline && ctx.state !== 'running' && !held && !hidden) await ctx.resume().catch(() => {})
    return ctx.state === 'running'
  }
  function start() {
    build()
    if (started) return
    unlock()
    if (!offline && !phrasesReady) {
      // Use the stage's own rhythms, so a change there is heard here.
      phrasesReady = true
      import('../game/stage.mjs').then(m => { if (m.phrases) phrases = {...phrases, ...m.phrases} }, () => {})
    }
    token++
    clean()
    clock.start()
    next = Math.ceil(clock.beatAt(ctx.currentTime) * 4 + .2)
    for (const strip of Object.values(desk.desk)) strip.now = strip.tuned = -1
    street.reset()
    started = true
    desk.open()
    if (!offline) { clearInterval(timer); timer = setInterval(pump, 25) }
    pump()
  }
  function stop() {
    if (!started) return
    started = false
    clearInterval(timer)
    s.recital?.settle(false)
    clock.stop()
    desk.silence()
    desk.close(.04)
    clean()
    s.state = {}
  }
  // Fade, then stop the clock. Whatever was sounding carries on from there.
  function pause() {
    if (!ctx || !started) return
    const mine = ++token
    clock.freeze()
    desk.close()
    if (!offline) setTimeout(() => { if (mine === token && ctx.state === 'running') ctx.suspend() }, 90)
  }
  function carryOn() {
    if (!ctx || !started || held || hidden) return
    const mine = ++token
    ctx.resume().then(() => {
      if (mine !== token) return
      clock.thaw()
      last.pumped = performance.now() / 1000
      desk.open(.02)
      pump()
    }, () => {})
  }
  if (!offline) globalThis.document?.addEventListener('visibilitychange', () => {
    hidden = document.hidden
    if (!hidden) carryOn()
    else if (!held) pause()
  })

  const awake = () => started && !held && !hidden
  const api = {
    unlock, start, stop, hit, serenade,
    suspend() { held = true; pause() },
    resume() { held = false; carryOn() },
    beat: () => clock.beat(),
    // For judging: the beat in the player's ears when the key went down.
    beatAt: stamp => clock.heardAt(stamp),
    update(state, {yaw = 0} = {}) { s.state = state ?? {}; if (awake()) listen(yaw) },
    event(e) { if (awake() && e) news.tell(e) },
    volumes(v = {}) {
      for (const k of ['music', 'street']) if (Number.isFinite(v[k])) levels[k] = clamp(v[k])
      desk?.faders(levels)
      return {...levels}
    },
    get latency() {
      const output = ctx ? clock.outputDelay() : 0, input = inputLag ?? 0
      return {input, output, total: input + output, beats: (input + output) / clock.spb}
    },
    get meter() {
      const b = clock.beat(), {dance} = s
      if (dance && b * 4 >= dance.from && b * 4 < dance.to) return {beats: 3, beat: (b - dance.from / 4) % 3, ends: dance.to / 4}
      return {beats: 4, beat: ((b % 4) + 4) % 4, ends: null}
    },
    get tier() { return s.tier },
    get progress() { return bank.progress },
    // Resolve when the drum, then every sound, has been built.
    get ready() { return bank.drum },
    get complete() { return bank.all },
    get context() { return ctx }
  }
  if (offline) Object.assign(api, {tick: pump, desk: () => desk, peek: () => s})
  return api
}
