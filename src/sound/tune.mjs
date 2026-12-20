// A short line of melody becomes a whole small song: an introduction, the
// verse as written, an answer from another player, the verse again with
// everybody, and an ending. Any valid song comes out with that shape.
import {clamp, hash, random} from './dsp.mjs'

// A3 to G5. The same ten notes are D minor and F major pentatonic, so the
// mood decides which one feels like home.
export const ladder = [57, 60, 62, 65, 67, 69, 72, 74, 77, 79]
const moods = {
  tender: {bpm: 84, home: [3, 8], major: true, level: .8},
  bright: {bpm: 112, home: [3, 8], major: true, level: 1},
  wild: {bpm: 132, home: [2, 7], major: false, level: 1}
}
const shapes = {
  F: {root: 41, tones: [5, 9, 0], colour: 7, voicing: [53, 57, 60, 65]},
  Dm: {root: 38, tones: [2, 5, 9], colour: 0, voicing: [53, 57, 62, 65]},
  Gm: {root: 43, tones: [7, 10, 2], colour: 5, voicing: [55, 58, 62, 65]},
  Bb: {root: 46, tones: [10, 2, 5], colour: 7, voicing: [53, 58, 62, 65]},
  C: {root: 36, tones: [0, 4, 7], colour: 2, voicing: [52, 55, 60, 67]},
  Am: {root: 45, tones: [9, 0, 4], colour: 7, voicing: [52, 57, 60, 64]},
  A7: {root: 45, tones: [9, 1, 4, 7], colour: 7, voicing: [55, 57, 61, 64]}
}
// How willingly one chord follows another.
const follows = {
  F: {F: .1, Dm: .7, Gm: .7, Bb: .9, C: .8, Am: .5}, Dm: {Dm: .2, F: .4, Gm: .9, Bb: .8, C: .6, A7: .9, Am: .4},
  Gm: {Gm: -.2, C: 1, Dm: .6, A7: .8, Bb: .3, F: .4}, Bb: {Bb: -.2, C: .9, F: .8, Gm: .6, A7: .8, Dm: .5},
  C: {C: -.3, F: 1, Dm: .7, Bb: .4, Am: .4, Gm: .2}, Am: {Am: -.3, Dm: .8, Bb: .7, F: .5, Gm: .3, C: .2}, A7: {A7: -.4, Dm: 1.1, Bb: .4, Gm: .1}
}
const num = (x, fallback) => Number.isFinite(Number(x)) && x !== null && x !== '' ? Number(x) : fallback

// Put right anything a composer, human or not, could get wrong.
export function tidy(song = {}) {
  const mood = Object.hasOwn(moods, song?.mood) ? song.mood : 'bright'
  const lead = ['brass', 'keys', 'bass'].includes(song?.lead) ? song.lead : 'brass'
  const slots = new Map()
  for (const n of Array.isArray(song?.notes) ? song.notes.slice(0, 64) : []) {
    const at = Math.round(clamp(num(n?.at, -1), -1, 99) * 2) / 2
    if (at < 0 || at > 15.5) continue
    const note = {at, degree: Math.round(clamp(num(n?.degree, 3), 0, 9)), len: clamp(Math.round(num(n?.len, .5) * 4) / 4, .25, 4)}
    const same = slots.get(at)
    if (!same || note.len > same.len) slots.set(at, note)
  }
  let notes = [...slots.values()].sort((a, b) => a.at - b.at)
  if (!notes.length) {
    // Nothing usable arrived. The title still picks a tune of its own.
    const rnd = random(hash(String(song?.title ?? 'night')))
    let d = moods[mood].home[0]
    for (const at of [0, 1, 1.5, 2, 4, 5, 5.5, 6, 8, 9, 10, 11, 12, 13, 14]) {
      notes.push({at, degree: d, len: at % 4 === 2 ? 1.5 : .75})
      d = clamp(d + [-2, -1, -1, 1, 1, 2][rnd() * 6 | 0], 1, 9)
    }
    notes.at(-1).degree = moods[mood].home[0]
  }
  notes.forEach((n, i) => { n.len = Math.min(n.len, (notes[i + 1]?.at ?? 16) - n.at) })
  const lines = Array.from({length: 4}, (_, i) => String(song?.lines?.[i] ?? '').slice(0, 80))
  return {title: String(song?.title ?? ''), mood, lead, notes, lines}
}

