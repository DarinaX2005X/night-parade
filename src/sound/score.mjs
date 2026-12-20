// "One Hour Borrowed" in four sizes, concert pitch, 112 beats a minute.
// Notes are [sixteenth, MIDI key, length in sixteenths, accent, articulation].
// This file only decides what is played. The parade plays it in player.mjs.
export const TEMPO = 112
export const SWING = .18
export const when = n => (n + ((n & 1) ? SWING : 0)) / 4

// Root in the bass, a left-hand voicing for the reeds, chord pitch classes.
export const harmony = {
  Dm: {root: 38, voicing: [53, 60, 64, 69], tones: [2, 5, 9, 0], palette: [62, 65, 69, 72, 74, 76, 77, 81]},
  Gm: {root: 43, voicing: [53, 58, 62, 69], tones: [7, 10, 2, 5], palette: [62, 65, 67, 70, 74, 77, 79, 81]},
  Bb: {root: 46, voicing: [53, 57, 62, 65], tones: [10, 2, 5, 9], palette: [62, 65, 69, 70, 74, 76, 77, 81]},
  A7: {root: 45, voicing: [55, 61, 64, 69], tones: [9, 1, 4, 7], palette: [61, 64, 67, 69, 73, 76, 79, 81]},
  C9: {root: 36, voicing: [52, 58, 62, 67], tones: [0, 4, 7, 10], palette: [60, 64, 67, 70, 72, 74, 76, 79]},
  F: {root: 41, voicing: [52, 57, 60, 67], tones: [5, 9, 0, 4], palette: [60, 65, 67, 69, 72, 76, 77, 81]},
  Gm6: {root: 43, voicing: [52, 58, 62, 67], tones: [7, 10, 2, 4], palette: [62, 64, 67, 70, 74, 76, 79, 82]},
  D69: {root: 38, voicing: [53, 59, 64, 69], tones: [2, 5, 9, 11], palette: [62, 65, 69, 71, 74, 76, 77, 81]},
  Am: {root: 45, voicing: [52, 57, 60, 67], tones: [9, 0, 4, 7], palette: [60, 64, 67, 69, 72, 76, 79, 81]}
}
const verse = ['Dm', 'Gm', 'Bb', 'A7', 'Dm', 'Gm', 'Bb', 'A7']
const bridge = ['Gm', 'C9', 'F', 'Bb', 'Gm6', 'A7', 'Dm', 'A7']
// Thirty-two bars: the street tune twice, the part everybody can sing, the tune again.
export const form = [...verse, ...verse, ...bridge, ...verse]
export const chordAt = bar => harmony[form[((bar % 32) + 32) % 32]]

