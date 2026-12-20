// Everyone who walks in Bellwater. The game says who is where and in what mood;
// this turns that into people. One material, one bone texture, one draw for
// each look on screen.
//
//   const cast = createCast({bendMaterial, palette})
//   world.setCast(cast)                  // adds cast.root, calls cast.update
//   cast.event(e)                        // every event from game.drain(); a ring swings the sticks
//   cast.dress(slot, itemId)             // put something on; nothing blocks while it is sewn
//   cast.hero(kind, {item, pose})        // hold one figure up to the camera; hero(null) ends it
//   await cast.ready                     // the first four are dressed and on screen
import * as T from '../three.mjs'
import {createFlock} from './flock.mjs'
import {createAtelier} from './atelier.mjs'
import {Actor} from './act.mjs'
import {Cat} from './rogues.mjs'
import {lookFor, order, looks as people} from './folk.mjs'
import {starters, outfit, outfits} from './outfits.mjs'

const CROWD = 24, kinds = ['drum', 'bass', 'brass', 'keys']
const NEAR = 320, MID = 900, FACE = 285           // from here on a musician is seen as closely as a portrait
const FULL = .8, STREET = .6                     // how finely the four are modelled, up close and on the street
const hash = n => { const s = Math.sin(n * 91.7 + 4.1) * 43758.5453; return s - Math.floor(s) }
// Scene words for a pose, in the cast's own vocabulary.
const poses = {asleep: 'sleep', sleepwalk: 'sleep', basket: 'stand', 'behind-glass': 'wait', hidden: 'sneak', crouch: 'sneak', loaf: 'loaf', ride: 'wait', telescope: 'telescope',
  'one-leg': 'oneleg', sneeze: 'startle', shout: 'argue', turn: 'crank', leap: 'leap', laugh: 'cheer', tea: 'wait', tiptoe: 'sneak', accuse: 'point', hold: 'listen', river: 'wet', gone: 'gone', stretch: 'wake', play: 'stand', ferns: 'stand'}

