// The first minutes are staged, one short line at a time. Nothing here blocks:
// a player who wanders off simply finds the next thing a little later.
import {dist} from './geo.mjs'
import {kinds} from './profile.mjs'

const order = ['window', 'hit', 'walk', 'kai', 'power', 'road', 'fork', 'stage', 'done']

export function createIntro(game) {
  const {state, p, profile, lead, houses, doors} = game
  // The first time each new thing turns up, one line says what it is for.
  const lessons = {
    brass: {key: 'brass', text: 'Inez reaches the top floors, and round corners'},
    keys: {key: 'keys', text: 'Sol’s waltz makes anybody dance. Clerks too'},
    beam: {key: 'walk', text: 'Out of the light. Any corner will do'}
  }
  let lesson = null
  let step = p.intro && !p.flags.veteran ? 'window' : 'done', age = 0, hits = 0, nana = -1, told = {}
  if (step !== 'done') {
    // One lit window, a little way ahead, where the eye already is.
    nana = houses.reduce((best, h, i) => h.district === 'moon' && h.kind !== 'tall' &&
      (best < 0 || dist(doors[i], {x: 140, y: 1540}) < dist(doors[best], {x: 140, y: 1540})) ? i : best, -1)
    game.awake[nana] = Math.max(game.awake[nana], .8)
  }
  const go = to => { step = to; age = 0; show() }
  const once = (id, fn) => { if (!told[id]) { told[id] = true; fn() } }
  function show() {
    const hints = {
      hit: {key: 'drum', text: 'Hit the drum as the window pulses'},
      walk: {key: 'walk', text: 'Walk up the lane'},
      kai: {key: 'drum', text: 'Four steady hits for Kai'},
      power: {key: 'bass', text: 'Let Kai knock on the street'},
      fork: {key: 'walk', text: 'Pick a way over the water'}
    }
    state.hint = lesson ? lessons[lesson.id] : hints[step] ?? null
    state.intro = step === 'done' ? null : {step, n: order.indexOf(step), of: order.length - 1, window: nana}
  }
  function finish() {
    if (step === 'done') return
    p.intro = false
    profile.touch()
    go('done')
    game.emit('intro', {done: true})
  }
  function first() {
    // Whatever the timing was, the first hit opens the street.
    const near = houses.map((h, i) => i).filter(i => houses[i].kind !== 'tall' && dist(doors[i], lead) < 420)
      .sort((a, b) => dist(doors[a], lead) - dist(doors[b], lead)).slice(0, 3)
    for (const i of new Set([nana, ...near])) game.rouse(i, 1.2, {sure: true, high: true})
  }
  show()
  return {
    // Until the first hit or the first step, the street stays as it was found.
    get dark() { return (step === 'window' || step === 'hit') && lead.y > 1635 },
    hit() {
      hits++
      if (step === 'window' || step === 'hit') {
        first()
        go('walk')
        game.say('nana', 'Well, I’m up now. So is Mr. Pell. Go on, get the others.', {name: 'Nana Bea', now: true, x: houses[nana].x, y: houses[nana].y})
      }
    },
    power(kind) {
      if (step === 'power' && kind === 'bass') go('road')
      if (lesson?.id === kind) { lesson = null; show() }
    },
    get teaching() { return ['window', 'hit', 'kai', 'power', 'fork'].includes(step) },
    teach(id) {
      if (!lessons[id] || !profile.once('lesson:' + id)) return
      lesson = {id, left: 30}
      show()
    },
    played() { finish() },
    skip() {
      if (step === 'done') return false
      game.hush()
      finish()
      return true
    },
    objective() {
      if (step === 'window' || step === 'hit') return {title: 'Hit the drum', detail: 'On the beat, under the one lit window.', target: null}
      if (step === 'fork' && kinds.length) return {title: 'Cross to the Moon Shell', detail: 'Copper Bridge is short and weak. Lantern Quay is long and sure.', target: {x: 0, y: 130}, quest: 'stage'}
      if (step === 'stage') return {title: 'Play the Moon Shell', detail: 'Walk onto the stage. Dot will want paying.', target: {x: 0, y: 130}, quest: 'stage'}
      return null
    },
    step(dt, beats) {
      if (game.registry.clerks.some(c => c.lit)) this.teach('beam')
      if (lesson && (lesson.left -= beats) <= 0) { lesson = null; show() }
      if (step === 'done') return
      age += beats
      if (step === 'window') {
        if (age > 1.2) once('nana', () => game.say('nana', 'Mara? You left your sticks here again. Catch, love.', {name: 'Nana Bea', x: houses[nana].x, y: houses[nana].y}))
        if (age > 4) go('hit')
        if (lead.y < 1500) go('hit')
      }
      if (step === 'hit') {
        if (age > 14) once('nudge', () => game.say('nana', 'You hit it with the sticks, love. The round bit.', {name: 'Nana Bea', x: houses[nana].x, y: houses[nana].y}))
        // Someone who only walks still gets the street, from a neighbour with a saucepan.
        if (age > 24 || lead.y < 1420 || p.members.includes('bass')) { first(); go('walk') }
      }
      if (step === 'walk' && dist(game.member('bass'), lead) < 250) go(p.members.includes('bass') ? 'power' : 'kai')
      if ((step === 'kai' || step === 'walk') && p.members.includes('bass')) go('power')
      if (['walk', 'kai', 'power'].includes(step) && (lead.y < 1110 || step === 'power' && age > 26)) go('road')
      // The water is a choice worth making once there is a parade to take over it.
      if (step === 'road' && (lead.y < 880 || lead.y < 1200 && p.members.length === 3)) go('fork')
      if (step === 'fork') {
        if (age > 1) once('fork', () => {
          const kai = p.members.includes('bass')
          game.say(kai ? 'bass' : 'drum', kai ? 'Left’s Copper Bridge. Short, and it groans. Right’s the quay. Slow, and it doesn’t.' :
            'Copper Bridge on the left, quick and creaky. Lantern Quay on the right.')
        })
        if (lead.y < 530 || Math.abs(lead.x) > 720) go('stage')
      }
      if (step === 'stage' && (Math.abs(lead.x) > 1400 || lead.y < -900 || lead.y > 2300 || age > 220)) finish()
    }
  }
}