const tuneA = [
  [[2, 69, 1], [3, 74, 2, 1.1], [6, 77, 3, 1, 'lift'], [10, 76, 1], [11, 74, 3]],
  [[1, 70, 2], [4, 67, 5, .95, 'fall'], [11, 62, 1, .7], [12, 65, 1, .84], [14, 67, 1]],
  [[2, 69, 1], [3, 74, 2, 1.1], [6, 77, 4, 1, 'lift'], [12, 76, 1, .9], [14, 74, 1]],
  [[0, 73, 6, 1, 'fall'], [8, 69, 1, .78], [10, 67, 1, .83], [11, 64, 2], [14, 61, 1, .85]],
  [[0, 62, 3], [5, 65, 1, .76], [6, 69, 3], [10, 72, 1], [11, 74, 4, 1, 'lift']],
  [[1, 74, 1, .76], [2, 77, 2], [6, 79, 4, 1, 'fall'], [11, 77, 1, .8], [12, 74, 2]],
  [[2, 69, 1], [3, 74, 2], [6, 77, 2, 1, 'lift'], [9, 74, 1, .75], [10, 70, 3]],
  [[0, 69, 1], [2, 73, 1], [3, 76, 3, 1, 'lift'], [8, 79, 1, .8], [10, 76, 1], [11, 73, 3]]
]
const tuneB = [
  [[0, 74, 6], [6, 72, 2, .9], [8, 70, 4], [13, 69, 1, .7], [14, 70, 2, .8]],
  [[0, 76, 6], [6, 74, 2, .9], [8, 72, 4], [13, 70, 1, .7], [14, 72, 2, .85]],
  [[0, 77, 4], [5, 76, 1, .7], [6, 77, 2], [8, 81, 5, 1.1, 'lift'], [14, 79, 2, .85]],
  [[0, 77, 3], [3, 74, 3, .9], [6, 70, 2, .85], [8, 74, 7, 1, 'fall']],
  [[2, 70, 2, .85], [4, 74, 2, .9], [6, 76, 4, 1, 'lift'], [10, 74, 2, .85], [12, 70, 4, .9]],
  [[0, 73, 3], [3, 76, 3], [6, 79, 5, 1.1], [12, 76, 2, .85], [14, 73, 2, .8]],
  [[0, 74, 3], [3, 77, 3], [6, 81, 8, 1.15, 'lift'], [14, 77, 2, .8]],
  [[0, 76, 2], [2, 73, 1], [3, 69, 5, 1, 'fall'], [10, 69, 1, .75], [11, 71, 1, .8], [12, 73, 1, .9], [14, 76, 2]]
]
const bassA = [
  [[0, 38, 4], [5, 45, 1, .71], [6, 50, 3], [10, 48, 2], [14, 42, 2, .84]],
  [[0, 43, 5], [6, 38, 2], [9, 41, 1, .7], [10, 43, 3], [14, 45, 1, .8]],
  [[0, 46, 4], [5, 41, 1, .72], [6, 50, 3], [10, 46, 1], [12, 41, 2], [15, 46, 1, .6]],
  [[0, 45, 5], [6, 40, 2], [8, 33, 3], [12, 36, 1, .7], [14, 37, 2]],
  [[0, 38, 5], [6, 45, 2], [9, 50, 1, .8], [10, 48, 3], [14, 45, 2]],
  [[0, 43, 3], [4, 38, 2], [6, 41, 3], [10, 43, 1], [12, 45, 2], [15, 49, 1, .6]],
  [[0, 46, 4], [6, 41, 2], [8, 38, 3], [12, 41, 1, .75], [14, 46, 1]],
  [[0, 45, 4], [5, 40, 1, .75], [6, 45, 2], [8, 43, 2], [10, 40, 2], [12, 37, 3]]
]
const bassB = [
  [[0, 43, 4], [6, 50, 2], [8, 43, 3], [12, 41, 2], [14, 38, 2, .85]],
  [[0, 36, 4], [6, 43, 2], [8, 48, 3], [12, 46, 2], [14, 40, 2, .85]],
  [[0, 41, 4], [6, 48, 2], [8, 45, 3], [12, 41, 2], [14, 40, 2, .85]],
  [[0, 46, 4], [5, 41, 1, .7], [6, 46, 2], [8, 50, 3], [12, 46, 2], [14, 45, 2, .85]],
  [[0, 43, 4], [6, 40, 2], [8, 43, 3], [12, 46, 2], [14, 44, 2, .85]],
  [[0, 45, 4], [6, 40, 2], [8, 33, 4], [14, 37, 2, .9]],
  [[0, 38, 5], [6, 45, 2], [8, 50, 3], [12, 48, 2], [14, 46, 2, .85]],
  [[0, 45, 3], [3, 40, 2, .8], [6, 33, 3], [10, 35, 1, .8], [12, 37, 3]]
]
const comp = [
  [[0, 2, .75], [3, 2, 1], [8, 1, .65], [10, 2, 1], [14, 1, .8]],
  [[2, 2, 1], [6, 2, .78], [11, 3, 1]],
  [[0, 2, .8], [3, 2, 1], [7, 2, .7], [10, 2, 1], [14, 1, .75]],
  [[2, 3, .95], [6, 2, .83], [10, 1, .87], [12, 2, 1]]
]
// The right hand weaves through the rests in the horn part.
const weave = [
  [[0, 65, 1], [1, 69, 1], [13, 72, 1], [14, 69, 2]], [[6, 65, 1], [7, 69, 2], [10, 70, 2]],
  [[0, 65, 1], [1, 62, 1], [10, 69, 1], [11, 72, 2]], [[5, 64, 1], [6, 67, 2], [13, 69, 2], [15, 73, 1]],
  [[2, 64, 1], [3, 65, 2], [8, 69, 1], [9, 67, 1]], [[0, 70, 1], [4, 69, 2], [14, 65, 2]],
  [[0, 65, 2], [8, 62, 1], [12, 65, 1], [14, 69, 2]], [[6, 67, 2], [12, 64, 1], [14, 61, 1], [15, 64, 1]]
]
const weaveB = [
  [[4, 79, 1], [5, 77, 1], [12, 74, 2]], [[4, 79, 1], [5, 77, 1], [12, 76, 2]], [[2, 72, 1], [3, 74, 2], [12, 76, 1], [13, 77, 1]], [[5, 69, 1], [6, 72, 2], [12, 77, 1], [13, 76, 1], [14, 74, 2]],
  [[0, 82, 1], [1, 79, 1], [8, 79, 2]], [[4, 69, 1], [5, 73, 1], [11, 79, 1], [12, 81, 2]], [[4, 69, 1], [5, 72, 1], [10, 76, 2], [12, 74, 1]], [[4, 79, 1], [5, 76, 1], [6, 73, 2], [13, 79, 1]]
]
// Two beats of local call, two of reply: [sixteenth, palette index, length].
export const locals = {
  rail: {lead: 'bass', line: [[0, 0, 1], [1, 0, 1], [4, 2, 1], [5, 4, 2], [8, 2, 1], [9, 2, 1], [12, 4, 1], [13, 6, 2]]},
  ferry: {lead: 'keys', line: [[0, 0, 5], [5, 1, 1], [6, 2, 2], [8, 4, 4], [12, 2, 1], [14, 1, 2]]},
  salt: {lead: 'bass', line: [[0, 0, 3], [3, 2, 4], [8, 4, 3], [11, 2, 2], [14, 0, 2]]},
  glass: {lead: 'keys', line: [[0, 1, 1], [2, 2, 1], [4, 4, 1], [6, 6, 2], [8, 7, 4], [12, 6, 1], [13, 4, 3]]},
  rain: {lead: 'brass', line: [[0, 6, 2], [2, 5, 1], [3, 4, 1], [4, 2, 2], [6, 1, 1], [8, 4, 2], [10, 2, 1], [11, 1, 1], [12, 0, 4]]},
  rope: {lead: 'bass', line: [[0, 0, 2], [3, 2, 2], [6, 0, 2], [8, 1, 2], [11, 4, 2], [14, 2, 2]]}
}

