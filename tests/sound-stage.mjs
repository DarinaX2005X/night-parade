// Runs in the page. Plays scripted nights through an OfflineAudioContext, with
// the same createSound() the game uses and a clock driven by the render.
import {createSound} from '../src/sound/index.mjs'
import {songs} from './sound-songs.mjs'

const spb = 60 / 112
export function street(more = {}) {
  return {
    lead: {x: 0, y: 1500, dx: 0, dy: -1, speed: 120, stride: 0}, tier: 0, groove: 0, following: 0, crowd: [], clerks: [], scenes: [],
    band: ['bass', 'brass', 'keys'].map((kind, i) => ({kind, joined: false, x: 4000, y: 4000 + i})),
    district: {id: 'moon'}, bridge: {state: 'safe', load: 0, age: 0, x: -235}, set: null, talk: null, ...more
  }
}
const join = (s, ...names) => { for (const m of s.band) if (names.includes(m.kind)) m.joined = true }
// Calls each entry once, when its beat has come.
const cues = list => { let i = 0; return (b, ...rest) => { while (i < list.length && list[i][0] <= b) list[i++][1](...rest, list[i - 1][0]) } }
// A drummer with steady but human hands. They strike on what they hear.
function drummer(from, to, {quality = () => 'perfect', every = 1, off = () => 0} = {}) {
  let n = from
  return (b, sound, tier) => { while (n < to && b >= n + off(n)) { const q = quality(n); if (q) sound.hit({quality: q, tier}); n += every } }
}

const full = (tier, people = 30) => ({beats: 34, setup(s) { join(s, 'bass', 'brass', 'keys'); s.tier = tier; s.following = people }, tick: drum(0, 33)})
function drum(from, to, options) { let d; return (b, sound, s) => { d ??= drummer(from, to, options); d(b, sound, s.tier) } }