export function createCast({bendMaterial, palette} = {}) {
  void palette
  const root = new T.Group(); root.name = 'cast'
  const flock = createFlock({bendMaterial, rows: 160}), atelier = createAtelier()
  const herds = new Map(), actors = new Map()
  const wearing = {drum: starters.drum, bass: starters.bass, brass: starters.brass, keys: starters.keys, shell: starters.shell, lantern: starters.lantern}
  const worn = {...wearing}                       // what the game last said, so a preview is not undone
  const stats = {triangles: 0, draws: 0, ms: 0, people: 0, models: 0, waiting: 0}
  const V = new T.Vector3(), eye = new T.Vector3(), ahead = new T.Vector3()
  let tick = 0, heroKind = null, heroPose = 'stand', heroSince = 0, joyful = 0, hushed = 0, last = null, firstDone
  const ready = new Promise(r => { firstDone = r })

  // --- models and herds
  const herd = (built, max, plain) => {
    let h = herds.get(built)
    if (!h) { h = flock.herd(built.geometry, max, plain); h.mesh.name = built.who + ' ' + (built.item || ''); root.add(h.mesh); herds.set(built, h); stats.models++ }
    return h
  }
  const look = {}                                 // townspeople: name -> [near, far]
  for (const name of Object.keys(people)) look[name] = [null, null]
  const folk = (name, far) => look[name][far] ??= atelier.get('folk', name, far ? .24 : .42)
  const tailor = (kind, how) => atelier.get(kind, wearing[kind], how, kind === 'drum' ? {shell: wearing.shell} : undefined)

  // --- actors, found by who they are
  const A = {x: 0, y: 0, z: 0, dx: 0, dz: 1, act: 'stand', also: null, tier: 0, look: null, play: undefined, mood: null}
  const eyeOn = {x: 0, z: 0, h: 55}, F = {dt: 0, beat: 0, t: 0, reduced: false, snap: false}
  function actor(key, built, seed, size, o) {
    let a = actors.get(key)
    if (!a) {
      a = built.body.four ? new Cat(built, flock) : new Actor(built, flock, {seed, size, ...o})
      a.tick = -9; a.built = built; a.half = null
      actors.set(key, a)
    } else if (a.built !== built && !built.body.four) a.wear(built)
    return a
  }
  // Is this spot worth drawing, and how closely is it seen?
  function seen(x, y, z) {
    if (!F.camera) return 0
    const dx = x - eye.x, dy = y + 40 - eye.y, dz = z - eye.z, d = dx * ahead.x + dy * ahead.y + dz * ahead.z
    if (d < -90) return -1
    const side = Math.sqrt(Math.max(0, dx * dx + dy * dy + dz * dz - d * d))
    return side > d * F.spread + 150 ? -1 : d
  }

  function place(src, act, also, tier, lookAt, play) {
    A.x = src.x; A.y = src.z || 0; A.z = src.y; A.dx = src.dx || 0; A.dz = src.dy ?? 1
    A.act = act; A.also = also || null; A.tier = tier; A.look = lookAt || null; A.play = play; A.mood = src.mood
  }

  // --- the four
  function musician(kind, src, state) {
    const close = heroKind === kind || !F.camera || Math.hypot(src.x - eye.x, src.y - eye.z) < FACE
    const built = close ? tailor(kind, FULL) || tailor(kind, STREET) || musician.last[kind] : tailor(kind, STREET) || tailor(kind, FULL) || musician.last[kind]
    if (!built) return
    musician.last[kind] = built
    const a = actor(kind, built, kinds.indexOf(kind) * .23 + .11, 1, {sway: kind === 'drum' ? 1.5 : 1, loose: 1})
    const talk = state.talk, tier = state.tier || 0, saying = state.saying
    const speaks = saying && (saying.id === kind || saying.who === kind)
    let act = 'stand', play, at = null
    if (heroKind === kind) { act = heroPose; play = heroPose === 'play' || heroPose === 'stand' ? 1 : 0 }
    else if (kind === 'drum') {
      act = src.mood === 'wet' ? 'wet' : joyful > 0 ? 'proud' : talk ? (speaks ? 'talk' : 'listen') : state.hint?.key === 'quiet' ? 'sneak' : 'stand'
      if (talk && talkAt(state)) at = eyeOn
    } else {
      act = src.mood === 'wet' ? 'wet' : src.mood === 'talk' ? 'talk' : src.mood === 'refuse' ? 'refuse' : src.mood === 'listen' ? 'listen' : !src.joined ? 'stand' : 'stand'
      play = src.mood === 'talk' || src.mood === 'refuse' || src.mood === 'wet' || src.mood === 'listen' ? 0 : src.mood === 'walk' && tier < 1 && kind === 'brass' ? 0 : 1
      if (speaks) { act = 'talk'; play = 0 }
      if (src.speed < 12) { eyeOn.x = state.lead.x; eyeOn.z = state.lead.y; eyeOn.h = 58; at = eyeOn }
    }
    place(src, act, null, tier, at, play)
    a.update(A, F)
    herd(built, 2).add(a, a.m)
    a.tick = tick
  }
  musician.last = {}
  function talkAt(state) {
    const who = state.talk?.who
    if (!who) return false
    for (const m of state.band) if (m.kind === who) { eyeOn.x = m.x; eyeOn.z = m.y; eyeOn.h = 58; return true }
    for (const s of state.scenes || []) for (const p of s.cast) if (p.id === who) { eyeOn.x = p.x; eyeOn.z = p.y; eyeOn.h = 52 + (p.z || 0); return true }
    return false
  }

  // --- everybody else
  function townsman(key, src, name, act, also, tier, lookAt, close, seed) {
    const d = seen(src.x, src.z || 0, src.y)
    if (d < 0) { const a = actors.get(key); if (a) a.tick = tick; return }
    const far = !close && d > NEAR, built = folk(name, far ? 1 : 0) || folk(name, 0) || look[name][1]
    if (!built) return
    const size = built.body.size * (close ? 1 : .95 + .1 * hash(seed + 3))
    const a = actor(key, built, hash(seed), size, {plain: 1, lag: (hash(seed + 7) - .5) * .09, loose: .8 + .5 * hash(seed + 1), sway: .6 + hash(seed + 2)})
    a.plain = !close; a.size = size
    const skip = close || d < NEAR ? 1 : d < MID ? 2 : 3
    place(src, act, also || (built.body.stance && !also && act !== 'talk' ? built.body.stance : null), tier, lookAt)
    if (a.tick === tick - 1 && skip > 1 && (tick + a.row) % skip) a.glide(A)
    else { const dt = F.dt; F.dt = a.tick === tick - 1 ? dt * skip : dt; a.update(A, F); F.dt = dt }
    a.tick = tick
    const c = people[name].colours
    herd(built, CROWD, built === look[name][1]).add(a, a.m, c[Math.floor(hash(seed + 5) * c.length)])
    return a
  }
  function walker(a, state) {
    const name = lookFor(a.look), tier = state.tier || 0, s = hash(a.id + 11), moving = a.speed > 10
    if (a.kind === 'guest' && name === 'cat') return beast('cat' + a.id, a, 'walk', state)
    let act = a.mood, also = null
    if (moving && a.mood === 'walk') act = tier > 1 && s < (tier > 2 ? .85 : .45) ? 'bop' : 'stand'
    else if (a.mood === 'dance') act = tier < 3 && s > .7 ? 'clap' : tier > 2 && s > .8 ? 'cheer' : 'dance'
    else if (a.mood === 'listen') act = tier > 0 && s > .5 ? 'clap' : 'listen'
    if (a.startle > 0) act = 'startle'
    const holds = s < .3 && !people[name].held
    if (holds) also = tier > 1 ? 'aloft' : 'carry'
    if (!moving) { eyeOn.x = state.lead.x; eyeOn.z = state.lead.y; eyeOn.h = 60 }
    const who = townsman(a.id, a, name, act, also, tier, moving ? null : eyeOn, a.kind === 'guest', a.id + (a.look | 0) * 3)
    if (holds && who) light(who, state)
  }
  // The lantern rides on the hand of whoever carries it.
  function light(who, state) {
    const built = atelier.get('lantern', wearing.lantern, .6) || light.last
    if (!built) return
    light.last = built
    who.light = true
    herd(built, 40, true).add(who, who.m, null, .75 + .25 * Math.exp(-4 * (F.beat - Math.floor(F.beat))) + .12 * (state.tier || 0))
  }
  function beast(key, src, act, state) {
    const d = seen(src.x, src.z || 0, src.y), built = look.cat
      || (look.cat = atelier.get('cat', '', .8))
    if (!built || d < 0) return
    const a = actor(key, built, .4, 1)
    eyeOn.x = state.lead.x; eyeOn.z = state.lead.y; eyeOn.h = 50
    place(src, act, null, state.tier || 0, eyeOn)
    a.update(A, F); a.tick = tick
    herd(built, 2).add(a, a.m)
  }
  function clerk(c, state) {
    const act = c.mood === 'dance' ? 'waltz' : c.mood === 'alert' ? 'alert' : c.mood === 'writing' ? 'write' : c.mood === 'leave' ? 'stand' : 'lantern'
    if (c.mood === 'alert' || c.mood === 'writing') { eyeOn.x = state.lead.x; eyeOn.z = state.lead.y; eyeOn.h = 58 }
    townsman('clerk' + c.id, c, 'clerk', act, c.mood === 'leave' ? 'carry' : null, 0, c.mood === 'alert' || c.mood === 'writing' ? eyeOn : null, true, c.id * 1.7 + (c.look | 0))
  }
  function extra(scene, p, state) {
    const pose = poses[p.pose] || p.pose
    if (pose === 'gone') return
    if (p.look === 'cat') return beast(scene.id + p.id, p, p.pose, state)
    const speaks = state.saying && (state.saying.id === p.id || state.saying.who === p.id) || state.talk?.who === p.id && pose !== 'sit'
    let act = speaks && !/sit|fish|sleep|chess/.test(pose) ? 'talk' : pose
    if (p.look === 'chessplayer' || p.look === 'professor') act = pose === 'sit' ? 'chess' : act
    const walking = p.speed > 10
    if (walking && act !== 'sleep' && act !== 'sneak') act = 'stand'
    eyeOn.x = state.lead.x; eyeOn.z = state.lead.y; eyeOn.h = 58
    const at = speaks || /wait|listen|talk|wave/.test(act) ? eyeOn : null
    if (p.look === 'registrar') return ledger(p, act, at, state)
    const name = p.look === 'fisherman' ? 'angler' : lookFor(p.look)
    townsman(scene.id + p.id, p, name, act, null, act === 'dance' ? 2 : 0, at, true, p.id.length * 3.1 + p.id.charCodeAt(0))
  }
  function ledger(p, act, at, state) {
    const built = look.registrar || (look.registrar = atelier.get('registrar', '', .9))
    if (!built || seen(p.x, p.z || 0, p.y) < 0) return
    const a = actor('registrar', built, .37, 1.02, {sway: .4, loose: .6})
    place(p, act === 'dance' ? 'waltz' : act, /hum|talk|dance|waltz/.test(act) ? null : 'carry', act === 'dance' ? 2 : 0, at)
    a.update(A, F); a.tick = tick
    herd(built, 1).add(a, a.m)
    void state
  }

  // --- what happened
  function event(e) {
    const m = actors.get('drum')
    if (e.type === 'ring') {
      if (e.kind === 'brass' || e.kind === 'bass' || e.kind === 'keys') return
      m?.hit?.((e.quality === 'off' ? .55 : e.quality === 'perfect' ? 1 : .8) + .16 * (e.tier || 0))
    } else if (e.type === 'rank' || e.type === 'star' || e.type === 'achievement' || e.type === 'set' && e.phase === 'bow') joyful = 2.4
    else if (e.type === 'caught') hushed = .9
    else if (e.type === 'equip') sync(last)
  }
  // Follow the game's wardrobe, and only when it changes.
  function sync(state) {
    const q = state?.profile?.equipped
    if (!q) return
    const set = (slot, id) => { if (id && worn[slot] !== id) { worn[slot] = id; wearing[slot] = id } }
    set('drum', q.mara); set('bass', q.bass); set('brass', q.brass); set('keys', q.keys); set('shell', q.drum); set('lantern', q.lantern)
  }
  function dress(slot, id) {
    if (slot === 'ring') return Promise.resolve()     // light on the ground, the world draws it
    const o = outfit(id)
    if (slot === 'mara') wearing.drum = id
    else if (slot === 'drum') wearing.shell = id
    else if (slot === 'lantern') wearing.lantern = id
    else if (o?.kind) wearing[o.kind] = id
    else if (wearing[slot]) wearing[slot] = id
    if (slot === 'lantern') return atelier.wait('lantern', wearing.lantern, .6)
    const kind = slot === 'mara' || slot === 'drum' ? 'drum' : o?.kind || slot
    return atelier.wait(kind, wearing[kind], FULL, kind === 'drum' ? {shell: wearing.shell} : undefined)
  }
  function hero(kind, {item, pose = 'stand'} = {}) {
    heroKind = kind === 'mara' ? 'drum' : kind || null
    heroPose = pose; heroSince = 0
    if (heroKind && item) { const o = outfit(item); return dress(o?.slot || heroKind, item) }
    return Promise.resolve()
  }

  function update(state, frame) {
    const from = performance.now()
    tick++; last = state
    F.dt = Math.min(frame.dt ?? 1 / 60, .1); F.beat = frame.beat ?? 0; F.t = frame.t ?? 0; F.reduced = !!frame.reduced; F.camera = frame.camera || null
    if (frame.events) for (let i = 0; i < frame.events.length; i++) event(frame.events[i])
    if (F.camera) { F.camera.getWorldPosition(eye); F.camera.getWorldDirection(ahead); const v = Math.tan(F.camera.fov * Math.PI / 360); F.spread = Math.sqrt(1 + F.camera.aspect * F.camera.aspect) * v * 1.05 }
    joyful = Math.max(0, joyful - F.dt); hushed = Math.max(0, hushed - F.dt); heroSince += F.dt
    if (tick % 30 === 1) sync(state)
    flock.begin()
    const lead = state.lead
    if (heroKind && heroKind !== 'drum') musician(heroKind, lead, state)
    else musician('drum', lead, state)
    const clear = heroKind ? 150 : 0, near = (p) => clear && (p.x - lead.x) ** 2 + (p.y - lead.y) ** 2 < clear * clear
    for (let i = 0; i < state.band.length; i++) { const m = state.band[i]; if (m.kind !== heroKind && !near(m) && seen(m.x, m.z || 0, m.y) >= 0) musician(m.kind, m, state) }
    for (let i = 0; i < state.crowd.length; i++) { const a = state.crowd[i]; if (!near(a)) walker(a, state) }
    const clerks = state.clerks || [], scenes = state.scenes || []
    for (let i = 0; i < clerks.length; i++) if (!near(clerks[i])) clerk(clerks[i], state)
    let boss = false
    for (let i = 0; i < scenes.length; i++) for (let j = 0; j < scenes[i].cast.length; j++) { const p = scenes[i].cast[j]; if (p.look === 'registrar') boss = true; extra(scenes[i], p, state) }
    if (state.registrar && !boss) ledger(state.registrar, 'lantern', null, state)
    flock.end()
    if (tick % 240 === 0) for (const [k, a] of actors) if (tick - a.tick > 600 && !kinds.includes(k)) { a.free(); actors.delete(k) }
    const s = flock.stats()
    stats.draws = s.draws; stats.triangles = s.triangles; stats.people = s.people; stats.waiting = atelier.pending
    stats.ms += (performance.now() - from - stats.ms) * .08
  }

  // The four come first, then the neighbours in the order the game hands them out.
  atelier.wait('drum', wearing.drum, FULL, {shell: wearing.shell}).then(() => firstDone())
  for (const k of ['bass', 'brass', 'keys']) atelier.get(k, wearing[k], STREET)
  for (const n of order) folk(n, 0)
  atelier.get('lantern', wearing.lantern, .6); folk('clerk', 0); look.registrar = atelier.get('registrar', '', .9); look.cat = atelier.get('cat', '', .8)
  for (const n of order) folk(n, 1)
  for (const n of Object.keys(people)) folk(n, 0)
  for (const k of kinds) { tailor(k, STREET); tailor(k, FULL) }

  return {root, update, event, dress, hero, stats, ready, uniforms: flock.uniforms, wearing,
    dispose() { for (const h of herds.values()) h.dispose(); for (const a of actors.values()) a.free() }}
}
export {outfits}
