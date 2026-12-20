// What to do next, and what is worth doing after that. The journal always has
// one near thing and one far thing, and it never lists a job that cannot be done.
import {districts} from '../districts.mjs'
import {achievements, bondGives, bondLevels, ranks, starsAt} from './catalog.mjs'
import {chains} from './chains.mjs'
import {dist, walkRoute} from './geo.mjs'
import {kinds} from './profile.mjs'

export function createJournal(game) {
  const {state, p, profile, lead} = game
  let timer = 0, page = null, pageIn = 0, last = null

  const at = id => districts.find(d => d.id === id)
  // The closest stage that has not been played, and after that the least played.
  function nextVenue() {
    const score = d => (p.played[d.id] ?? 0) * 1e5 + dist(d, lead) + (d.id === state.recap?.venue ? 4e4 : 0)
    return districts.reduce((a, b) => score(b) < score(a) ? b : a)
  }
  function stepOf(chain) {
    const n = chain.steps.findIndex(s => !s.done(game))
    return n < 0 ? chain.steps.length : n
  }
  const open = chain => !profile.has('chain:' + chain.id) && chain.open(game)

  function quests() {
    return chains.filter(c => profile.has('chain:' + c.id) || c.open(game)).map(c => {
      const n = profile.has('chain:' + c.id) ? c.steps.length : stepOf(c)
      return {
        id: c.id, title: c.title, blurb: c.blurb, step: n, done: n >= c.steps.length, tracked: p.track === c.id,
        steps: c.steps.map((s, i) => ({text: s.text, done: i < n}))
      }
    })
  }
  function settle() {
    for (const c of chains) {
      if (!open(c)) continue
      const n = stepOf(c)
      if (n > (p.chains[c.id] ?? 0)) {
        p.chains[c.id] = n
        profile.touch()
        game.emit('quest', {id: c.id, title: c.title, step: n, of: c.steps.length, text: c.steps[n]?.text ?? null})
      }
      if (n >= c.steps.length) {
        profile.claim('chain:' + c.id, c.reward, c.title)
        if (p.track === c.id) p.track = null
      }
    }
  }
  const goal = (title, detail, target, extra) => ({title, detail, target, ...extra})
  function quest(c) {
    const s = c.steps[stepOf(c)]
    return s ? goal(s.text, s.why, s.where(game), {quest: c.id}) : null
  }
  function near() {
    const told = game.intro?.objective()
    if (told) return told
    const booked = game.registry.booked
    if (booked) {
      const d = at(booked.id)
      return goal('Play ' + d.venue, booked.sealed ? 'Paid under wax. Ledger is guessing.' : 'It’s on the board. Expect clerks, and use the side streets.', d, {quest: 'stage'})
    }
    if (p.track === 'stage') { const d = nextVenue(); return goal('Play ' + d.venue, 'Bring whoever you can wake on the way.', d, {quest: 'stage'}) }
    const tracked = chains.find(c => c.id === p.track && open(c)) ?? (open(chains[0]) ? chains[0] : null)
    if (tracked) return quest(tracked)
    // Nothing chosen: whichever unfinished story or unseen corner is closest.
    let best = null, reach = Infinity
    for (const c of chains) {
      if (!open(c)) continue
      const q = quest(c)
      const d = q?.target ? dist(q.target, lead) : Infinity
      if (d < reach) { best = q; reach = d }
    }
    const corner = game.scenes?.unseen()
    if (corner && corner.d < reach) { reach = corner.d; best = goal(corner.hook, 'Something is going on there.', game.scenes.goal(corner.type), {scene: corner.type}) }
    const again = game.scenes?.nudge()
    if (again && again.d < reach) { reach = again.d; best = goal(again.hook, 'It ended one way last time. There’s another.', game.scenes.goal(again.type), {scene: again.type}) }
    const d = nextVenue()
    // A show is worth a longer walk once there are people to bring to it.
    if (best && reach > dist(d, lead) * (state.following > 24 ? .5 : 1.4)) best = null
    return best ?? goal('Play ' + d.venue, 'Bring whoever you can wake on the way.', d, {quest: 'stage'})
  }
  function far() {
    const here = state.district.id
    if (open(chains[0])) return goal('Four for a parade', 'Kai, Inez and Sol, then a stage to put them on.', at('moon'))
    const unplayed = districts.filter(d => !p.played[d.id])
    if (unplayed.length) {
      const d = nextVenue()
      return goal('Play all seven stages', unplayed.length === 1 ? d.venue + ' is the last one.' : d.venue + ' is the closest of ' + unplayed.length + ' still dark.', d)
    }
    const d = districts.find(x => x.id === here && p.stars[here] < 3) ?? districts.find(x => p.stars[x.id] < 3)
    if (d) {
      const want = starsAt[p.stars[d.id]], left = Math.max(1, Math.ceil(want * game.totals[d.id]) - game.counts[d.id])
      return goal('Another star for ' + d.name, left + ' more homes have never heard you.', d)
    }
    return goal('Grand Marshal of Bellwater', 'The whole city is awake. Now keep them dancing.', null)
  }

  function route(target) {
    if (!target) return []
    const north = target.y < 530, south = lead.y > 830 && lead.y < 1850 && Math.abs(lead.x) < 960
    const copper = p.flags.route === 'copper' && game.bridge.state !== 'down'
    if (north && south && (p.flags.route || game.bridge.state === 'down')) {
      const via = {x: copper ? -235 : 440, y: 675}
      return [...walkRoute(lead, via), ...walkRoute(via, target).slice(1)]
    }
    return walkRoute(lead, target)
  }
  function refresh() {
    if (!game.intro) return
    settle()
    const n = near(), f = far()
    state.journal = {near: n, far: f}
    const key = n.title
    if (last !== key) { last = key; game.emit('objective', {title: n.title, detail: n.detail}) }
    state.objective = {...n, path: route(n.target)}
  }
  function track(id) {
    if (id !== null && id !== 'stage' && !chains.some(c => c.id === id && open(c))) return false
    p.track = id
    profile.touch()
    refresh()
    return true
  }

  function view() {
    const rank = profile.rank, next = ranks[rank] ?? null
    return {
      xp: p.xp, rank, name: ranks[rank - 1].name, from: ranks[rank - 1].xp,
      next: next && {rank: next.rank, name: next.name, xp: next.xp, gives: next.gives},
      marks: p.marks, seals: p.seals, night: p.night, setsTonight: p.setsTonight,
      bonds: Object.fromEntries(kinds.map(k => {
        const level = profile.bond(k), xp = p.bonds[k]
        return [k, {level, xp, from: bondLevels[level - 1] ?? 0, next: bondLevels[level] ?? null, gives: bondGives[level + 1] ?? null}]
      })),
      stars: {...p.stars}, awake: Object.fromEntries(districts.map(d => [d.id, game.counts[d.id] / game.totals[d.id]])),
      achievements: [...p.achievements],
      progress: Object.fromEntries(achievements.map(a => [a.id, Math.min(a.goal, profile.metric(a.metric))])),
      items: [...p.items], equipped: {...p.equipped}, quests: quests(), sheet: game.sheet.view(),
      scenes: Object.fromEntries(Object.entries(p.scenes).map(([k, v]) => [k, [...v.outcomes]])),
      played: {...p.played}, woken: p.counts.woken, promise: p.promise, dressing: p.flags.dressing === true, route: p.flags.route ?? null
    }
  }
  return {
    nextVenue, refresh, track, quests,
    step(dt) {
      timer -= dt
      pageIn -= dt
      if (timer <= 0) { timer = .35; refresh() }
    },
    stale() { page = null },
    profile() {
      if (!page || pageIn <= 0) { page = view(); pageIn = .3 }
      return page
    }
  }
}
