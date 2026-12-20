// A pretend pair of hands for the rules: it walks real streets and hits the
// drum with a chosen amount of care. Used by the tests and by tools/game-nights.mjs.
import {createGame} from '../src/game/index.mjs'
import {random, dist} from '../src/game/geo.mjs'
import {walkRoute} from '../src/map.mjs'

export const DT = 1 / 60, BEATS = DT * 112 / 60

export function player({seed = 1, save = null, storage = null, now = 0, care = .03, drum = 1, hurry = false, frame = DT} = {}) {
  const game = createGame({seed, save, storage, now})
  const rnd = random(seed * 977 + 5), step = frame * 112 / 60
  const self = {
    game, state: game.state, beat: 0, time: 0, events: [], drum, hurry, way: [], goal: null, onEvent: null,
    // Aim for each beat and miss by about `care` beats, like a person would.
    due: null
  }
  const slip = () => (rnd() + rnd() + rnd() - 1.5) / 1.5 * care * 1.8
  const plan = () => { self.due = (Math.floor(self.beat) + 1) + slip() }
  self.tick = (n = 1) => {
    for (let k = 0; k < n; k++) {
      let x = 0, y = 0
      const lead = self.state.lead
      if (self.goal) {
        while (self.way.length && dist(lead, self.way[0]) < 9) self.way.shift()
        const to = self.way[0]
        if (to) { const d = dist(lead, to) || 1; x = (to.x - lead.x) / d; y = (to.y - lead.y) / d }
      }
      self.beat += step
      self.time += frame
      game.step(frame, {x, y, hurry: self.hurry, beat: self.beat})
      const set = self.state.set
      if (self.drum > 0 && set && set.mine && set.pattern.length && set.phase === 'answer') {
        // In an answer, play the phrase that was just heard.
        const at = self.beat - set.start - (set.bar - 1) * 4
        set.pattern.forEach((b, i) => { if (!set.hits[i] && at >= b + (self.slips?.[i] ?? 0) && at < b + .24) { game.hit(self.beat); self.slips = set.pattern.map(slip) } })
      } else if (self.drum > 0) {
        if (self.due === null || self.due < self.beat - 1) plan()
        if (self.beat >= self.due) { if (rnd() < self.drum) game.hit(self.beat); plan() }
      }
      for (const e of game.drain()) { self.events.push({...e, at: self.time}); self.onEvent?.(e) }
    }
    return self
  }
  self.to = p => { self.goal = p; self.way = p ? walkRoute(self.state.lead, p).slice(1) : []; return self }
  self.wait = beats => self.tick(Math.ceil(beats / step))
  // Walk there, with a limit that no real route should ever need.
  self.walk = (p, {within = 12, limit = 240} = {}) => {
    self.to(p)
    const end = self.time + limit
    let last = {...self.state.lead}, stuck = 0
    while (dist(self.state.lead, p) > within && self.time < end) {
      self.tick()
      if (self.state.set) break
      if (dist(last, self.state.lead) > 30) { last = {x: self.state.lead.x, y: self.state.lead.y}; stuck = 0 }
      else if (++stuck > 200 / (frame / DT)) { self.to(p); stuck = 0 }
    }
    self.to(null)
    return dist(self.state.lead, p) <= within
  }
  self.until = (test, beats = 64) => {
    for (let i = 0; i < beats / step; i++) { if (test(self.state)) return true; self.tick() }
    return !!test(self.state)
  }
  self.pick = (...ids) => {
    const options = self.state.talk?.options ?? []
    const id = ids.find(i => options.some(o => o.id === i))
    return id ? game.choose(id) : false
  }
  self.saw = (type, match = {}) => self.events.filter(e => e.type === type && Object.entries(match).every(([k, v]) => e[k] === v))
  return self
}

// Wins over the whole band from the front door, the way the story intends.
export function formBand(b) {
  const {game, state} = b
  b.walk({x: 0, y: 1430})
  b.until(s => s.profile.bonds.bass.level > 0, 60) || (b.walk({x: 0, y: 1430}), game.call(), b.pick('plain'))
  const drum = b.drum
  b.walk({x: -200, y: 1010})
  b.until(s => s.prompt?.id === 'brass', 8)
  game.call()
  b.pick('promise')
  b.drum = 0
  b.walk({x: 560, y: 1240})
  b.until(() => b.saw('scene', {id: 'cat', phase: 'end'}).length, 60)
  b.walk({x: 430, y: 1000})
  b.until(s => s.prompt?.id === 'keys', 8)
  game.call()
  b.pick('button')
  b.drum = drum
  return state.band.every(m => m.joined)
}