const inChord = (key, chord) => chord.tones.includes(((key % 12) + 12) % 12)
export function below(key, chord, gap = 3) {
  for (let k = key - gap; k > key - 14; k--) if (inChord(k, chord)) return k
  return key - 12
}
export function nearest(key, chord) {
  for (let d = 0; d < 7; d++) { if (inChord(key - d, chord)) return key - d; if (inChord(key + d, chord)) return key + d }
  return key
}

// Two long notes a bar, close enough to the tune that a street can sing it.
const guides = [...tuneA, ...tuneA, ...tuneB, ...tuneA].map(bar => [0, 8].map(half => {
  const own = bar.filter(n => n[0] >= half && n[0] < half + 8)
  return own.length ? own.reduce((a, b) => b[2] > a[2] ? b : a)[1] : null
}))

// Where a bar sits in the form, for anyone who needs the tune.
const at32 = bar => ((bar % 32) + 32) % 32
const section = bar => { const b = at32(bar); return b >= 16 && b < 24 ? {tune: tuneB, bass: bassB, weave: weaveB, n: b % 8, lift: true} : {tune: tuneA, bass: bassA, weave, n: b % 8, lift: false} }

// c: {tier, has:{bass,brass,keys}, near:{bass,brass,keys}, people, place, moving, hush}
// has: they march with you. near: 0..1, heard round the corner before that.
// play(strip, sound, step, level, {key, len, art, rate, pan})
export function street(play, c, bar, i) {
  const s = section(bar), chord = chordAt(bar), tier = c.tier
  beatLayer(play, c, bar, i, s)
  const local = c.place !== 'moon' && locals[c.place] && !s.lift && s.n % 4 === 1 && tier > 0
  if (local && (c.has.bass || c.has.brass || c.has.keys)) trade(play, c, chord, i)
  const busy = {bass: c.has.bass ? 1 : c.near.bass, brass: c.has.brass ? 1 : c.near.brass, keys: c.has.keys ? 1 : c.near.keys}
  // A musician round the corner is already playing the same chart.
  if (busy.bass) lowLine(play, c.has.bass ? tier : 1, s, chord, i, local ? locals[c.place].lead : null)
  if (busy.keys) squeeze(play, c, c.has.keys ? tier : 1, s, chord, bar, i, local, busy.brass > 0)
  if (busy.brass && !local) horn(play, c.has.brass ? tier : 1, s, chord, i)
  if (c.people) voices(play, c, bar, chord, i, s)
}

