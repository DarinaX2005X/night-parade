// Eight bars in front of the people you brought. The opener plays a bar, you
// answer it on the drum, and the last two bars belong to everybody.
import {inside} from './geo.mjs'

export const BARS = 8
// Hits in beats from the top of the bar. Two of each, so a set never repeats itself.
export const phrases = {
  bass: [[0, 1, 2, 3], [0, 1, 2.5, 3], [0, 1.5, 2, 3]],
  brass: [[0, .5, 1, 3], [0, 1, 1.5, 2], [.5, 1, 2, 3]],
  keys: [[0, 1.5, 2.5, 3], [0, 1, 2, 2.5], [0, 2, 2.5, 3]],
  drum: [[0, 1, 2, 3], [0, 1, 2, 3], [0, 1, 2, 3]]
}
const WINDOW = .24

export function seats(venue, n) {
  const list = []
  for (let row = 0; list.length < n && row < 9; row++) {
    const per = 7 + row
    for (let i = 0; i < per && list.length < n; i++) {
      const x = venue.x + (i - (per - 1) / 2) * 46 + (row % 2 ? 9 : -5), y = venue.y + 118 + row * 33 + Math.abs(i - (per - 1) / 2) * -3
      if (inside(x, y)) list.push({x, y})
    }
  }
  return list
}

export function createSet({venue, opener, band, beat, listeners}) {
  // Start on the next bar line so the count-in is the music's own.
  const start = Math.ceil((beat + 2) / 4) * 4
  const self = {
    venue: venue.id, name: venue.venue, opener, phase: 'count', bar: 0, bars: BARS, listeners, start,
    pattern: [], hits: [], mine: false, score: 0, possible: 0, grade: 0, band
  }
  let written = []

  function open(bar) {
    self.bar = bar
    const call = bar <= 6 && bar % 2 === 1
    if (bar > 6) {
      self.phase = 'all'; self.mine = true; self.pattern = [0, 1, 2, 3]
    } else if (opener === 'drum') {
      // Mara opens: what she plays is what the square claps back.
      self.phase = call ? 'lead' : 'echo'
      self.mine = call
      self.pattern = call ? [] : written.length ? written : [0, 2]
      if (call) written = []
    } else {
      self.phase = call ? 'call' : 'answer'
      self.mine = !call
      if (call) self.pattern = phrases[opener][(bar - 1) / 2]
    }
    self.hits = self.pattern.map(() => 0)
    if (self.phase === 'answer' || self.phase === 'all') self.possible += self.pattern.length * 2
    if (self.phase === 'lead') self.possible += 8
  }
  // Returns a quality when the phrase claims the hit, or null to judge it on the beat.
  self.hit = at => {
    if (!self.mine || self.phase === 'count') return null
    const p = at - self.start - (self.bar - 1) * 4
    if (self.phase === 'lead') {
      const snap = Math.round(p * 2) / 2
      if (snap < 0 || snap >= 4 || Math.abs(p - snap) > .2) return 'off'
      if (written.includes(snap)) return 'good'
      written = [...written, snap].sort((a, b) => a - b)
      self.pattern = written
      self.hits = written.map(() => 2)
      if (written.length <= 4) self.score += 2
      return Math.abs(p - snap) < .12 ? 'perfect' : 'good'
    }
    let best = -1, near = WINDOW
    self.pattern.forEach((b, i) => {
      const d = Math.abs(b - p)
      if (!self.hits[i] && d < near) { near = d; best = i }
    })
    if (best < 0) return 'off'
    const perfect = near < .12
    self.hits[best] = perfect ? 2 : 1
    self.score += perfect ? 2 : 1
    return perfect ? 'perfect' : 'good'
  }
  // Moves on by the bar. Returns the new phase when it changes.
  self.step = at => {
    const bar = Math.floor((at - self.start + .24) / 4) + 1
    if (bar < 1 || bar === self.bar) return null
    if (bar > BARS) {
      if (self.phase === 'bow') return null
      self.phase = 'bow'
      self.mine = false
      const share = self.score / Math.max(1, self.possible)
      self.grade = share >= .68 ? 3 : share >= .34 ? 2 : 1
      return 'bow'
    }
    open(bar)
    return self.phase
  }
  return self
}
