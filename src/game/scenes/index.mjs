// Small staged moments on street corners. They play whether or not you join in,
// each has more than one ending, and the street remembers which one it got.
import {dist, settle} from '../geo.mjs'
import {districtAt} from '../../districts.mjs'
import {lowMoon} from './lowmoon.mjs'
import {hills} from './hills.mjs'
import {waters} from './waters.mjs'
import {markets} from './markets.mjs'
import {hints} from './hints.mjs'
import {spots} from './spots.mjs'

const NEAR = 900, FAR = 1180
export const defs = [...lowMoon, ...hills, ...waters, ...markets]
for (const d of defs) d.district = districtAt(spots[d.id].x, spots[d.id].y).id
export const sceneList = defs.map(({id, title, hook, district, outcomes}) =>
  ({id, title, hook, district, outcomes: Object.keys(outcomes), ...spots[id]}))

export function createScenes(game) {
  const {state, p, profile, lead} = game
  const live = state.scenes
  let scan = 0

  const record = id => p.scenes[id] ??= {outcomes: [], last: null, night: 0, visits: 0}
  const seen = id => !!p.scenes[id]?.outcomes.length

  function load(def) {
    const at = spots[def.id], r = p.scenes[def.id]
    const s = {
      id: def.id, type: def.id, title: def.title, x: at.x, y: at.y, phase: 'idle', t: 0, cast: [], props: [], cue: null,
      last: r?.last ?? null, again: !!r?.outcomes.length, outcome: null, data: {}
    }
    const $ = tools(def, s)
    Object.defineProperty(s, '$', {value: $})
    Object.defineProperty(s, 'def', {value: def})
    live.push(s)
    const done = r?.night === p.night && r.last
    if (done) { s.phase = 'after'; s.outcome = r.last }
    def.setup(s, $)
    if (done) def.after?.(s, $, r.last, false)
    return s
  }
  function drop(i) {
    if (state.talk?.scene === live[i].id) game.talks.close()
    if (live[i].id === 'lamplighter') live[i].$.hint(null)
    live.splice(i, 1)
  }

  // What a scene script can do. Scripts never touch the profile or the crowd directly.
  function tools(def, s) {
    const $ = {
      game, lead, rnd: game.rnd, flags: p.flags, seen, member: k => p.members.includes(k),
      get beat() { return state.beat }, get now() { return game.free }, get busy() { return game.busy || !!state.talk },
      // The bar line at least `beats` from now.
      bar: beats => Math.ceil((state.beat + beats) / 4) * 4,
      hint(key, text) { state.hint = key ? {key, text} : state.hint?.key === 'quiet' ? null : state.hint },
      near: (r, q = s) => dist(q, lead) < r,
      who: id => s.cast.find(c => c.id === id),
      prop: id => s.props.find(o => o.id === id),
      person(id, look, x, y, more) {
        const c = {id, look, name: id, x, y, z: 0, dx: 0, dy: 1, speed: 0, stride: 0, pose: 'stand', mood: 'calm', ...more}
        s.cast.push(c)
        return c
      },
      thing(id, type, x, y, z = 0, prop = 'idle', more) {
        const o = {id, type, x, y, z, state: prop, ...more}
        s.props.push(o)
        return o
      },
      say(id, line, {now = false} = {}) {
        const c = $.who(id)
        game.say(id, line, {name: c?.name ?? id, x: c?.x ?? s.x, y: c?.y ?? s.y, now})
      },
      mara: (line, now = false) => game.say('drum', line, {now}),
      to(phase) {
        if (s.phase === phase) return
        s.phase = phase
        s.t = 0
        game.emit('scene', {id: s.id, phase})
      },
      page(id, line, options, pick, extra) {
        const c = $.who(id)
        game.talks.open({who: extra?.who ?? id, name: c?.name ?? id, line, scene: s.id,
          options: options.map(([key, label]) => ({id: key, label})), pick, ...extra}, c ?? s)
      },
      shut: () => game.talks.close(),
      walk(c, to, speed, dt) {
        const d = dist(c, to)
        if (d < 1.5) { c.speed = 0; return true }
        const k = Math.min(1, speed * dt / d)
        game.parade.place(c, {x: c.x + (to.x - c.x) * k, y: c.y + (to.y - c.y) * k}, dt, 56)
        return d < 8
      },
      face(c, q = lead) {
        const d = dist(c, q) || 1
        c.dx = (q.x - c.x) / d
        c.dy = (q.y - c.y) / d
      },
      wake: (radius, force = 1, q = s) => game.ring({x: q.x, y: q.y, radius, force, through: true, high: true}),
      lights(radius) { game.lamps.forEach((l, i) => { if (dist(l, s) < radius) game.light(i) }) },
      dark(radius) { game.lamps.forEach((l, i) => { if (dist(l, s) < radius) game.lit[i] = 0 }) },
      // Somebody from the scene falls in behind.
      follow(look, name, at = s) {
        if (game.parade.following() >= 90) return
        game.joined(game.parade.add(settle(at.x, at.y), {look, name, kind: 'guest'}))
      },
      crowd(n) { for (let i = 0; i < n; i++) if (game.parade.following() < state.limit) game.joined(game.parade.add(settle(s.x + (game.rnd() - .5) * 160, s.y + (game.rnd() - .5) * 90))) },
      once: key => s.data['_' + key] ? false : (s.data['_' + key] = true),
      // A finished corner can still have one more thing to say tonight.
      reopen() { if (s.phase === 'after') s.phase = 'play' },
      finish(outcome) {
        if (s.phase === 'after') return
        const r = record(s.id), first = !r.outcomes.includes(outcome), gift = def.outcomes[outcome]
        if (!gift) throw new Error(s.id + ' has no ending called ' + outcome)
        if (first) r.outcomes.push(outcome)
        Object.assign(r, {last: outcome, night: p.night, visits: r.visits + 1})
        s.outcome = outcome
        s.cue = null
        s.phase = 'after'
        s.t = 0
        game.emit('scene', {id: s.id, phase: 'end', outcome, first, title: def.title, says: gift.says})
        const paid = first && profile.claim('scene:' + s.id + ':' + outcome, {xp: gift.xp ?? 50, marks: gift.marks ?? 5, seal: gift.seal ?? 0}, def.title)
        if (!paid) profile.reward({xp: 12, marks: 2}, def.title)
        game.sheet.note('scene', 1)
        def.after?.(s, $, outcome, true)
        profile.touch()
        game.journal.refresh()
      }
    }
    return $
  }

  function prompt() {
    for (const s of live) {
      const label = s.def.prompt?.(s, s.$)
      if (label) return {kind: 'scene', id: s.id, label, key: 'E', idle: s.phase === 'after' && !s.def.urgent?.(s, s.$)}
    }
    return null
  }

  return {
    prompt, defs,
    get registrar() {
      const s = live.find(x => x.id === 'registrar')
      return s?.cast.find(c => c.id === 'registrar') ?? null
    },
    registrarRests() { const s = live.find(x => x.id === 'registrar'); if (s) s.def.rest(s, s.$) },
    call() { const now = prompt(), s = now && live.find(x => x.id === now.id); if (s) s.def.call(s, s.$) },
    hit(quality, at) { for (const s of [...live]) if (dist(s, lead) < 620) s.def.hit?.(s, s.$, quality, at) },
    power(kind) { for (const s of [...live]) if (dist(s, lead) < 620) s.def.power?.(s, s.$, kind) },
    played(result) { for (const d of defs) d.played?.(result, game) },
    night() {
      // Corners out of sight change overnight. The one you are standing on waits.
      for (let i = live.length - 1; i >= 0; i--) if (dist(live[i], lead) > 620) drop(i)
    },
    // Where a scene would like your feet next. Mostly that is its own corner.
    goal(id) {
      const s = live.find(x => x.id === id)
      return s && s.phase !== 'after' && s.def.goal?.(s, s.$) || {x: spots[id].x, y: spots[id].y}
    },
    // A corner that could end another way, if it has already reset since last time.
    nudge() {
      let best = null
      for (const d of defs) {
        const r = p.scenes[d.id]
        if (!r?.outcomes.length || r.night === p.night || live.some(s => s.id === d.id && s.phase === 'after') || d.open && !d.open(game)) continue
        const left = Object.entries(hints[d.id]).find(([id, [, can]]) => !r.outcomes.includes(id) && (!can || can(game)))
        const n = dist(spots[d.id], lead)
        if (left && (!best || n < best.d)) best = {type: d.id, hook: left[1][0], d: n, ...spots[d.id]}
      }
      return best
    },
    unseen() {
      let best = null
      for (const d of defs) {
        if (seen(d.id) || d.open && !d.open(game)) continue
        const n = dist(spots[d.id], lead)
        if (!best || n < best.d) best = {type: d.id, hook: d.hook, d: n, ...spots[d.id]}
      }
      return best
    },
    step(dt, beats) {
      scan -= dt
      if (scan <= 0) {
        scan = .3
        for (let i = live.length - 1; i >= 0; i--) {
          const s = live[i], far = dist(s, lead)
          // Yesterday's ending clears away once you have walked on a little.
          if (far > FAR || far > 350 && s.phase === 'after' && p.scenes[s.id]?.night !== p.night) drop(i)
        }
        for (const d of defs) if (dist(spots[d.id], lead) < NEAR && !live.some(s => s.id === d.id) && (!d.open || d.open(game))) load(d)
      }
      for (const s of [...live]) {
        s.t += beats
        s.def.tick?.(s, s.$, dt, beats)
      }
    }
  }
}
