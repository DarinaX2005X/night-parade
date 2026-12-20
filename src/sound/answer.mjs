// The bar the listener plays back. No sound and no screen here: which notes of
// the song are asked for, when each round begins, and when the band goes on.
import {tidy} from './tune.mjs'

export const GATE = 20      // the beat after the first verse, where the band waits
const SLOTS = [0, 1, 2, 3, .5, 1.5, 2.5] // the order in which empty places are filled
const FEW = 4, MANY = 5     // a first-timer can hold this many strokes in mind

// Four or five strokes in one bar, from the song's own notes. The opening bar
// is the tune people recognise, so it wins unless another bar is easier to play.
export function phraseOf(song) {
  const {notes, lead, mood} = tidy(song)
  const bars = [0, 1, 2, 3].map(b => notes.filter(n => Math.floor(n.at / 4) === b)
    .map(n => ({at: Math.round((n.at - b * 4) * 2) / 2, degree: n.degree, len: n.len}))
    .filter(n => n.at <= 3))                     // the bar ends with a breath
  const ease = (list, b) => (list.length >= FEW && list.length <= MANY ? 6 : -Math.abs(list.length - FEW)) +
    (list[0]?.at === 0 ? 2 : 0) - list.filter(n => n.at % 1).length * .8 - b * .9
  const best = bars.reduce((a, _, b) => ease(bars[b], b) > ease(bars[a], a) ? b : a, 0)
  let picked = [...bars[best]]
  // Too busy: keep the strokes a foot would tap, then the long ones.
  if (picked.length > MANY) picked = picked.sort((a, b) => (a.at % 1) - (b.at % 1) || b.len - a.len || a.at - b.at).slice(0, MANY)
  // Too sparse: borrow from the other bars, then repeat the nearest note.
  const free = at => !picked.some(n => n.at === at)
  for (const at of SLOTS) {
    if (picked.length >= FEW && !free(0)) break
    if (!free(at)) continue
    const same = bars.flat().find(n => n.at === at)
    const near = picked.length ? picked.reduce((a, n) => Math.abs(n.at - at) < Math.abs(a.at - at) ? n : a) : notes[0]
    picked.push({at, degree: (same ?? near).degree, len: .5})
  }
  picked.sort((a, b) => a.at - b.at)
  picked = picked.slice(0, MANY + 1)
  picked.forEach((n, i) => { n.len = Math.min(n.len, (picked[i + 1]?.at ?? 4) - n.at, 1) })
  return {lead, mood, notes: picked}
}

// How far from the note still counts. Measured in time, because a quick song
// should not ask for quicker hands.
export const kindness = bpm => Math.max(.24, Math.min(.42, .17 * bpm / 60))

// Rounds start on bar lines. The lead plays, then the listener has a bar. If
// it does not come off, the phrase is played twice before the next turn, so
// there is longer to read it. Nobody is kept: without a tap the band moves on.
export function createTurn(song, {bpm = 112, gate = GATE, rounds = 4} = {}) {
  const phrase = phraseOf(song), n = phrase.notes.length, near = kindness(bpm), need = Math.ceil(n * .6)
  const self = {
    phrase, need, phase: 'before', round: 0, start: gate, turn: gate + 4, hits: phrase.notes.map(() => false),
    good: false, played: false, taps: 0, on: null, rhythm: []
  }
  let idle = 0, skip = false, best = []
  const out = []
  function round(at, twice) {
    Object.assign(self, {phase: 'call', round: self.round + 1, start: at, turn: at + (twice ? 8 : 4), hits: phrase.notes.map(() => false), taps: 0, twice})
    out.push({type: 'round', at, twice, guide: self.round > 1})
  }
  function go(at) {
    Object.assign(self, {phase: 'on', on: at, rhythm: best.map(i => phrase.notes[i].at)})
    out.push({type: 'go', at, rhythm: self.rhythm, good: self.good})
  }
  const landed = () => self.hits.flatMap((h, i) => h ? [i] : [])
  return Object.assign(self, {
    // Call every frame with the beat of the performance. Returns what to play next.
    step(t) {
      out.length = 0
      if (self.phase === 'on') return out
      if (self.phase === 'before') { if (t >= gate - 1) skip ? go(gate) : round(gate, false); return out }
      if (skip) { go(Math.max(self.start, Math.ceil((t + .6) / 4) * 4)); return out }
      if (self.phase === 'call' && t >= self.turn - near) self.phase = 'turn'
      if (self.phase === 'turn' && t >= self.turn + 3 + near + .02) {
        const now = landed()
        if (now.length > best.length) best = now
        if (self.taps) self.played = true
        idle = self.taps ? 0 : idle + 1
        self.good = now.length >= need
        if (self.good || idle > 1 || self.round >= rounds) go(self.turn + 4)
        else round(self.turn + 4, true)
      }
      return out
    },
    // A touch at beat t. Says which stroke it landed on, or -1.
    tap(t) {
      if (self.phase !== 'turn' && !(self.phase === 'call' && t >= self.turn - near)) return -1
      self.taps++
      let i = -1, far = near + 1e-9
      phrase.notes.forEach((note, k) => { const d = Math.abs(self.turn + note.at - t); if (!self.hits[k] && d <= far) { far = d; i = k } })
      if (i >= 0) self.hits[i] = true
      return i
    },
    listen() { skip = true }
  })
}