function lowLine(play, tier, s, chord, i, lead) {
  if (tier === 0) {
    if (i === 0) play('bass', 'bass', i, .8, {key: chord.root, len: 7})
    if (i === 10) play('bass', 'bass', i, .55, {key: chord.root + 7 > 50 ? chord.root - 5 : chord.root + 7, len: 4})
    return
  }
  if (lead === 'bass') return
  for (const [n, key, len, v = 1] of s.bass[s.n]) {
    if (n !== i) continue
    play('bass', 'bass', i, v, {key, len})
    if (tier === 3 && len > 2) play('bass', 'slap', i + 2, v * .5, {key: key < 41 ? key + 12 : key, len: 1})
  }
  if (tier >= 2 && (i === 3 || i === 13)) play('bass', 'bass', i, .3, {key: chord.root + 12, len: 1})
}

function squeeze(play, c, tier, s, chord, bar, i, local, withHorn) {
  if (tier === 0) {
    if (i === 0) chord.voicing.slice(0, 3).forEach((key, j) => play('keys', 'pad', i, .5, {key, len: 14, lag: j * .012}))
    return
  }
  for (const [n, len, v] of comp[s.n % 4]) if (n === i)
    chord.voicing.forEach((key, j) => play('keys', 'reeds', i, v * .36, {key, len, lag: j * .004}))
  if (tier >= 2 && i % 8 === 0) chord.voicing.slice(0, 3).forEach(key => play('keys', 'pad', i, .3, {key: key + (tier === 3 ? 12 : 0), len: 7}))
  if (local) return
  // With no horn in earshot Sol only hints at the tune. The top line stays open.
  for (const [n, key, len, v = 1] of s.weave[s.n]) if (n === i) {
    play('keys', 'reeds', i, v * .72, {key, len})
    if (tier === 3) play('keys', 'reeds', i, v * .38, {key: below(key, chord), len})
  }
  if (!withHorn && c.has.keys && s.n % 2 === 0) for (const [n, key, len, v = 1] of s.tune[s.n].slice(0, 3))
    if (n === i) play('keys', 'reeds', i, v * .5, {key: key - 12, len})
}

function horn(play, tier, s, chord, i) {
  for (const [n, key, len, v = 1, art] of s.tune[s.n]) {
    if (n !== i) continue
    if (tier === 0) { if (s.n % 4 < 2) play('brass', 'mute', i, v * .6, {key, len, art}); continue }
    play('brass', tier === 3 ? 'roar' : 'brass', i, v, {key, len, art})
    if (tier >= 2 && len > 1) play('brass', 'brass', i, v * .5, {key: below(key, chord), len, pan: .25, lag: .012})
    if (tier === 3) play('brass', 'roar', i, v * .36, {key: below(below(key, chord), chord), len, pan: -.3, lag: .019})
  }
  if (tier === 3 && s.n === 7 && i >= 12) play('brass', 'roar', i, .6 + (i - 12) * .1, {key: [69, 71, 73, 76][i - 12], len: 1, pan: .3})
}