// Chords that agree with the tune, found over the whole verse at once.
function harmonise(notes, major, {first, last}) {
  const names = major ? ['F', 'Dm', 'Gm', 'Bb', 'C', 'Am'] : ['Dm', 'Gm', 'Bb', 'C', 'F', 'A7']
  const fit = (name, bar) => {
    const s = shapes[name]
    let sum = 0
    for (const n of notes) {
      const from = Math.max(n.at, bar * 4), to = Math.min(n.at + n.len, bar * 4 + 4)
      if (to <= from) continue
      const weight = (to - from) * (n.at % 4 === 0 ? 1.7 : n.at % 2 === 0 ? 1.3 : 1), pc = ladder[n.degree] % 12
      const clash = s.tones.some(t => (t - pc + 12) % 12 === 1 || (pc - t + 12) % 12 === 1)
      sum += weight * (s.tones.includes(pc) ? 1 : clash ? -1.5 : s.colour === pc ? .3 : -.35)
    }
    return sum
  }
  let paths = names.map(n => ({list: [n], score: fit(n, 0) + (first[n] ?? -.5)}))
  for (let bar = 1; bar < 4; bar++) paths = names.map(n => {
    let best = null
    for (const p of paths) {
      const score = p.score + (follows[p.list.at(-1)][n] ?? -.4) * 1.1 + fit(n, bar) + (bar === 3 ? last[n] ?? -1.5 : 0)
      if (!best || score > best.score) best = {list: [...p.list, n], score}
    }
    return best
  })
  return paths.reduce((a, b) => b.score > a.score ? b : a).list
}

const step = (degree, by) => {
  let d = degree + by
  while (d > 9) d -= 5
  while (d < 0) d += 5
  return d
}
const closest = (d, homes) => homes.reduce((a, b) => Math.abs(b - d) < Math.abs(a - d) ? b : a)

// The reply keeps the first two bars' rhythm, leans away from the tune, and
// walks home in the last bar.
function reply(notes, homes) {
  const opening = notes.filter(n => n.at < 8)
  const source = opening.length >= 3 ? opening : null
  const out = []
  if (source) {
    const lift = source.reduce((s, n) => s + n.degree, 0) / source.length > 5 ? -2 : 2
    for (const n of source) out.push({...n, degree: n.at < 4 ? n.degree : step(n.degree, lift)})
    for (const n of source.filter(n => n.at < 4)) out.push({...n, at: n.at + 8, degree: step(n.degree, n.at < 2 ? 1 : -1)})
  } else {
    // Too little to answer, so ask something back in the same register.
    const d = notes[0].degree
    ;[[0, 0, 1], [1, 1, .5], [1.5, 2, 1.5], [4, 1, 1], [5, 2, .5], [5.5, 3, 2], [8, 2, 1], [9, 1, .5], [9.5, 2, 1.5]]
      .forEach(([at, up, len]) => out.push({at, degree: step(d, up), len}))
  }
  const from = out.filter(n => n.at < 12).at(-1)?.degree ?? 5
  const home = closest(from, homes), way = Math.sign(from - home) || 1
  out.push({at: 12, degree: clamp(home + way * 2, 0, 9), len: 1}, {at: 13, degree: clamp(home + way, 0, 9), len: 1}, {at: 14, degree: home, len: 2})
  const seen = new Map()
  for (const n of out) if (n.at < 12 || n.at >= 12) seen.set(n.at, n)
  const list = [...seen.values()].sort((a, b) => a.at - b.at)
  list.forEach((n, i) => { n.len = Math.max(.25, Math.min(n.len, (list[i + 1]?.at ?? 16) - n.at)) })
  return list
}