export const nights = {
  tap: {beats: 34, setup() {}},
  tapped: {beats: 34, setup() {}, tick: drum(0, 33)},
  strut: full(1, 8), swing: full(2, 18), roar: full(3, 40),
  roarB: {...full(3, 60), from: 64},
  nobass: {beats: 34, setup(s) { join(s, 'brass', 'keys'); s.tier = 2; s.following = 18 }},
  nobrass: {beats: 34, setup(s) { join(s, 'bass', 'keys'); s.tier = 2; s.following = 18 }},
  nokeys: {beats: 34, setup(s) { join(s, 'bass', 'brass'); s.tier = 2; s.following = 18 }},
  allthree: {beats: 34, setup(s) { join(s, 'bass', 'brass', 'keys'); s.tier = 2; s.following = 18 }},
  climb: {beats: 66, setup(s) { join(s, 'bass', 'brass', 'keys'); s.following = 24 }, cues: [[9.3, (g, s) => { s.tier = 1 }], [21.6, (g, s) => { s.tier = 2 }], [33.2, (g, s) => { s.tier = 3 }], [45.5, (g, s) => { s.tier = 2 }], [53.1, (g, s) => { s.tier = 0 }]]},
  // Each stroke alone, on the beat, with the song barely there.
  strokes: {beats: 26, setup() {}, volumes: {music: .0, street: 1}, cues: [...Array(24).keys()].map(n => [n + 1, g => g.hit({quality: ['perfect', 'good', 'off'][n / 8 | 0], tier: n % 4})])},
  // Walk up to Inez from far away; she joins on beat 25.
  inez: {beats: 46, setup(s) { s.following = 6; s.tier = 1; Object.assign(s.band[1], {x: 900, y: 300}) }, tick(b, g, s) { const m = s.band[1]; if (!m.joined) { m.x = Math.max(60, 900 - b * 36); m.y = Math.min(1450, 300 + b * 48) } },
    cues: [[25.2, (g, s) => { s.band[1].joined = true; g.event({type: 'join', kind: 'brass', id: 'brass'}) }]]},
  powers: {beats: 74, setup(s) { join(s, 'bass', 'brass', 'keys'); s.tier = 2; s.following = 20 }, cues: [[9.4, g => g.event({type: 'power', kind: 'bass'})], [29.7, g => g.event({type: 'power', kind: 'brass'})], [45.2, g => g.event({type: 'power', kind: 'keys', solo: true})]]},
  // Thirty-six windows and a dozen lamps in three beats, from all around.
  wake: {beats: 18, setup(s) { s.following = 3 }, volumes: {music: 0, street: 1},
    cues: [...Array(36).keys()].map(n => [2 + n / 12, g => g.event({type: 'wake', house: {x: Math.cos(n * 2.4) * (80 + n * 9), y: 1500 + Math.sin(n * 2.4) * (80 + n * 9), seed: n * 7919}, first: true})])
      .concat([...Array(12).keys()].map(n => [10 + n / 4, g => g.event({type: 'lamp', lamp: {x: n % 2 ? 160 : -160, y: 1500 - n * 40}})]))},
  clerks: {beats: 62, setup(s) { join(s, 'bass', 'keys'); s.tier = 2; s.following = 20; s.clerks = [{id: 1, x: 500, y: 1300, mood: 'patrol'}] },
    tick(b, g, s) { s.clerks[0].x = b < 12 ? 500 - b * 30 : 140 },
    cues: [[12.1, (g, s) => { s.clerks[0].mood = 'alert' }], [18.3, (g, s) => { s.clerks[0].mood = 'patrol' }], [28.2, (g, s) => { s.clerks[0].mood = 'alert' }], [31, (g, s) => { s.clerks[0].mood = 'writing' }], [36.4, (g, s) => { s.clerks[0].mood = 'leave'; s.tier = 0; g.event({type: 'caught', count: 4}); g.event({type: 'leave', count: 4, happy: false}) }], [50, (g, s) => { s.tier = 1 }]]},
  set: {beats: 60, setup(s) { join(s, 'bass', 'brass', 'keys'); s.tier = 1; s.following = 30 }, stage: 'brass'},
  setdrum: {beats: 60, setup(s) { join(s, 'keys'); s.tier = 1; s.following = 12 }, stage: 'drum'},
  stings: {beats: 78, setup(s) { join(s, 'bass', 'brass', 'keys'); s.tier = 1; s.following = 14 }, cues: [[6.2, g => g.event({type: 'reward', xp: 2, marks: 8, seal: 1})], [12.2, g => g.event({type: 'rank', rank: 4, item: 'x'})], [24.1, g => g.event({type: 'achievement', id: 'a'})], [32.3, g => g.event({type: 'star', district: 'moon', n: 3})],
    [44.1, g => g.event({type: 'scene', id: 'baker', phase: 'end', outcome: 'rise'})], [54.1, g => g.event({type: 'scene', id: 'boats', phase: 'end', outcome: 'lose'})], [64.2, g => g.event({type: 'scene', id: 'fisher', phase: 'end', outcome: 'catch'})]]},
  bridge: {beats: 44, setup(s) { join(s, 'bass', 'brass'); s.tier = 2; s.following = 24; s.lead.x = -235; s.lead.y = 660 },
    tick(b, g, s, t) { const q = s.bridge; if (b > 8 && b < 16) { q.state = 'strain'; q.load = (b - 8) / 8 } if (b >= 16 && q.state === 'strain') { Object.assign(q, {state: 'breaking', age: 0, from: t}); g.event({type: 'bridge', state: 'breaking'}) } if (q.state === 'breaking') { q.age = t - q.from; if (q.age > 3.2) { q.state = 'down'; q.age = 0; g.event({type: 'bridge', state: 'down'}) } } }},
  ...Object.fromEntries(['moon', 'glass', 'rail', 'ferry', 'salt', 'rain', 'rope'].map(id => ['air-' + id, {beats: 20, setup(s) { s.district = {id}; s.lead.x = 5000 }, volumes: {music: 0, street: 1}, cues: []}])),
  ...Object.fromEntries(['baker', 'window', 'ferrymen', 'cat', 'lamplighter', 'boats', 'tram', 'statue', 'fisher', 'laundry', 'chess', 'registrar', 'suitcase', 'dyer', 'rope', 'mayor'].map(id =>
    ['corner-' + id, {beats: 22, setup(s) { s.scenes = [{id, type: id, x: 90, y: 1500, phase: 'play', cast: [], props: []}] }, volumes: {music: .8, street: .9}}])),
  restart: {beats: 24, setup(s) { join(s, 'bass', 'brass', 'keys'); s.tier = 3; s.following = 30 }, cues: [[8.3, g => g.stop()], [8.5, (g, s) => { g.start(); g.update(s) }], [14.4, g => g.stop()]]}
}
export {songs}