function voices(play, c, bar, chord, i, s) {
  const size = Math.min(1, c.people / 30), b = at32(bar)
  if (c.tier >= 1 && (i === 4 || i === 12)) {
    const few = Math.min(4, Math.ceil(c.people / 2))
    if (c.people < 8) for (let j = 0; j < few; j++) play('crowd', 'clap', i, .34, {pan: -.7 + 1.4 * ((j * 5 + i) % 7) / 6, lag: .004 + .011 * ((j * 3 + bar) % 5)})
    else play('crowd', c.people > 20 ? 'claps-many' : 'claps-few', i, .42 + .3 * size)
  }
  if (c.tier === 3 && c.people > 5 && (i === 6 || i === 14)) play('crowd', 'claps-few', i, .28 + .2 * size, {rate: 1.12})
  if (c.hush) return
  if (c.tier === 2 && i % 8 === 0 && c.people > 3 && (s.lift || b % 4 > 1)) {
    const top = guides[b][i / 8] ?? chord.voicing[3]
    const key = top > 74 ? top - 12 : top
    play('crowd', 'oh', i, .4 + .4 * size, {key: nearest(key, chord), len: 7})
    if (c.people > 10) play('crowd', 'oh', i, .3 + .3 * size, {key: below(nearest(key, chord), chord), len: 7})
  }
  if (c.tier === 3 && c.people > 3 && i % 8 === 0) {
    const top = guides[b][i / 8]
    if (top) {
      play('crowd', 'ah', i, .5 + .4 * size, {key: top > 77 ? top - 12 : top, len: 7})
      play('crowd', 'oh', i, .34 + .3 * size, {key: below(top > 77 ? top - 12 : top, chord), len: 7})
    }
  }
  if (c.tier === 3 && c.people > 8 && b % 4 === 3 && (i === 8 || i === 12)) play('crowd', 'gang-hey', i, i === 12 ? .62 : .44, {rate: i === 12 ? 1.06 : 1})
  if (c.tier >= 2 && c.people > 6 && c.moving && i % 4 === 0) play('crowd', 'stomp', i, (.12 + .2 * size) * (i % 8 ? .8 : 1))
}

// The other two join in for the local phrase: the one who knows it calls.
function trade(play, c, chord, i) {
  const {lead, line} = locals[c.place]
  const here = ['bass', 'brass', 'keys'].filter(n => c.has[n])
  const first = here.includes(lead) ? lead : here[0]
  const second = here.find(n => n !== first && n !== 'bass') ?? here.find(n => n !== first) ?? first
  const voice = i < 8 ? first : second
  for (const [n, index, len] of line) {
    if (n !== i) continue
    const key = chord.palette[index]
    play('drums', 'wood', i, .22, {rate: .68 + index * .085})
    if (voice === 'bass') play('bass', 'bass', i, 1.05, {key: key - 24, len})
    if (voice === 'keys') play('keys', 'reeds', i, .9, {key, len})
    if (voice === 'brass') play('brass', c.tier === 3 ? 'roar' : 'brass', i, .95, {key, len, art: len > 2 ? 'lift' : undefined})
    if (c.tier === 3 && voice !== 'bass') play(voice, voice === 'keys' ? 'reeds' : 'brass', i, .45, {key: below(key, chord), len, pan: .2})
  }
}

