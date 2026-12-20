// Talking. Every conversation is a page with a few answers, and walking away ends
// any of them. A typed reply may only lead to an action on the list sent with it.
import {districts} from '../districts.mjs'
import {gifts, prices} from './catalog.mjs'
import {dist} from './geo.mjs'
import {giftLabel, localReply, names, people} from './people.mjs'
import {kinds} from './profile.mjs'
import {boardAt, tramStops} from './scenes/spots.mjs'

const LEAVE = 210, PATIENCE = 17
const clean = text => typeof text === 'string' ?
  text.normalize('NFKC').replace(/[\p{Cc}\p{Cf}<>]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 240) : ''

export function createConversations(game) {
  const {state, p, profile, lead, rnd} = game
  let serial = 0, asked = null, at = null, next = null, onPick = null

  function open(page, spot) {
    state.talk = {freeText: false, waiting: false, options: [], ...page}
    delete state.talk.pick
    onPick = page.pick
    at = spot ?? at ?? {x: lead.x, y: lead.y}
    next = null
    game.hush()
  }
  function close() {
    state.talk = null
    at = next = onPick = asked = null
  }
  // A longer story is told a line at a time.
  function tell(who, name, lines, then) {
    const [line, ...rest] = lines
    open({
      who, name, line, options: [{id: 'next', label: rest.length ? 'Go on' : 'Back to the street'}],
      pick: () => rest.length ? tell(who, name, rest, then) : then ? then() : close()
    })
  }

  // ---- The musicians
  const near = kind => dist(game.member(kind), lead)
  function allowed(kind) {
    if (kind === 'registrar') return p.flags.lantern === p.night ? ['story', 'pass'] : ['lantern', 'permit', 'story', 'pass']
    const inBand = p.members.includes(kind), list = []
    if (!inBand && (kind !== 'keys' || p.flags.button)) list.push('invite')
    if (kind === 'brass' && !p.promise) list.push('promise')
    if (kind === 'brass' && !p.members.includes('keys')) list.push('requestSol')
    if (inBand) {
      if (p.flags['rehearsed-' + kind] !== p.night) list.push('rehearse')
      if (untold(kind)) list.push('story')
      if (kind === 'bass') list.push('copper')
      if (kind === 'keys') list.push('quay')
    }
    list.push('pass')
    return list
  }
  const untold = kind => [2, 4].find(n => profile.bond(kind) >= n && !p.stories.includes(kind + n))

  function meet(kind) {
    const who = people[kind], m = game.member(kind)
    m.mood = 'talk'
    const options = []
    let line
    if (!p.members.includes(kind)) {
      const back = p.flags['met-' + kind]
      line = who.meet[back ? 1 : 0]
      if (kind === 'keys' && p.flags.button) line = 'That’s the look of somebody with a button in their pocket.'
      p.flags['met-' + kind] = true
      profile.touch()
      if (kind === 'bass') options.push({id: 'listen', label: who.asks.listen}, {id: 'plain', label: who.asks.plain})
      if (kind === 'brass') options.push({id: 'promise', label: who.asks.promise}, {id: 'plain', label: who.asks.plain})
      if (kind === 'keys') options.push(p.flags.button ? {id: 'button', label: 'Hand him the button'} :
        {id: 'cat', label: who.asks.cat}, ...p.flags.button ? [] : [{id: 'plain', label: who.asks.plain}])
    } else {
      const sore = kind === 'brass' && p.trust.brass < 0
      line = sore ? who.sore[0] : rnd.pick(profile.bond(kind) >= 3 ? [...who.warm, ...who.greet] : who.greet)
      if (sore || kind === 'brass' && !p.promise) options.push({id: 'promise', label: 'You open the next set. I promise.'})
      if (untold(kind)) options.push({id: 'story', label: {bass: 'Why the bass?', brass: 'Who taught you to play?', keys: 'Who taught you to waltz?'}[kind]})
      if (p.marks >= prices.gift && p.flags['gift-' + kind] !== p.night) options.push({id: 'gift', label: giftLabel(kind)})
      options.push({id: 'road', label: 'Which way over the water?'})
    }
    options.push({id: 'bye', label: 'Later'})
    open({who: kind, name: names[kind], line, options, freeText: true, pick: id => answer(kind, id)}, m)
  }
  function answer(kind, id) {
    const who = people[kind]
    if (id === 'bye') return close()
    if (id === 'road') return reply(kind, who.crossing)
    if (id === 'cat') { close(); game.say(kind, 'Admiral. White, fat, and he thinks he’s a lord.'); game.journal.track('band'); return }
    if (id === 'listen') { listen(kind); close(); return }
    if (id === 'gift') {
      p.marks -= prices.gift
      p.flags['gift-' + kind] = p.night
      profile.bump('gifts')
      profile.befriend(kind, 30)
      game.emit('gift', {kind, name: gifts[kind].name})
      return reply(kind, who.thanks)
    }
    if (id === 'button') return act(kind, 'invite', who.joins)
    if (id === 'plain') return kind === 'keys' ? reply(kind, who.plain) : act(kind, 'invite', who.plain)
    if (id === 'promise') return act(kind, 'promise', p.members.includes(kind) ? 'Good. I’ll start saving it now.' : who.joins)
    if (id === 'story') return act(kind, 'story')
  }
  function reply(kind, line) {
    const m = kind === 'registrar' ? at : game.member(kind)
    open({who: kind, name: kind === 'registrar' ? 'Registrar Ledger' : names[kind], line,
      options: [{id: 'bye', label: 'Back to the street'}], freeText: true, pick: close}, m)
  }
  // The only doors a conversation can open. `line` is what they say as they do it.
  function act(kind, action, line) {
    if (!allowed(kind).includes(action)) return false
    const m = kind === 'registrar' ? null : game.member(kind)
    if (action === 'invite' || action === 'promise') {
      if (action === 'promise') {
        p.promise = true
        if (p.trust.brass < 0) p.trust.brass = 0
      }
      const fresh = game.recruit(kind, action === 'promise' ? 10 : 0)
      if (fresh && kind === 'keys') delete p.flags.button
      m.mood = 'walk'
      if (fresh) { close(); game.say(kind, line); return true }
    }
    if (action === 'requestSol') game.journal.track('band')
    if (action === 'rehearse') {
      p.flags['rehearsed-' + kind] = p.night
      profile.befriend(kind, 6)
      game.quicken(kind)
    }
    if (action === 'copper' || action === 'quay') { p.flags.route = action; profile.befriend(kind, 2); game.journal.refresh() }
    if (action === 'lantern' || action === 'permit') {
      // One kindness a night. Either the clerks go home now, or they miss the next show.
      p.flags.lantern = p.night
      if (action === 'permit') p.amnesty = Math.min(3, p.amnesty + 1)
      else game.registry.clear(false)
      game.scenes.registrarRests()
    }
    if (action === 'story') {
      if (kind === 'registrar') return reply(kind, line ?? 'There was a dance hall where this desk is. I was good, you know.'), true
      const n = untold(kind)
      p.stories.push(kind + n)
      profile.claim('story:' + kind + n, {xp: 40}, names[kind])
      game.emit('story', {kind, part: n / 2})
      const lines = people[kind].stories[n]
      tell(kind, names[kind], line ? [line, ...lines] : lines)
      return true
    }
    profile.touch()
    if (line) reply(kind, line)
    return true
  }

  // Four hits in time is how Kai decides about people. Drumming beside him is enough.
  function listen(kind) {
    state.echo = {kind, need: 4, got: 0}
    game.member(kind).mood = 'listen'
  }
  function hit(quality) {
    if (state.talk || p.members.includes('bass')) return
    const d = near('bass')
    if (d > 250) return
    if (!state.echo) listen('bass')
    if (quality === 'off') {
      if (state.echo.got > 1) game.say('bass', people.bass.almost, {now: true})
      state.echo.got = Math.max(0, state.echo.got - 1)
      return
    }
    if (++state.echo.got < state.echo.need) return
    state.echo = null
    game.recruit('bass', 10)
    game.say('bass', people.bass.joins, {now: true})
  }

  // ---- The stage crew and the public board
  const crew = {who: 'crew', name: 'Dot, stage crew'}
  function stage(venue) {
    const booked = game.registry.booked
    if (booked?.id === venue.id) return lineup(venue)
    const first = !p.counts.sets
    open({
      ...crew,
      line: first ? 'Crew wants paying first. Chalk’s free, but the whole town reads the board.' :
        game.state.following < 3 ? 'Bit thin out there. Suits me, less sweeping. How are you paying?' : 'Nice crowd. How are you paying the crew tonight?',
      options: pay(),
      pick(id) {
        if (id === 'later') return close()
        if (id === 'buy') { game.buy('seal'); return stage(venue) }
        if (!game.book(venue.id, id)) return
        if (id === 'sealed') profile.once('taught:sealed')
        lineup(venue, id === 'chalk' ? 'On the board it goes. Ledger’s people can spell, by the way.' : 'Sealed. All he’ll know is that somebody paid somebody.')
      }
    }, venue)
  }
  function pay() {
    const options = [{id: 'chalk', label: 'Chalk it on the board · free'}]
    if (p.seals) options.push({id: 'sealed', label: 'Pay under wax · 1 seal of ' + p.seals})
    else if (p.marks >= prices.seal) options.push({id: 'buy', label: 'Buy a wax seal · ' + prices.seal + ' marks'})
    options.push({id: 'later', label: 'Not yet'})
    return options
  }
  function lineup(venue, line) {
    const options = []
    for (const k of kinds) if (p.members.includes(k))
      options.push({id: k, label: names[k] + {
        brass: p.promise ? ' · you promised her' : ' · wakes the top floors', bass: ' · brings the street in step', keys: ' · even clerks waltz'
      }[k]})
    options.push({id: 'drum', label: 'Mara · they clap back what you play'})
    if (!p.flags.dressing && p.marks >= prices.dressing) options.push({id: 'dressing', label: 'Hire the fireworks · ' + prices.dressing + ' marks'})
    open({
      ...crew, line: line ?? (p.flags.dressing ? 'Fireworks are in the bucket. Who opens?' : 'Stage is yours. Who opens?'), options,
      pick(id) {
        if (id === 'dressing') { game.buy('dressing'); return lineup(venue) }
        game.openSet(id)
      }
    }, venue)
  }
  function board() {
    const wanted = game.journal.nextVenue(), b = game.registry.board
    const options = pay().map(o => o.id === 'chalk' || o.id === 'sealed' ? {...o, label: wanted.venue + ' · ' + (o.id === 'chalk' ? 'chalk, free' : 'under wax, 1 seal')} : o)
    const keep = districts.find(d => p.stars[d.id] > 0 && !p.patrons.includes(d.id))
    if (keep && p.marks >= prices.lamps) options.splice(-1, 0, {id: 'lamps', label: 'Keep ' + keep.name + ' lit for good · ' + prices.lamps + ' marks'})
    open({
      who: 'board', name: 'The Night Board', line: game.registry.booked ? b.line : state.tonight.title + '. ' + state.tonight.line, options,
      pick(id) {
        if (id === 'lamps') {
          game.buy('lamps', keep.id)
          close()
          return game.say('wendell', 'You’re paying for my lamps? All of ' + keep.name + '? I’ll tell them your name every night.', {name: 'Wendell'})
        }
        if (id === 'later') return close()
        if (id === 'buy') { game.buy('seal'); return board() }
        if (game.book(wanted.id, id)) { game.journal.track('stage'); close() }
      }
    }, boardAt)
  }

  // ---- Number nine, once somebody has taught it to stop
  function tram(here) {
    const reach = tramStops.filter(s => s.id !== here.id && profile.has('visit:' + s.id))
    open({
      who: 'ida', name: 'Ida, number nine', line: rnd.pick(['Mind the step. Where to?', 'Room for all of them. Breathe in. Where to?', 'Nine stops now, and I love every one. Where to?']),
      options: [...reach.map(s => ({id: s.id, label: districts.find(d => d.id === s.id).venue})), {id: 'bye', label: 'Walk instead'}],
      pick(id) {
        close()
        const to = tramStops.find(s => s.id === id)
        if (!to) return
        game.ride(here, to)
        game.say('ida', 'All change! And somebody’s left a slipper.', {name: 'Ida, number nine'})
      }
    }, here)
  }

  // ---- What E would do right now
  function prompt() {
    if (state.talk || game.set || game.falling) return null
    // A chat with somebody whose scene is over never stands in front of anything new.
    const scene = game.scenes.prompt()
    if (scene && !scene.idle) return scene
    for (const k of kinds) if (!p.members.includes(k) && near(k) < 135 && !state.echo)
      return {kind: 'talk', id: k, label: 'Talk to ' + names[k], key: 'E'}
    const venue = game.venueNear(170)
    if (venue) return {kind: 'stage', id: venue.id, label: 'Play ' + venue.venue, key: 'E'}
    if (p.flags.tram) {
      const stop = tramStops.find(s => dist(s, lead) < 80)
      if (stop) return {kind: 'tram', id: stop.id, label: 'Ride number nine', key: 'E'}
    }
    if (dist(boardAt, lead) < 95) return {kind: 'board', id: 'board', label: 'Read the night board', key: 'E'}
    if (scene) return scene
    if (game.still > 1.1) {
      let best = null
      for (const k of kinds) if (p.members.includes(k) && near(k) < 120 && (!best || near(k) < near(best))) best = k
      if (best) return {kind: 'talk', id: best, label: 'Talk to ' + names[best], key: 'E'}
    }
    return null
  }
  function call() {
    if (state.talk) return state.talk.options.length === 1 && !state.talk.waiting ? choose(state.talk.options[0].id) : false
    const now = prompt()
    if (!now) return false
    if (now.kind === 'talk') meet(now.id)
    else if (now.kind === 'stage') stage(districts.find(d => d.id === now.id))
    else if (now.kind === 'board') board()
    else if (now.kind === 'tram') tram(tramStops.find(s => s.id === now.id))
    else game.scenes.call()
    return true
  }
  function choose(id) {
    if (!state.talk || state.talk.waiting || !state.talk.options.some(o => o.id === id)) return false
    onPick?.(id)
    return true
  }

  // ---- Typed words
  function say(raw) {
    const text = clean(raw), talk = state.talk
    if (!text || !talk?.freeText || talk.waiting) return false
    const kind = talk.who, list = allowed(kind)
    asked = {id: ++serial, kind, text, allowed: list, until: game.free + PATIENCE}
    talk.waiting = true
    talk.said = text
    const trust = kind === 'brass' ? p.trust.brass : Math.min(3, profile.bond(kind))
    game.emit('talk', {
      id: asked.id, kind, text, allowed: list,
      context: {
        trust, memory: p.counts.sets ? kind === 'brass' && p.trust.brass ? p.trust.brass > 0 ? 'kept' : 'broken' : 'played' : 'fresh',
        promise: p.promise, requestedSol: p.members.includes('brass') && !p.members.includes('keys'),
        joined: [...p.members], rehearsed: p.members.filter(k => p.flags['rehearsed-' + k] === p.night),
        board: p.counts.sets ? p.flags.paid ?? '' : '', route: p.flags.route ?? '', district: state.district.id, crowd: Math.min(80, state.following)
      }
    })
    return true
  }
  function answered(id, out) {
    if (!asked || asked.id !== id || !state.talk) return false
    const {kind, text, allowed: list} = asked
    asked = null
    state.talk.waiting = false
    const line = clean(out?.line)
    const valid = line && list.includes(out.action) && allowed(kind).includes(out.action)
    const {line: words, action} = valid ? {line, action: out.action} : localReply(kind, text, list)
    if (action === 'pass') reply(kind, words)
    else act(kind, action, words)
    if (state.talk) state.talk.live = !!valid
    return true
  }

  return {
    call, choose, say, prompt, hit, close, open, tell, meet, stage, reply: answered, act, speakAs: reply,
    step() {
      if (asked && game.free > asked.until) answered(asked.id, null)
      // Walking away is always an answer.
      if (state.talk && at && dist(at, lead) > LEAVE) close()
      if (state.echo && near(state.echo.kind) > 240) state.echo = null
    }
  }
}
