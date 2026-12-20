// The rules of one night in Bellwater. No screen, no sound, no clock of its own:
// step(dt, input) moves the world, hit(beat) is the drum, drain() is what happened.
import {districts, districtAt} from '../districts.mjs'
import {houses, lamps} from '../world/layout.mjs'
import {createAsks} from './asks.mjs'
import {createBanter} from './banter.mjs'
import {createBridge, copper, onCopper} from './bridge.mjs'
import {itemById, placeOf, prices, starsAt, tiers} from './catalog.mjs'
import {createConversations} from './conversations.mjs'
import {clamp, dist, index, random, settle, visible} from './geo.mjs'
import {createIntro} from './intro.mjs'
import {createJournal} from './journal.mjs'
import {createParade} from './parade.mjs'
import {full, names, places, sleepers} from './people.mjs'
import {createProfile, kinds} from './profile.mjs'
import {createRegistry} from './registry.mjs'
import {createScenes} from './scenes/index.mjs'
import {createSheet} from './sheet.mjs'
import {createSet, seats} from './stage.mjs'
import {nightOf} from './tonight.mjs'
import {boardAt, tramStops} from './scenes/spots.mjs'

export {boardAt, tramStops}

export {houses, lamps}

const PERFECT = .10, GOOD = .20
const RADIUS = [205, 280, 360, 440]
const FORCE = [.6, .8, 1, 1]
const STEPS = [0, 25, 55, 85]
const DOZE = .3
const COOL = {bass: 16, brass: 24, keys: 28}
const ROLL = 460 // how far a ring travels in one beat
const BPM = 112

// The step in front of a door is where its sleeper appears.
const doors = houses.map(h => {
  const dx = Math.sin(h.side), dy = Math.cos(h.side)
  return {...settle(h.x + dx * 58, h.y + dy * 58, 10), dx, dy}
})
const totals = Object.fromEntries(districts.map(d => [d.id, houses.filter(h => h.district === d.id).length]))
const nearHouses = index(doors), nearLamps = index(lamps)
const lampSteps = lamps.map(l => settle(l.x, l.y, 8))