const press = [.2, .28, .36, .46, .58, .7, .84, 1]
// Drums. Tap is Mara's foot and the hoop. Every step up gives her more hands,
// and the beats themselves stay open enough for the player to own them.
function beatLayer(play, c, bar, i, s) {
  const hit = (name, level, rate = 1, lag = 0, pan) => play('drums', name, i, level, {rate, lag, pan})
  const t = c.tier, odd = bar & 1
  if (t === 0) {
    if (i === 0) hit('foot', .62)
    if (i === 8) hit('foot', .46, 1.04)
    if (i === 4 || i === 12) hit('rim', .27, i === 4 ? 1 : .94)
    if (i === 14 && odd) hit('ghost', .2, 1.05)
    if (i % 4 === 2) hit('shaker', .09, 1.1)
    return
  }
  if (i === 0) hit('foot', .5)
  if (i === 8) hit('foot', .4)
  if (i === 6 || (i === 11 && !odd)) hit('foot', .27, 1.1)
  if (i === 4 || i === 12) { hit('snare', t === 1 ? .2 : .29, 1, .01); if (t > 1) hit('rim', .12) }
  if (i === 3 || i === 10 || (i === 14 && !odd)) hit(i === 10 ? 'tomLow' : 'tomHigh', i === 3 ? .24 : .19, i === 10 ? .9 : .98, .004)
  if (i % 2 === 0 || t > 1) hit('shaker', (i % 4 === 2 ? .2 : i % 2 ? .085 : .11) * (t === 1 ? .8 : 1), i % 4 === 2 ? .92 : 1.2, .003, .3)
  if (t >= 2) {
    if ([1, 7, 9, 13, 15].includes(i)) hit('ghost', i === 7 || i === 15 ? .2 : .13, 1.04, .008)
    if (i % 4 === 2) hit('tambourine', .12, 1, .004, -.34)
    if (i === 0 && s.n === 0) hit('crash', t === 3 ? .3 : .2)
    if (i === 0 || (i === 11 && odd)) hit('boom', t === 3 ? .55 : .34)
    if (s.n === 7 && i >= 8) hit('snare', press[i - 8] * .22, 1 + .012 * i, 0)
  }
  if (t === 3) {
    if ([3, 6, 8, 14].includes(i)) hit('boom', i === 8 ? .42 : .25, i === 8 ? 1 : 1.12)
    if (i % 4 === 0) hit('ride', .15, 1, 0, .4)
    if (i % 4 === 2) hit('ride', .09, 1.1, 0, .4)
    if ([2, 5, 10].includes(i)) hit('snare', .13, 1.08, .006)
    if (s.n % 4 === 3 && i >= 12) hit('tomHigh', .3, 1.2 - .1 * (i - 12))
  }
  localDrums(hit, c.place, i, odd)
}
function localDrums(hit, place, i, odd) {
  if (place === 'moon' && [2, 5, 8, 11, 14].includes(i)) hit('wood', .1, i % 2 ? 1.08 : .84, .01, -.4)
  if (place === 'copper' && [0, 3, 6, 10, 12].includes(i)) hit('steel', .13, i === 10 ? 1.334 : 1, .006, -.3)
  if (place === 'rail' && [0, 1, 8, 9].includes(i)) hit('steel', i % 8 ? .08 : .13, .5, 0, i < 8 ? -.45 : .45)
  if (place === 'ferry' && (i === 0 || i === 6 || i === 12)) hit('tomLow', .16, .62, .01, -.3)
  if (place === 'salt' && (i === 3 || i === 7 || i === 11)) hit('wood', .13, .52, .004, .42)
  if (place === 'rain' && (i * 7 + odd * 3) % 5 < 2) hit('wood', .06 + .015 * (i % 3), 1.5 + (i * 5 % 7) * .12, .005, ((i * 5) % 9) / 5 - .8)
  if (place === 'rope' && [0, 3, 6, 8, 11, 14].includes(i)) hit('wood', .13, i % 8 ? .9 : .7, .004, i < 8 ? .4 : -.4)
}
// Glass Hill rings its own panes. Pitched, so it lives with the notes.
export function districtChime(play, place, bar, i, tier) {
  if (place !== 'glass' || i % 3 || tier < 1) return
  const chord = chordAt(bar)
  play('street', 'glass', i, .16, {key: chord.palette[(i / 3 + bar) % 8] + 12, len: 3, pan: (i / 8) - .9})
}