function wav(buffer) {
  const n = buffer.length, data = new Int16Array(n * 2)
  for (let c = 0; c < 2; c++) { const d = buffer.getChannelData(c); for (let i = 0; i < n; i++) data[i * 2 + c] = Math.round(Math.max(-1, Math.min(1, d[i])) * 32767) }
  const bytes = new Uint8Array(data.buffer), parts = []
  for (let i = 0; i < bytes.length; i += 32768) parts.push(String.fromCharCode(...bytes.subarray(i, i + 32768)))
  return btoa(parts.join(''))
}
export async function render(name, rate = 48000) {
  const song = typeof name === 'number' ? songs[name] : null, night = song ? null : nights[name]
  const s = street(), opened = performance.now()
  const build = length => new OfflineAudioContext(2, Math.ceil(rate * length), rate)
  let ctx, sound, handle, seconds
  const log = [], peak = {voices: 0}
  if (song) {
    const {arrange} = await import('../src/sound/tune.mjs')
    const tune = arrange(song)
    seconds = tune.beats * 60 / tune.bpm + 3.5
    ctx = build(seconds)
    sound = createSound({context: ctx})
    await sound.complete
    sound.start()
    handle = sound.serenade(song)
  } else {
    seconds = night.beats * spb
    ctx = build(seconds)
    sound = createSound({context: ctx})
    await sound.complete
    if (night.volumes) sound.volumes(night.volumes)
    night.setup(s)
    sound.start()
  }
  const hits = [], strike = sound.hit
  sound.hit = h => { hits.push(ctx.currentTime); strike(h) }
  const run = night?.cues && cues([...night.cues])
  let stage = null, hand = null
  function step() {
    const t = ctx.currentTime, b = sound.beat()
    if (night) {
      s.lead.stride = t * 2.2
      night.tick?.(b, sound, s, t)
      run?.(b, sound, s)
      if (night.stage) {
        if (b >= 6 && !stage) {
          stage = s.set = {start: 12, opener: night.stage, bar: 0, phase: 'count'}
          sound.event({type: 'set', phase: 'count', opener: night.stage})
          const pattern = night.stage === 'drum' ? [[0, 1, 1.5, 3], [0, .5, 1, 2], [0, 1.5, 2, 3]] : [[0, .5, 1, 3], [0, 1, 1.5, 2], [.5, 1, 2, 3]]
          const times = pattern.flatMap((p, r) => p.map(x => 12 + (r * 2 + (night.stage === 'drum' ? 0 : 1)) * 4 + x)).concat([0, 1, 2, 3, 4, 5, 6, 7].map(x => 36 + x), 44)
          hand = cues(times.map(x => [x, g => g.hit({quality: 'perfect', tier: 2})]))
        }
        hand?.(b, sound)
        if (stage && b > 43.76 && s.set) { s.set = null; sound.event({type: 'set', phase: 'bow', grade: 3}) }
      }
      sound.update(s)
    }
    sound.tick()
    const v = sound.desk().voices
    if (v > peak.voices) peak.voices = v
    if (night && sound.tier !== log.at(-1)?.tier) log.push({beat: b, tier: sound.tier})
  }
  step()
  // Fine steps only where hands are involved. The rest is written well ahead.
  const every = night?.stage || night?.tick || night === nights.strokes ? .0213 : .085
  let pause = ctx.suspend(every)
  const begun = performance.now(), bank = begun - opened, done = ctx.startRendering()
  let busy = 0, steps = 0
  const last = seconds - .01 // a pause on the very last block would never come
  for (let k = 2; (k - 1) * every < last; k++) {
    await pause
    const a = performance.now()
    step()
    busy += performance.now() - a; steps++
    if (k * every < last) pause = ctx.suspend(k * every)
    ctx.resume()
  }
  const buffer = await done
  return {name: song ? 'song-' + name : name, rate, seconds, took: performance.now() - begun, script: busy, steps, bank, voices: peak.voices, log, hits, base: handle?.base, bpm: handle?.bpm, beats: handle?.beats, pcm: wav(buffer)}
}