// → {title, bpm, beats, lines: [{at, text, pass}], events: [{at, strip, name, level, key, beats, art, pan, rate}]}
export function arrange(input) {
  const song = tidy(input), {mood, lead, notes} = song, m = moods[mood]
  const events = [], rnd = random(hash(song.title + mood + lead + notes.length))
  const other = {brass: 'keys', keys: 'brass', bass: 'brass'}[lead]
  const human = () => (rnd() - .5) * .012
  const add = (at, strip, name, level, more = {}) => events.push({at: Math.max(0, at + human()), strip, name, level: level * m.level, ...more})

  // --- Parts
  function melody(who, list, from, {level = 1, shift = 0, thick = false, art = true} = {}) {
    list.forEach((n, i) => {
      const key = ladder[n.degree] + shift, next = list[i + 1]
      const gap = next ? next.at - n.at - n.len : 1
      const len = Math.max(.22, n.len * (gap > .01 ? .96 : mood === 'tender' ? .98 : .88))
      const accent = level * (n.at % 4 === 0 ? 1.06 : n.at % 1 ? .9 : 1) * (.94 + .12 * n.degree / 9)
      if (who === 'bass') {
        add(from + n.at, 'bass', mood === 'wild' ? 'slap' : 'bass', accent * 1.35, {key: key - 24 < 36 ? key - 12 : key - 24, beats: len + .2})
        add(from + n.at, 'bass', 'bass', accent * .55, {key: key - 12 < 48 ? key : key - 12, beats: len + .1})
      } else if (who === 'keys') {
        add(from + n.at, 'keys', 'reeds', accent * 1.1, {key, beats: len})
        if (thick) add(from + n.at, 'keys', 'reeds', accent * .4, {key: key + 12 > 84 ? key : key + 12, beats: len})
      } else {
        const name = mood === 'tender' ? 'brass' : mood === 'wild' ? 'roar' : 'brass'
        add(from + n.at, 'brass', name, accent * (mood === 'tender' ? .82 : 1), {key, beats: len, art: art && len > 1.2 && n.degree > 5 ? 'lift' : undefined})
      }
    })
  }
  const pcs = name => shapes[name].tones
  function under(key, name) {
    for (let k = key - 3; k > key - 12; k--) if (pcs(name).includes(k % 12)) return k
    return key - 12
  }
  function harmony(who, list, chords, from, level) {
    for (const n of list) {
      if (n.len < .5) continue
      const name = chords[Math.min(3, n.at / 4 | 0)], key = under(ladder[n.degree], name)
      if (who === 'keys') add(from + n.at, 'keys', 'reeds', level * .8, {key, beats: n.len * .9})
      else add(from + n.at, 'brass', mood === 'wild' ? 'roar' : 'mute', level * (mood === 'wild' ? .6 : 1), {key, beats: n.len * .9, pan: .35})
    }
  }
  // size 0 bare, 1 easy, 2 everybody
  function backing(chords, from, size, bars = 4) {
    for (let b = 0; b < bars; b++) {
      const at = from + b * 4, name = chords[b % chords.length], s = shapes[name], next = shapes[chords[(b + 1) % chords.length]]
      const fifth = s.root + 7 > 48 ? s.root - 5 : s.root + 7
      const walk = next.root + (next.root > s.root ? -2 : 2)
      const low = (beat, key, beats, level) => {
        // When the bass sings, Sol's left hand keeps the floor instead.
        if (lead === 'bass' && size < 2) add(at + beat, 'keys', 'reeds', level * .42, {key: key + 12 < 50 ? key + 24 : key + 12, beats: beats * .7})
        else add(at + beat, 'bass', 'bass', level * (lead === 'bass' ? .6 : .95), {key, beats})
      }
      const chord = (beat, beats, level, voice = 'reeds') => s.voicing.forEach((key, j) => add(at + beat + j * .006, 'keys', voice, level, {key, beats}))
      if (mood === 'tender') {
        low(0, s.root, 1.9, .8); low(2, fifth, 1.7, .55)
        if (size) s.voicing.slice(0, 3).forEach(key => add(at, 'keys', 'pad', .42, {key, beats: 3.8}))
        ;[0, 1, 2, 3, 2, 1, 3, 2].forEach((j, i) => { if (size || i % 2 === 0) add(at + i / 2, 'sting', 'glass', i ? .34 : .46, {key: s.voicing[j] + 12, beats: 1.2, pan: -.5 + i / 8}) })
        if (size) { add(at + 1, 'drums', 'ghost', .12); add(at + 3, 'drums', 'ghost', .15) }
        if (size) add(at, 'drums', 'foot', .22)
        if (size > 1) for (const key of [s.voicing[1], s.voicing[3]]) add(at, 'crowd', 'mm', .75, {key, beats: 3.8})
      } else if (mood === 'bright') {
        low(0, s.root, .9, 1); low(2, fifth, .8, .8); if (size) low(3.5, walk, .4, .55)
        for (const beat of [1, 3]) chord(beat, .42, size > 1 ? .5 : .4)
        if (size) chord(2.5, .22, .26)
        add(at, 'drums', 'foot', .4); add(at + 2, 'drums', 'foot', .32)
        for (let i = 0; i < 8; i++) add(at + i / 2, 'drums', 'shaker', i % 2 ? .16 : .09, {pan: .3})
        if (size) for (const beat of [1, 3]) { add(at + beat, 'drums', size > 1 ? 'snare' : 'ghost', .22); add(at + beat, 'crowd', size > 1 ? 'claps-many' : 'claps-few', size > 1 ? .5 : .3) }
        if (size > 1) { add(at + 2.75, 'drums', 'ghost', .14); add(at + .5, 'drums', 'tambourine', .12); add(at + 2.5, 'drums', 'tambourine', .12) }
        if (size > 1) for (const key of [s.voicing[1], s.voicing[3]]) add(at, 'crowd', 'oh', .55, {key, beats: 3.7})
      } else {
        low(0, s.root, 1.3, 1.05); low(1.5, fifth, 1.2, .85); low(3, size > 1 ? s.root + 12 : walk, .8, .85)
        for (const beat of size ? [.5, 1, 2, 2.5, 3.5] : [1, 2.5]) chord(beat, .2, .36)
        add(at, 'drums', 'boom', .5); add(at + 1.5, 'drums', 'tomLow', .36); add(at + 3, 'drums', 'tomLow', .4, {rate: 1.12})
        if (size) for (let i = 0; i < 16; i++) if (![0, 6, 12].includes(i)) add(at + i / 4, 'drums', 'ghost', [.1, .06, .16, .06][i % 4])
        if (size) for (const beat of [1.5, 3]) add(at + beat, 'crowd', size > 1 ? 'claps-many' : 'claps-few', .42)
        if (size > 1) { for (const beat of [0, 1, 2, 3]) add(at + beat, 'crowd', 'stomp', .34); add(at + 2, 'drums', 'snare', .26); for (const beat of [.5, 1.5, 2.5, 3.5]) add(at + beat, 'drums', 'tambourine', .13) }
        if (size > 1) for (const key of [s.voicing[1], s.voicing[3]]) add(at, 'crowd', 'ah', .5, {key, beats: 3.6})
        if (size > 1 && b % 2) add(at + 3.5, 'crowd', 'gang-hey', .5)
      }
    }
  }
  // Wherever the tune rests for long enough, somebody says something back.
  function gaps(list, chords, from, who, level) {
    list.forEach((n, i) => {
      const open = n.at + n.len, until = list[i + 1]?.at ?? 16
      if (until - open < 1.45) return
      const said = list.slice(Math.max(0, i - 2), i + 1)
      let at = Math.ceil(open * 2) / 2 + (open % 1 ? 0 : .5)
      for (const s of said) {
        if (at + .5 > until) break
        const name = chords[Math.min(3, at / 4 | 0)]
        let key = ladder[s.degree]
        while (!pcs(name).includes(key % 12)) key--
        const beats = Math.min(.45, until - at)
        if (who === 'keys') add(from + at, 'keys', 'reeds', level * .75, {key: key + 12 > 82 ? key : key + 12, beats})
        else add(from + at, 'brass', 'mute', level * 1.1, {key: key < 60 ? key + 12 : key, beats, pan: .3})
        at += .5
      }
    })
  }

  // --- The song
  const first = m.major ? {F: 1.6, Dm: .4, Bb: .2, C: -.2} : {Dm: 1.6, Gm: .2, Bb: .1}
  const question = m.major ? {C: 1.1, F: .8, Dm: .3} : {A7: .9, Dm: .9, C: .4}
  const close = m.major ? {F: 4} : {Dm: 4}
  const verse = harmonise(notes, m.major, {first, last: question})
  const answerNotes = reply(notes, m.home)
  const answer = harmonise(answerNotes, m.major, {first: m.major ? {Bb: 1, Dm: .9, Gm: .6, F: 0} : {Gm: 1, Bb: 1, F: .6, Dm: 0}, last: close})
  // The last verse has to arrive, whatever the first one did.
  const lastNotes = notes.map(n => ({...n})), end = lastNotes.at(-1), home = closest(end.degree, m.home)
  if (!m.home.includes(end.degree)) {
    if (end.at <= 14) { end.len = Math.min(end.len, 1); lastNotes.push({at: Math.max(end.at + end.len, Math.min(14, Math.ceil(end.at + end.len))), degree: home, len: 1.5}) }
    else end.degree = home
  }
  const last = harmonise(lastNotes, m.major, {first, last: close})

  const tonic = m.major ? 'F' : 'Dm', lines = []
  backing([tonic], 0, 0, 1)
  if (mood === 'wild') { add(0, 'drums', 'crash', .2); for (let j = 0; j < 4; j++) add(3 + j / 4, 'drums', 'snare', .12 + j * .05) }
  else add(3.5, 'drums', 'ghost', .16)
  const A = 4, B = 20, C = 36, D = 52
  melody(lead, notes, A); backing(verse, A, 0, 4)
  gaps(notes, verse, A, other, .7)
  melody(other === 'brass' && mood === 'tender' ? 'brass' : other, answerNotes, B, {level: .9}); backing(answer, B, 1, 4)
  melody(lead, lastNotes, C, {level: 1.08, thick: true}); harmony(other, lastNotes, last, C, .62); backing(last, C, 2, 4)
  if (mood !== 'tender') { add(C, 'drums', 'crash', .26); for (let j = 0; j < 8; j++) add(C - 1 + j / 8, 'drums', 'snare', .08 + j * .025) }
  song.lines.forEach((text, i) => lines.push({at: A + i * 4, text, pass: 1}))
  song.lines.forEach((text, i) => lines.push({at: C + i * 4, text, pass: 2}))

  // The ending: the first words of the tune once more, quietly, then home.
  const motif = notes.filter(n => n.at < 3).slice(0, 4), four = m.major ? 'Bb' : 'Gm', five = m.major ? 'C' : 'A7'
  backing([four], D, 0, 1)
  const tail = motif.map(n => ({...n, degree: n.degree}))
  tail.forEach(n => { while (![...pcs(four), (shapes[four].colour)].includes(ladder[n.degree] % 12) && n.degree > 0) n.degree-- })
  melody(lead, tail, D, {level: .72, art: false})
  const V = shapes[five], I = shapes[tonic], Z = D + 4
  V.voicing.forEach((key, j) => add(Z + j * .02, 'keys', mood === 'tender' ? 'pad' : 'reeds', .4, {key, beats: 1.6}))
  add(Z, 'bass', 'bass', .9, {key: V.root < 40 ? V.root + 12 : V.root, beats: 1.6})
  melody(lead, [{at: 0, degree: clamp(home + 1, 0, 9), len: 1}, {at: 1, degree: clamp(home - 1, 0, 9), len: 1}], Z, {level: .85, art: false})
  // A held breath, then the last chord.
  const over = Z + 2.5
  add(over, 'bass', 'bass', 1.1, {key: I.root, beats: 5})
  I.voicing.forEach((key, j) => add(over + j * .05, 'keys', 'reeds', .34, {key, beats: 4.6}))
  add(over, 'keys', 'pad', .4, {key: I.voicing[1] + 12, beats: 4.6})
  melody(lead, [{at: 0, degree: home, len: 4}], over, {level: .95, art: false})
  add(over, 'drums', mood === 'wild' ? 'boom' : 'foot', .55)
  if (mood === 'tender') [0, 1, 2, 3].forEach(j => add(over + .5 + j * .5, 'sting', 'glass', .4 - j * .05, {key: I.voicing[j] + 12, beats: 3, pan: -.5 + j * .33}))
  else { add(over, 'drums', 'crash', .28); for (const key of [I.voicing[2], I.voicing[3]]) add(over, 'crowd', 'ah', .5, {key, beats: 3.4}) }
  if (mood === 'wild') { add(over + 4, 'drums', 'boom', .7); add(over + 4, 'drums', 'snare', .3); add(over + 4, 'crowd', 'gang-hey', .55) }
  events.sort((a, b) => a.at - b.at)
  return {title: song.title, mood, lead, bpm: m.bpm, beats: over + 6.5, ends: over, lines, events, chords: {verse, answer, last, ending: [four, five, tonic]}, notes, answer: answerNotes}
}