export function createGame({save = null, seed = 1, now = Date.now, storage} = {}) {
  if (storage === undefined) try { storage = globalThis.localStorage ?? null } catch { storage = null }
  const today = typeof now === 'function' ? now : () => now
  const rnd = random(seed)
  let events = []
  const emit = (type, data = {}) => {
    if (events.length > 600) events.splice(0, 200)
    events.push({type, ...data})
  }
  const profile = createProfile({save, storage, total: houses.length, emit})
  const p = profile.data
  const bridge = createBridge()
  const inGap = a => a.y > copper.top - 18 && a.y < copper.bottom + 18
  const parade = createParade({
    x: 0, y: 1650, rnd,
    bridgeBlocks: (a, b) => bridge.state === 'down' && Math.abs(b.x - copper.x) < 60 && inGap(b) && !inGap(a)
  })
  const {lead, band, crowd} = parade
  let tonight = nightOf(p.night)
  const on = id => tonight.id === id
  const registry = createRegistry({rnd, emit, profile, extra: () => on('inspection') ? 1 : 0})

  const awake = new Float32Array(houses.length), lit = new Float32Array(lamps.length)
  const up = new Uint8Array(houses.length) // woken tonight
  const bed = new Uint8Array(houses.length), dim = new Uint8Array(lamps.length) // still to settle after last night
  const counts = Object.fromEntries(districts.map(d => [d.id, 0]))
  // A street whose lamps you pay for never goes quite dark again.
  const dozes = h => p.patrons.includes(h.district) ? .5 : DOZE
  houses.forEach((h, i) => { if (profile.known[i]) { counts[h.district]++; awake[i] = dozes(h) } })
  lamps.forEach((l, i) => { if (p.patrons.includes(l.district)) lit[i] = 1 })

  const state = {
    t: 0, beat: 0, now: 0, lead, band, crowd, clerks: registry.clerks, registrar: null,
    groove: 0, combo: 0, tier: 0, tierName: tiers[0],
    powers: Object.fromEntries(kinds.map(k => [k, {owned: false, ready: 0, left: 0, solo: false}])),
    awake, lit, scenes: [], prompt: null, talk: null, saying: null, hint: null, echo: null, ask: null,
    objective: {title: '', detail: '', target: null, path: []}, journal: {near: null, far: null},
    district: {id: 'moon', name: 'Low Moon', venue: 'Moon Shell', awake: 0, stars: 0}, set: null,
    bridge, board: registry.board, following: 0, limit: profile.limit, march: false, waltz: false,
    night: p.night, tonight, recap: null, intro: null, profile: null
  }
  let free = 0          // beats since the game began. It never jumps, so cooldowns use it
  let musicBeat = null  // the last beat heard from the music
  let lastHit = -9, lastSlot = null, quiet = 0
  const ready = {bass: 0, brass: 0, keys: 0}
  let march = 0, waltz = 0, roar = 0, dusk = false
  let pending = [], rings = [], lines = []
  let chatter = 6, saveIn = 5
  let falling = null, crossing = 0
  let set = null, audience = null, summoned = false

  for (const kind of kinds) {
    const at = places[kind], m = parade.meet(kind, at.x, at.y)
    if (p.members.includes(kind)) { m.joined = true; m.x = lead.x - 40; m.y = lead.y + 60 + kinds.indexOf(kind) * 16 }
  }
  const member = kind => band.find(m => m.kind === kind)

  // ---- Speech. One line at a time, up long enough to read.
  function say(who, line, {name = names[who] ?? who, x = null, y = null, hold, id = null, now: cut = false} = {}) {
    const entry = {who, name, line, x, y, id, hold: hold ?? 2.2 + line.length / 13}
    if (cut) { lines = [entry]; state.saying = null }
    else { if (lines.length > 4) lines.splice(1, 1); lines.push(entry) }
  }
  function speak() {
    if (state.saying && free >= state.saying.until) state.saying = null
    if (state.saying || !lines.length) return
    const {who, name, line, x, y, id, hold} = lines.shift()
    state.saying = {who, name, line, x, y, id, until: free + hold}
    emit('say', {who, name, line, x, y, id})
  }

  // ---- Waking
  function rouse(i, amount, {high = false, sure = false, source = 'ring'} = {}) {
    if (up[i]) return
    const h = houses[i]
    // The top floors hear the drum and roll over. A trumpet or a Roar gets them up.
    if (h.kind === 'tall' && !high && state.tier < 3 && !on('moon')) {
      awake[i] = Math.max(awake[i], Math.min(.62, awake[i] + amount * .5))
      return
    }
    awake[i] = Math.min(1, awake[i] + amount * (profile.known[i] ? 1.5 : 1))
    if (awake[i] < .995) return
    awake[i] = 1
    up[i] = 1
    const first = !profile.known[i]
    emit('wake', {house: i, first})
    if (first) {
      profile.known[i] = 1
      counts[h.district]++
      profile.bump('woken')
      profile.reward({xp: 2}, 'wake')
      star(h.district)
    } else profile.reward({xp: 1}, 'wake')
    sheet.note('wake', 1, h.district)
    const odds = source === 'pass' ? .5 : first ? .72 : .85
    if (!sure && rnd() > odds) return
    pending.push({i, at: free + .5 + rnd() * .9})
    // Some homes send two. The second one had to find a slipper.
    if (source === 'ring' && rnd() < (on('fair') ? .85 : p.counts.sets ? .45 : .9)) pending.push({i, at: free + 2 + rnd() * 1.5})
  }
  function star(id) {
    const share = counts[id] / totals[id]
    for (let n = p.stars[id]; n < starsAt.length && share >= starsAt[n] - 1e-9; n++) {
      p.stars[id] = n + 1
      emit('star', {district: id, n: n + 1})
      profile.claim('star:' + id + ':' + (n + 1), {xp: [60, 120, 250][n], marks: [8, 15, 30][n], seal: n ? 1 : 0}, 'star')
    }
  }
  function come(i) {
    if (parade.following() >= state.limit) {
      // The street is full. Now and then somebody throws a coin instead.
      if (rnd() < (on('fair') ? .4 : .12)) profile.reward({marks: 1}, 'window')
      if (chatter <= 0) {
        chatter = 20
        say('crowd', rnd.pick(full), {name: 'From the window', x: houses[i].x, y: houses[i].y})
      }
      return null
    }
    const person = parade.add(doors[i], {home: i})
    joined(person, houses[i].district)
    return person
  }
  function joined(person, district = state.district.id) {
    state.following = parade.following()
    profile.bump('joined')
    profile.best('bestCrowd', state.following)
    emit('join', {kind: 'fan', id: person.id, x: person.x, y: person.y})
    sheet.note('crowd', state.following)
    if (chatter <= 0 && !state.talk && !lines.length && !state.saying && !set) {
      chatter = 22
      say('crowd', rnd.pick(rnd() < .35 ? sleepers[district] : sleepers.any), {name: 'Neighbour', id: person.id, x: person.x, y: person.y})
    }
  }
  function light(i) {
    if (lit[i] >= 1) return
    lit[i] = 1
    emit('lamp', {lamp: i})
    if (on('fog')) ring({...lampSteps[i], radius: 175, force: .6})
    profile.bump('lamps')
    sheet.note('lamp', 1)
  }
  function ring({x, y, radius, force, speed = ROLL, high = false, through = false, cone = null}) {
    rings.push({x, y, radius, force, speed, high, through, cone, r: 0})
  }
  function roll(beats) {
    for (let n = rings.length - 1; n >= 0; n--) {
      const g = rings[n], from = g.r
      g.r = Math.min(g.radius, g.r + g.speed * beats)
      // Wind stretches a ring one way and flattens it the other.
      const gust = (q, d) => on('wind') && d > 1 ? d / (1 + .45 * ((q.x - g.x) * tonight.dx + (q.y - g.y) * tonight.dy) / d) : d
      const wide = on('wind') ? g.r * 1.45 : g.r
      const passing = (q, far, d = gust(q, far)) => d >= from && d <= g.r && (!g.cone || far < 60 ||
        ((q.x - g.x) * g.cone.x + (q.y - g.y) * g.cone.y) / far > g.cone.cos)
      nearHouses(g.x, g.y, wide, (i, d) => {
        if (!up[i] && passing(doors[i], d) && (g.through || visible(g, doors[i]))) rouse(i, g.force, {high: g.high})
      })
      nearLamps(g.x, g.y, wide, (i, d) => {
        if (lit[i] < 1 && passing(lamps[i], d) && (g.through || visible(g, lampSteps[i]))) light(i)
      })
      if (g.r >= g.radius) rings.splice(n, 1)
    }
  }
  // Someone who never touches the drum still wakes the window they walk under.
  function brush(dt) {
    let best = -1, near = Infinity
    nearHouses(lead.x, lead.y, 190, (i, d) => {
      if (!up[i] && d < near && houses[i].kind !== 'tall') { near = d; best = i }
    })
    if (best >= 0 && !intro.dark && visible(lead, doors[best])) rouse(best, dt * .75, {source: 'pass'})
    if (!intro.dark) nearLamps(lead.x, lead.y, 95, i => { if (lit[i] < 1 && visible(lead, lampSteps[i])) light(i) })
  }

  // ---- The drum
  function judge(at) {
    const off = Math.abs(at - Math.round(at))
    if (off <= PERFECT + 1e-9) return 'perfect'
    if (off <= GOOD + 1e-9) return 'good'
    // Once the parade swings, the "and" between two beats is a note as well.
    if (state.tier >= 2 && Math.abs(at - Math.floor(at) - .5) <= .13) return 'good'
    return 'off'
  }
  function hit(at = state.beat) {
    if (!Number.isFinite(at)) at = state.beat
    const same = {quality: 'off', combo: state.combo, groove: state.groove, tier: state.tier, radius: 0}
    if (falling || Math.abs(at - lastHit) < .12) return same
    const slot = Math.round(at * 2)
    let quality = set?.hit(at) ?? judge(at)
    if (slot === lastSlot) quality = 'off'
    lastHit = at
    lastSlot = quality === 'off' ? null : slot
    quiet = 0
    profile.bump('hits')
    const before = state.tier
    if (quality === 'off') {
      state.combo = 0
      state.groove = Math.max(0, state.groove - (on('hush') ? 14 : 7))
    } else {
      state.combo++
      profile.bump(quality)
      profile.best('bestCombo', state.combo)
      sheet.note(quality, 1)
      sheet.note('combo', state.combo)
      state.groove = Math.min(100, state.groove + (quality === 'perfect' ? on('hush') ? 6.5 : 4 : 2.5) * (1 - state.groove / 165))
    }
    retier(before)
    const reach = quality === 'perfect' ? 1 : quality === 'good' ? .84 : .42
    // Iron sings. A hit on Copper Bridge carries further.
    const radius = RADIUS[state.tier] * reach * (onCopper(lead) && quality !== 'off' ? 1.35 : 1) * (set ? 1.25 : 1) * (on('fog') ? .85 : 1)
    ring({x: lead.x, y: lead.y, radius, force: FORCE[state.tier] * (quality === 'off' ? .3 : quality === 'good' ? .85 : 1)})
    emit('ring', {x: lead.x, y: lead.y, radius, quality, tier: state.tier})
    intro.hit(quality)
    talks.hit(quality, at)
    scenes.hit(quality, at)
    asks.hit(quality)
    return {quality, combo: state.combo, groove: state.groove, tier: state.tier, radius}
  }
  function retier(before) {
    state.tier = STEPS.findLastIndex(s => state.groove >= s)
    state.tierName = tiers[state.tier]
    if (state.tier <= before) return
    if (state.tier === 3) { profile.bump('roars'); sheet.note('roar', 1) }
    profile.best('grooveTop', state.tier)
    if (profile.once('tier:' + state.tier)) {
      profile.reward({xp: 15}, tiers[state.tier])
      emit('groove', {tier: state.tier, name: tiers[state.tier]})
    }
  }
  function groove(n) {
    const before = state.tier
    state.groove = clamp(state.groove + n, 0, 100)
    retier(before)
  }

  // ---- What the band can do to a street
  function power(kind, at = state.beat) {
    const m = member(kind)
    if (!m?.joined || falling) return {ok: false, ready: null}
    if (ready[kind] > free) return {ok: false, ready: ready[kind] - free}
    const solo = profile.bond(kind) >= 3, grow = solo ? 1.3 : 1
    ready[kind] = free + COOL[kind]
    if (kind === 'bass') {
      march = free + (solo ? 16 : 12)
      ring({x: lead.x, y: lead.y, radius: 620 * grow, force: 1, speed: 800, cone: {x: lead.dx, y: lead.dy, cos: .74}})
    } else if (kind === 'brass') {
      ring({x: lead.x, y: lead.y, radius: 560 * grow, force: 1, speed: 640, high: true, through: true})
    } else {
      waltz = free + (solo ? 12 : 8)
      ring({x: lead.x, y: lead.y, radius: 380 * grow, force: .7})
      groove(12)
    }
    if (judge(at) !== 'off') groove(6)
    quiet = 0
    profile.bump('powers')
    m.used = (m.used ?? 0) + 1
    if (m.used <= 12) profile.befriend(kind, 2)
    sheet.note('power', 1)
    emit('power', {kind, x: lead.x, y: lead.y, solo})
    intro.power(kind)
    scenes.power(kind)
    asks.power(kind)
    return {ok: true, ready: COOL[kind]}
  }
  function recruit(kind, bonus = 0) {
    if (p.members.includes(kind)) return false
    p.members.push(kind)
    const m = member(kind)
    m.joined = true
    m.mood = 'walk'
    m.way = null
    ready[kind] = free
    parade.mark()
    profile.touch()
    profile.befriend(kind, 5 + bonus)
    emit('join', {kind, id: kind, x: m.x, y: m.y})
    profile.claim('member:' + kind, {xp: 30}, names[kind])
    intro.teach(kind)
    return true
  }

  // ---- Stages
  const venueNear = r => districts.find(d => dist(d, lead) < r) ?? null
  function book(id, how = 'chalk') {
    if (set || !districts.some(d => d.id === id) || !['chalk', 'sealed'].includes(how)) return false
    if (how === 'sealed') {
      if (p.seals < 1) return false
      p.seals--
    }
    registry.book(id, how, venueNear(700)?.id === id)
    profile.touch()
    p.flags.paid = how
    emit('book', {venue: id, sealed: how === 'sealed', guess: registry.board.guess, line: registry.board.line})
    journal.refresh()
    return true
  }
  function openSet(opener = 'drum') {
    const venue = venueNear(190)
    if (!venue || set || falling || registry.booked?.id !== venue.id) return false
    if (opener !== 'drum' && !member(opener)?.joined) return false
    set = state.set = createSet({
      venue, opener, beat: state.beat, listeners: state.following, band: band.filter(m => m.joined).map(m => m.kind)
    })
    talks.close()
    audience = seats(venue, 90)
    const spots = {bass: [-84, -22], brass: [84, -22], keys: [150, 6]}
    for (const m of band) if (m.joined) m.seat = settle(venue.x + spots[m.kind][0], venue.y + spots[m.kind][1])
    summoned = false
    emit('set', {phase: 'count', venue: venue.id, opener})
    if (opener === 'keys') waltz = Math.max(waltz, free + 20)
    if (opener === 'bass') march = Math.max(march, free + 20)
    return true
  }
  function playSet(dt) {
    const venue = districts.find(d => d.id === set.venue)
    const dx = venue.x - lead.x, dy = venue.y - 4 - lead.y, d = Math.hypot(dx, dy)
    const k = d < 2 ? 0 : Math.min(1, 160 * dt / d)
    parade.place(lead, {x: lead.x + dx * k, y: lead.y + dy * k}, dt, 67)
    if (d < 3) { lead.speed = 0; parade.face(lead, {x: lead.x, y: lead.y + 300}, dt) }
    set.listeners = state.following
    // Chalk on the board means somebody always turns up to read it.
    if (registry.open && !summoned && set.bar >= 2) {
      summoned = true
      if (p.counts.sets && !registry.clerks.some(c => c.mood !== 'leave' && dist(c, lead) < 700)) {
        const from = settle(venue.x + (rnd() < .5 ? -330 : 330), venue.y + 390)
        registry.summon(from.x, from.y, venue)
      }
    }
    const clean = set.phase === 'answer' && set.hits.every(Boolean)
    const phase = set.step(state.beat)
    if (phase && clean && registry.fluster() && profile.once('line:fluster')) say('clerk', 'Drummer, female, hat… blast. Lost my place.', {name: 'Clerk'})
    if (!phase) return
    if (phase === 'bow') return closeSet(venue)
    emit('set', {phase, venue: set.venue, bar: set.bar, pattern: set.pattern, mine: set.mine})
    if (phase === 'call' && set.opener === 'brass')
      ring({x: lead.x, y: lead.y, radius: 520, force: 1, high: true, through: true})
  }
  function closeSet(venue) {
    const s = set, chalk = registry.open, share = s.listeners
    const dressed = p.flags.dressing === true, firstHere = !p.played[venue.id]
    const promised = p.promise && s.band.includes('brass')
    const kept = promised && s.opener === 'brass', broken = promised && s.opener !== 'brass'
    delete p.flags.dressing
    p.played[venue.id]++
    profile.bump('sets')
    profile.bump(chalk ? 'chalkSets' : 'sealedSets')
    if (chalk && !registry.wrote) profile.bump('slipped')
    profile.best('bestGrade', s.grade)
    sheet.note(chalk ? 'chalk' : 'sealed', 1)
    sheet.note('set', 1, venue.id)
    sheet.note('listeners', share)
    if (s.grade === 3) sheet.note('three', 1)
    if (promised) p.promise = false
    if (kept) { p.trust.brass = 1; profile.befriend('brass', 20) }
    if (broken) p.trust.brass = -1
    for (const k of s.band) profile.befriend(k, k === s.opener ? 14 : 9)
    const marks = (3 + Math.floor(share / 8) + s.grade * 2) * (chalk && on('inspection') ? 2 : 1)
    const xp = Math.round((30 + share + s.grade * 12) * (dressed ? 1.5 : 1))
    const result = {
      venue: venue.id, name: venue.venue, opener: s.opener, grade: s.grade, listeners: share, sealed: !chalk,
      marks, xp, kept, broken, wrote: registry.wrote, first: firstHere, board: registry.review(),
      line: kept ? 'Inez got the first note. She will be impossible all week.' :
        broken ? 'Inez was promised the first note. She is packing very slowly.' :
        s.grade === 3 ? 'They made you bow twice.' : s.grade === 2 ? 'Somebody threw a hat. A good one.' :
        'They clapped. Some of them on the beat.'
    }
    profile.reward({xp, marks}, 'set')
    if (firstHere) profile.claim('play:' + venue.id, {xp: 40, marks: 5}, venue.venue)
    emit('set', {phase: 'bow', ...result})
    for (const m of band) m.seat = null
    set = state.set = null
    audience = null
    registry.clear()
    state.recap = result
    scenes.played(result)
    // First shift starts early for some. The rest would like one more street.
    const home = parade.dismiss(Math.floor(state.following / 2), doorFor)
    state.following = parade.following()
    if (home) emit('leave', {count: home, happy: true})
    if (++p.setsTonight >= 3) turnNight()
    intro.played()
    journal.refresh()
    saveIn = 0
    profile.touch()
  }
  function turnNight() {
    const recap = {over: p.night, woken: p.counts.woken, rank: profile.rank}
    p.setsTonight = 0
    state.night = ++p.night
    state.tonight = tonight = nightOf(p.night)
    profile.bump('nights')
    dusk = true
    for (let i = 0; i < houses.length; i++) bed[i] = up[i]
    lamps.forEach((l, i) => { dim[i] = lit[i] > 0 && !p.patrons.includes(l.district) ? 1 : 0 })
    for (const m of band) m.used = 0
    scenes.night()
    emit('night', {...recap, tonight})
    say('town', 'The ferry horn. Somewhere, a kettle. Same time tomorrow, then?', {name: 'Bellwater'})
    say('town', tonight.line, {name: tonight.title, hold: 8})
  }
  // The city goes back to bed, but every home you have met leaves a lamp on.
  // Each door closes once a night, and only where nobody is looking.
  function settleDown(beats) {
    dusk = false
    for (let i = 0; i < houses.length; i++) {
      if (!bed[i]) continue
      dusk = true
      if (dist(houses[i], lead) < 760) continue
      const floor = profile.known[i] ? dozes(houses[i]) : 0
      up[i] = 0
      awake[i] = Math.max(floor, awake[i] - beats * .09)
      if (awake[i] <= floor) bed[i] = 0
    }
    for (let i = 0; i < lamps.length; i++) {
      if (!dim[i]) continue
      dusk = true
      if (dist(lamps[i], lead) > 760) lit[i] = dim[i] = 0
    }
  }
  // Everybody gets on, and everybody gets off again around the next stop.
  function ride(from, to) {
    parade.jump(to)
    for (const a of [...band.filter(m => m.joined), ...crowd.filter(c => c.joined)]) {
      Object.assign(a, settle(to.x + rnd() * 240 - 40, to.y + rnd() * 120 - 90))
      a.way = null
    }
    profile.bump('trams')
    emit('tram', {from: from.id, to: to.id})
  }
  function doorFor(person) {
    let best = null, near = Infinity
    nearHouses(person.x, person.y, 420, (i, d) => { if (d < near && visible(person, doors[i])) { near = d; best = doors[i] } })
    return best ?? settle(person.x + (person.x < lead.x ? -120 : 120), person.y)
  }
  function caught() {
    const gone = parade.dismiss(Math.max(1, Math.floor(state.following / 5)), doorFor)
    state.following = parade.following()
    profile.bump('caught')
    sheet.note('caught', 1)
    emit('caught', {count: gone})
    if (gone) emit('leave', {count: gone, happy: false})
    say('clerk', gone ? 'One drummer. No licence. The back row may go home.' :
      'One drummer. No licence. No crowd, either. Noted kindly.', {name: 'Clerk', now: true})
  }

  // ---- Copper Bridge
  function cross(dt) {
    const people = [{kind: 'drum', x: lead.x, y: lead.y}, ...band.filter(m => m.joined), ...crowd]
    const change = bridge.step(dt, people, march > free)
    if (change) emit('bridge', {state: change, load: bridge.load})
    if (change === 'strain') {
      const kai = member('bass').joined
      say(kai ? 'bass' : 'drum', kai ? 'She’s groaning. Let me knock, or turn back.' : 'That plank just said something.', {now: true})
    }
    if (change === 'breaking') {
      falling = {side: lead.y > 675 ? 1 : -1, lead: onCopper(lead), wet: people.slice(1).filter(onCopper)}
      profile.bump('bridgeFalls')
      talks.close()
    }
    if (falling && bridge.state === 'breaking') {
      for (const a of falling.lead ? [lead, ...falling.wet] : falling.wet) {
        const b = bridge.bays[clamp(Math.floor((a.y - bridge.north) / 63), 0, 3)]
        a.z = b.drop < 1 ? -b.drop * b.drop * 60 : -58 + Math.sin(bridge.age * 5 + a.stride) * 5
        a.mood = 'wet'
      }
      if (falling.lead) parade.halt()
    }
    if (falling && change === 'down') {
      const bank = falling.side > 0 ? copper.south + 30 : copper.north - 30
      if (falling.lead) {
        parade.jump({x: copper.x, y: bank}, falling.wet)
        lead.z = 0
        lead.wet = free + 14
      }
      for (const a of falling.wet) {
        Object.assign(a, settle(copper.x + (rnd() - .5) * 150, bank + falling.side * rnd() * 60))
        a.z = 0
        a.wet = free + 14
      }
      // Whoever was still on the other bank takes the quay round.
      for (const a of [...crowd, ...band]) if (a.joined) parade.reroute(a)
      say('town', falling.lead ? 'Ferrymen fish you out with a boathook. They’ve done this before.' :
        'The ferrymen are already rowing over with planks.', {name: 'Ferrymen', now: true})
      falling = null
    }
    if (!falling) lead.mood = lead.wet > free ? 'wet' : set ? 'play' : 'walk'
    // Taking a crowd across in one piece is worth remembering.
    if (onCopper(lead)) crossing = Math.max(crossing, state.following)
    else if (crossing && !crowd.some(a => a.joined && onCopper(a))) {
      if (bridge.state === 'safe' || bridge.state === 'strain') profile.best('copperCrowd', crossing)
      crossing = 0
    }
  }

  // ---- Shared tools for conversations, scenes and the journal
  const game = {
    state, lead, band, crowd, profile, p, emit, say, rnd, registry, bridge, houses, lamps, doors, awake, lit, counts, totals,
    parade, member, recruit, ride, ring, rouse, light, come, joined, book, openSet, venueNear, doorFor, groove, buy,
    get free() { return free }, get set() { return set }, get still() { return parade.still },
    get marching() { return march > free }, get waltzing() { return waltz > free },
    get falling() { return !!falling }, get busy() { return lines.length > 0 || !!state.saying },
    quicken(kind) { ready[kind] = Math.min(ready[kind], free) },
    hush() { lines = []; state.saying = null }
  }
  const sheet = createSheet(game, today)
  const journal = createJournal(game)
  const talks = createConversations(game)
  const scenes = createScenes(game)
  const intro = createIntro(game)
  const banter = createBanter(game)
  const asks = createAsks(game)
  Object.assign(game, {sheet, journal, talks, scenes, intro})

  function tick(dt, input) {
    const beatNow = Number.isFinite(input.beat) ? input.beat : (musicBeat ?? 0) + dt * BPM / 60
    let beats = musicBeat === null ? 0 : beatNow - musicBeat
    if (beats < -1e-6 || beats > 2) {
      // The music restarted or jumped. Our own count carries on regardless.
      // A show moves with it by whole bars, so it still begins where a bar does.
      if (set) set.start += Math.ceil(beats / 4 - 1e-6) * 4
      beats = dt * BPM / 60
    }
    beats = Math.max(0, beats)
    musicBeat = state.beat = beatNow
    state.now = free += beats
    state.t += dt
    quiet += beats
    chatter -= beats

    if (set) playSet(dt)
    else if (!falling?.lead) {
      const axis = v => Number.isFinite(v) ? clamp(v, -1, 1) : 0
      p.counts.walked += parade.drive(dt, axis(input.x), axis(input.y), input.hurry) / 78
    }
    parade.step(dt, {
      beat: free, tier: state.tier, march: march > free, seats: audience,
      copper: lead.y > 470 && lead.y < 1010 && Math.abs(lead.x - copper.x) < 90
    })
    cross(dt)
    roll(beats)
    brush(dt)
    for (let n = pending.length - 1; n >= 0; n--) if (pending[n].at <= free) come(pending.splice(n, 1)[0].i)
    state.following = parade.following()
    if (dusk) settleDown(beats)

    // Silence lets the groove down gently. Roar asks to be fed.
    if (quiet > 4) {
      state.groove = Math.max(0, state.groove - beats * (2.4 + state.tier * .5))
      if (quiet > 8) state.combo = 0
    } else if (state.tier === 3) state.groove = Math.max(0, state.groove - beats * 1.1)
    retier(state.tier)
    roar = state.tier === 3 ? roar + beats : 0
    if (roar >= 4) { roar -= 4; profile.bump('roarBars') }

    if (registry.step(dt, beats, {lead, waltz, hold: !!state.talk, beat: free})) caught()
    scenes.step(dt, beats)
    talks.step(dt, beats)
    intro.step(dt, beats)
    asks.step(beats)
    banter.step(beats)
    speak()
    journal.step(dt)
    profile.review()
    publish()
    saveIn -= dt
    if (saveIn <= 0) { saveIn = 6; profile.persist() }
  }

  function publish() {
    for (const k of kinds) {
      const w = state.powers[k]
      w.owned = member(k).joined
      w.left = Math.max(0, ready[k] - free)
      w.ready = w.owned ? clamp(1 - w.left / COOL[k]) : 0
      w.solo = profile.bond(k) >= 3
    }
    state.march = march > free
    state.waltz = waltz > free
    state.limit = Math.min(90, profile.limit + (on('fair') ? 12 : 0))
    const d = districtAt(lead.x, lead.y)
    if (state.district.id !== d.id) {
      Object.assign(state.district, {id: d.id, name: d.name, venue: d.venue})
      const first = profile.once('visit:' + d.id)
      emit('district', {id: d.id, name: d.name, first})
      if (first && d.id !== 'moon') profile.reward({xp: 20}, d.name)
    }
    state.district.awake = counts[d.id] / totals[d.id]
    state.district.stars = p.stars[d.id]
    state.prompt = talks.prompt()
    state.registrar = scenes.registrar
    state.profile = journal.profile()
  }

  function step(dt, input = {}) {
    const span = clamp(Number.isFinite(dt) ? dt : 0, 0, .25)
    if (!span) return state
    const n = Math.ceil(span / .034 - 1e-9)
    const to = Number.isFinite(input.beat) ? input.beat : null, from = musicBeat
    const smooth = to !== null && from !== null && to >= from && to - from <= 2
    for (let i = 1; i <= n; i++) tick(span / n, smooth ? {...input, beat: from + (to - from) * i / n} : input)
    return state
  }

  function equip(slot, id) {
    const item = itemById.get(id)
    if (!item || item.slot !== slot || !p.items.includes(id)) return false
    p.equipped[placeOf(item)] = id
    profile.touch()
    emit('equip', {slot, item: id})
    journal.stale()
    publish()
    return true
  }
  // Only sealed editions can be handed in from outside the game.
  function grant(id) {
    if (itemById.get(id)?.how !== 'sealed') return false
    if (profile.claim('item:' + id, {item: id}, 'sealed')) profile.persist()
    journal.stale()
    publish()
    return p.items.includes(id)
  }
  function buy(what, where = null) {
    const price = prices[what]
    if (what === 'lamps') {
      if (p.marks < price || !(p.stars[where] > 0) || p.patrons.includes(where)) return false
      p.marks -= price
      p.patrons.push(where)
      lamps.forEach((l, i) => { if (l.district === where) light(i) })
      houses.forEach((h, i) => { if (h.district === where && profile.known[i]) awake[i] = Math.max(awake[i], .5) })
      emit('patron', {district: where})
      profile.claim('patron:' + where, {xp: 80}, 'lamps')
      return true
    }
    if (!['seal', 'dressing'].includes(what) || p.marks < price || what === 'dressing' && p.flags.dressing) return false
    p.marks -= price
    profile.touch()
    if (what === 'seal') profile.reward({seal: 1}, 'bought')
    else p.flags.dressing = true
    return true
  }

  journal.refresh()
  publish()
  return {
    state, houses, lamps, step, hit, power, equip, grant, book, openSet, buy,
    call: () => talks.call(), choose: id => talks.choose(id), say: text => talks.say(text),
    reply: (id, answer) => talks.reply(id, answer), close: () => talks.close(),
    track: id => journal.track(id), skipIntro: () => intro.skip(),
    drain() { const out = events; events = []; return out },
    save: () => profile.snapshot(),
    persist() { profile.touch(); return profile.persist() },
    tools: game
  }
}