// --- Sol's waltz: four bars of three over the same twelve beats ------------
const dance = [
  {chord: 'Dm', line: [[0, 69, 4], [4, 74, 4, .9], [8, 77, 4, .95]], under: [[0, 62, 12]]},
  {chord: 'Gm', line: [[0, 79, 7, 1.1], [8, 77, 2, .85], [10, 74, 2, .8]], under: [[0, 70, 8], [8, 67, 4]]},
  {chord: 'A7', line: [[0, 76, 4], [4, 73, 4, .9], [8, 79, 4, 1]], under: [[0, 67, 8], [8, 64, 4]]},
  {chord: 'Dm', line: [[0, 77, 4, 1.05], [4, 76, 2, .8], [6, 77, 2, .8], [8, 74, 4]], under: [[0, 65, 8], [8, 69, 4]]}
]
export function waltz(play, c, bar, i) {
  const part = dance[bar % 4], chord = harmony[part.chord]
  if (i === 0) { play('drums', 'foot', i, .5); play('drums', 'boom', i, .3); play('keys', 'reeds', i, .55, {key: chord.root + 12, len: 3}) }
  if (i === 4 || i === 8) {
    play('drums', 'ghost', i, .26); play('drums', 'tambourine', i, .11, {pan: -.3})
    chord.voicing.slice(1).forEach((key, j) => play('keys', 'reeds', i, .34, {key, len: 2, lag: j * .004}))
    if (c.people) play('crowd', c.people > 8 ? 'claps-few' : 'clap', i, .22, {rate: 1.1})
  }
  for (const [n, key, len, v = 1] of part.line) if (n === i) {
    play('keys', 'reeds', i, v * .95, {key, len})
    play('keys', 'reeds', i, v * .34, {key: key + 12, len})
  }
  for (const [n, key, len] of part.under) if (n === i) {
    if (c.has.brass) play('brass', 'mute', i, .6, {key, len})
    if (c.people > 4 && !c.hush) play('crowd', 'oh', i, .5, {key, len})
  }
  if (c.has.bass && i === 0) play('bass', 'bass', i, 1, {key: chord.root, len: 6})
  if (c.has.bass && i === 8 && bar % 2) play('bass', 'bass', i, .6, {key: chord.root + 7 > 50 ? chord.root - 5 : chord.root + 7, len: 3})
}

// --- The Registrar. Straight, unswung, a half step from comfortable --------
const form7b = [
  [[0, 50, 3], [4, 51, 2], [8, 50, 2], [10, 45, 2], [12, 44, 3]],
  [[0, 45, 3], [4, 44, 2], [6, 45, 2], [8, 50, 6]]
]
// c.watch: {near: 0..1, alarm: 0..1, pan}
export function office(play, c, bar, i) {
  const {near, alarm, pan, himself} = c.watch
  if (near < .04 || i & 1) return
  const tick = i % 4 === 0 || alarm > 0
  if (tick) play('clerk', 'pencil', i, (i % 8 ? .3 : .46) * near * (1 + alarm * .6), {key: (i % 8 ? 62 : 74) + (alarm ? 1 : 0), straight: true, pan})
  if (!himself && !alarm && near < .4) return
  for (const [n, key, len] of form7b[bar & 1]) if (n === i) {
    play('clerk', 'oboe', i, .7 * near, {key, len, straight: true, pan})
    if (alarm) play('clerk', 'oboe', i, .42 * near, {key: key + 11, len: 1.4, straight: true, pan})
  }
  if (himself && i === 14 && bar & 1) play('clerk', 'stamp', i, .34 * near, {straight: true, pan})
}

// A bar to walk in on. Everyone else listens.
export const entrances = {
  bass: [[0, 38, 3], [3, 45, 2], [6, 50, 2], [8, 48, 1], [9, 45, 1], [10, 41, 1], [12, 38, 4], [12, 50, 3, .62]],
  brass: [[0, 69, 1], [2, 74, 1], [3, 77, 5, 1, 'lift'], [9, 81, 1], [10, 79, 1], [11, 77, 2, 1, 'fall'], [14, 74, 2]],
  keys: [[0, 65, 1], [1, 69, 1], [2, 72, 2], [4, 76, 2], [6, 77, 3], [10, 76, 1], [11, 72, 1], [12, 69, 4]]
}

// --- Sets ------------------------------------------------------------------
const voicesOf = {bass: [[0, 0], [2, 1], [4, 2], [2, 1]], brass: [[2, 0], [4, 1], [6, 2], [4, 1]], keys: [[4, 0], [6, 1], [5, 2], [2, 1]]}
// The opener's call: the rhythm is the game's, the notes climb with each round.
export function call(play, kind, pattern, round, bar) {
  const chord = chordAt(bar), notes = voicesOf[kind] ?? voicesOf.brass
  pattern.forEach((beat, j) => {
    const step = Math.round(beat * 4), next = pattern[j + 1] ?? 4
    const index = Math.min(7, notes[j % 4][0] + (round === 2 ? 1 : 0) + (round === 1 && j > 1 ? 1 : 0))
    const key = chord.palette[index], len = Math.min(5, (next - beat) * 4 - .4)
    if (kind === 'bass') { play('bass', 'slap', step, 1.1, {key: key - 24, len}); play('bass', 'bass', step, .7, {key: key - 12, len}) }
    else if (kind === 'keys') [0, -12].forEach(o => play('keys', 'reeds', step, o ? .55 : 1, {key: key + o, len}))
    else play('brass', 'roar', step, 1.05, {key, len, art: j === 2 ? 'lift' : undefined})
  })
}
// Under a call the rest of the band holds its breath. Under the answer it
// marks the floor, so the player's drum is the loudest thing on the stage.
export function floor(play, c, bar, i, mine) {
  const chord = chordAt(bar)
  if (i % 4 === 0) play('drums', 'shaker', i, .12)
  if (i === 0) play('drums', 'foot', i, .4)
  if (i === 8) play('drums', 'foot', i, .26)
  if (mine) {
    if (i === 0 && c.has.bass) play('bass', 'bass', i, .7, {key: chord.root, len: 6})
    if (i === 0 && c.has.keys) chord.voicing.slice(0, 3).forEach(key => play('keys', 'pad', i, .34, {key, len: 14}))
    if ((i === 4 || i === 12) && c.people) play('crowd', c.people > 8 ? 'claps-few' : 'clap', i, .26)
  } else if (i === 14) play('drums', 'ghost', i, .2)
}
// The last hit, then the square plays the player's own rhythm back at them.
export function ending(play, c, rhythm, people) {
  const chord = harmony.D69
  play('drums', 'boom', 0, .9); play('drums', 'crash', 0, .42); play('drums', 'snare', 0, .4)
  play('bass', 'bass', 0, 1.15, {key: 38, len: 13, need: 'bass'})
  chord.voicing.forEach((key, j) => play('keys', 'reeds', 0, .5, {key, len: 12, lag: j * .012, need: 'keys'}))
  for (const [key, level] of [[74, 1], [69, .6], [65, .5]]) play('brass', 'roar', 0, level, {key, len: 12, need: 'brass', pan: (key - 70) / 16})
  if (people > 2) for (const key of [62, 69, 74]) play('crowd', 'ah', 0, .5, {key, len: 10})
  for (let j = 0; j < 8; j++) play('drums', 'snare', 8 + j, press[j] * .22)
  const steps = [...rhythm]
  steps.forEach((beat, j) => {
    const step = 16 + Math.round(beat * 4), last = j === steps.length - 1, v = .7 + j * .06
    play('drums', 'tomLow', step, .5); play('drums', 'snare', step, .3)
    if (people) play('crowd', people > 8 ? 'claps-many' : 'clap', step, .6)
    const key = [62, 65, 69, 72, 74, 77, 79, 81][Math.min(7, j)]
    play('brass', 'roar', step, v, {key, len: 1.2, need: 'brass'})
    play('keys', 'reeds', step, v * .7, {key: key - 12, len: 1.2, need: 'keys'})
    play('bass', 'slap', step, v, {key: last ? 45 : 38 + (j % 2) * 7, len: 1.2, need: 'bass'})
  })
  // The button. One short chord, home.
  play('drums', 'boom', 32, 1); play('drums', 'crash', 32, .3); play('drums', 'tomLow', 32, .6, {rate: .82})
  for (const key of [62, 65, 69, 74]) { play('keys', 'reeds', 32, .5, {key, len: 2, need: 'keys'}); play('brass', 'roar', 32, .45, {key: key + (key < 69 ? 12 : 0), len: 2, need: 'brass', pan: (key - 68) / 14}) }
  play('bass', 'slap', 32, 1.1, {key: 38, len: 3, need: 'bass'})
  if (people > 2) play('crowd', 'gang-hey', 32, .8)
}
