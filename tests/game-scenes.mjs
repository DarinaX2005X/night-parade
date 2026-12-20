// Every street scene, played by hand to every ending it claims to have.
import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync, readdirSync} from 'node:fs'
import {defs, sceneList} from '../src/game/scenes/index.mjs'
import {hints} from '../src/game/scenes/hints.mjs'
import {spots} from '../src/game/scenes/spots.mjs'
import {achievements, items} from '../src/game/catalog.mjs'
import {chains} from '../src/game/chains.mjs'
import {districts} from '../src/districts.mjs'
import {inside} from '../src/map.mjs'
import {asks} from '../src/game/asks.mjs'
import {dist, visible} from '../src/game/geo.mjs'
import {player} from './game-player.mjs'

const band = ['bass', 'brass', 'keys']
const base = {intro: false, members: band, counts: {sets: 1}, claimed: ['visit:moon']}

// Arrive at a corner with nobody else's business in the way.
function at(id, {from = [0, 330], save = {}, ...how} = {}) {
  const b = player({seed: 5, drum: 0, care: .02, save: {...base, ...save}, ...how})
  b.game.tools.parade.jump({x: spots[id].x + from[0], y: spots[id].y + from[1]})
  b.tick(40)
  b.scene = () => b.state.scenes.find(s => s.id === id)
  b.near = (x = 0, y = 70) => b.walk({x: spots[id].x + x, y: spots[id].y + y}, {limit: 30})
  b.ended = () => b.saw('scene', {id, phase: 'end'}).at(-1)?.outcome
  b.drumming = (beats = 60) => { b.drum = 1; b.until(() => b.ended(), beats); b.drum = 0 }
  b.say = (...ids) => { assert(b.game.call(), id + ' has no prompt'); b.tick(2); if (ids.length) assert(b.pick(...ids), id + ' did not offer ' + ids) }
  return b
}
const clumsy = (b, beats = 40) => {
  for (let i = 0; i < beats * 2 && !b.ended(); i++) { b.until(s => { const f = s.beat % 1; return f > .36 && f < .42 }, 2); b.game.hit(b.beat); b.tick(6) }
}

const ways = {
  baker: {
    rise() { const b = at('baker', {from: [0, 200]}); b.near(0, 40); b.drumming(); return b },
    flat() { const b = at('baker', {from: [0, 200]}); b.near(0, 40); clumsy(b); return b }
  },
  cat: {
    purr() { const b = at('cat', {from: [0, 180]}); b.near(40, -60); b.wait(14); return b },
    chase() {
      const b = at('cat', {from: [0, 180]})
      b.drum = 1
      // Follow him from awning to awning.
      for (let i = 0; i < 12 && !b.ended(); i++) { const c = b.scene().cast[0]; b.walk({x: Math.max(400, Math.min(670, c.x)), y: c.y}, {limit: 4, within: 40}); b.wait(3) }
      return b
    },
    bounce() { const b = at('cat', {from: [0, 180]}); b.near(0, 0); b.game.power('bass', b.beat); b.tick(4); return b }
  },
  window: {
    open() { const b = at('window', {from: [-130, 20]}); b.near(0, 0); b.game.power('keys', b.beat); b.tick(4); return b },
    neighbour() { const b = at('window', {from: [-130, 20]}); b.near(0, 0); b.game.power('bass', b.beat); b.wait(2); b.game.power('brass', b.beat); b.tick(4); return b }
  },
  registrar: {
    duet() { const b = at('registrar', {from: [0, 200]}); b.near(0, 60); b.say('drum'); b.drumming(); return b },
    slip() { const b = at('registrar', {from: [0, 200]}); b.walk({x: -235, y: 560}); b.wait(1); return b },
    bearer() { const b = at('registrar', {from: [0, 200], save: {flags: {licence: 'stamped'}}}); b.near(0, 60); b.say('all'); b.tick(4); return b }
  },
  lamplighter: {
    dream() { const b = at('lamplighter', {from: [0, 360]}); b.walk({x: 0, y: -2960}); b.wait(2); return b },
    crash() { const b = at('lamplighter', {from: [0, 360]}); b.near(0, 100); b.game.hit(b.beat); b.tick(4); return b }
  },
  laundry: {
    flags() { const b = at('laundry', {from: [0, 420], hurry: true}); b.walk({x: -1180, y: -2560}); b.tick(4); return b },
    tangle() { const b = at('laundry', {from: [0, 420]}); b.walk({x: -1180, y: -2560}); b.tick(4); return b }
  },
  rope: {
    skip() { const b = at('rope', {from: [0, 60]}); b.near(0, 20); b.say(); b.drumming(40); return b },
    bow() { const b = at('rope', {from: [0, 60]}); b.near(0, 20); b.say(); b.until(() => b.ended(), 40); return b }
  },
  mayor: {
    home() { const b = at('mayor', {from: [0, 200]}); b.walk({x: -2650, y: -250}); b.say(); b.walk({x: -2700, y: -650}); b.until(() => b.ended(), 40); return b },
    woken() { const b = at('mayor', {from: [0, 200]}); b.walk({x: -2650, y: -200}); clumsy(b); return b }
  },
  ferrymen: {
    truce() { const b = at('ferrymen', {from: [0, 250]}); b.near(0, 20); b.say('kind'); b.tick(4); return b },
    shanty() { const b = at('ferrymen', {from: [0, 250]}); b.near(0, 20); b.drumming(); return b },
    louder() { const b = at('ferrymen', {from: [0, 250]}); b.near(0, 20); b.say('plain'); b.tick(4); return b }
  },
  statue: {
    caught() { const b = at('statue', {from: [200, 0]}); b.near(120, 10); b.until(() => b.ended(), 60); return b },
    behind() { const b = at('statue', {from: [220, 0]}); b.near(90, 10); b.walk({x: 5360, y: 2450}); b.until(() => b.ended(), 20); return b },
    relief() { const b = at('statue', {from: [200, 0], save: {flags: {bruno: true}}}); b.near(80, 10); b.say(); b.tick(4); return b }
  },
  boats: {
    win() { const b = at('boats'); b.near(0, 20); b.say(); b.drumming(60); return b },
    lose() { const b = at('boats'); b.near(0, 20); b.say(); b.until(() => b.ended(), 60); return b }
  },
  fisher: {
    catch() { const b = at('fisher'); b.near(0, 20); b.until(() => b.ended(), 30); return b },
    ripple() { const b = at('fisher'); b.near(0, 20); b.drumming(); return b }
  },
  tram: {
    thump() {
      const b = at('tram', {from: [0, 60]})
      b.until(() => b.scene().data.on && Math.abs(b.scene().props[0].y - b.state.lead.y) < 300, 60)
      b.game.power('bass', b.beat); b.tick(4)
      return b
    },
    chase() { const b = at('tram', {from: [0, 60]}); b.until(() => b.ended(), 160); return b }
  },
  suitcase: {
    open() {
      const b = at('suitcase', {from: [-200, 60]}); b.near(-60, 20)
      const done = new Set()
      b.until(() => {
        const c = b.scene().cue, bar = b.scene().data.bar
        if (c?.mine) c.pattern.forEach((n, i) => { const k = bar + ':' + i; if (!done.has(k) && c.at >= n && c.at < n + .2) { done.add(k); b.game.hit(b.beat) } })
        return b.ended()
      }, 90)
      return b
    },
    porter() { const b = at('suitcase', {from: [-200, 60]}); b.near(-30, 20); b.say(); b.tick(4); return b }
  },
  chess: {
    swap() { const b = at('chess'); b.near(0, 60); b.say('swap'); b.tick(4); return b },
    blitz() { const b = at('chess'); b.near(0, 60); b.say('blitz'); b.drumming(); return b },
    rain() { const b = at('chess'); b.near(0, 60); b.say('rain'); b.tick(4); return b }
  },
  dyer: {
    red() { const b = at('dyer', {from: [100, 60]}); b.near(0, 20); b.drumming(); return b },
    gold() { const b = at('dyer', {from: [100, 60]}); b.near(0, 20); b.game.power('brass', b.beat); b.tick(4); return b },
    violet() { const b = at('dyer', {from: [100, 60]}); b.near(0, 20); b.game.power('keys', b.beat); b.tick(4); return b },
    teal() { const b = at('dyer', {from: [100, 60]}); b.near(0, 20); b.game.power('bass', b.beat); b.tick(4); return b }
  }
}

for (const scene of sceneList) for (const outcome of scene.outcomes) {
  test(scene.title + ' can end in ' + outcome, () => {
    assert(ways[scene.id]?.[outcome], 'nobody has tried ' + scene.id + '/' + outcome)
    const b = ways[scene.id][outcome]()
    assert.equal(b.ended(), outcome)
    const end = b.saw('scene', {id: scene.id, phase: 'end'})[0]
    assert(end.first && end.says)
    assert(b.state.profile.scenes[scene.id] || (b.tick(30), b.state.profile.scenes[scene.id]))
    const again = b.saw('reward').filter(e => e.why === scene.title)
    assert.equal(again.length, 1, 'paid once')
    // The street keeps the ending tonight, and has moved on by the next night.
    const save = b.game.save()
    const same = at(scene.id, {save, from: [0, 0]})
    if (same.scene()) assert.equal(same.scene().phase, 'after')
    const later = at(scene.id, {save: {...save, night: save.night + 1, flags: {}}, from: [0, 0]})
    assert(later.scene().again && later.scene().phase !== 'after')
    later.wait(8)
    const first = at(scene.id, {from: [0, 0]})
    first.wait(8)
    const cast = later.scene().cast.map(c => c.id).filter(id => id !== 'ott')
    const line = x => x.saw('say').filter(e => cast.includes(e.who) || e.who === 'drum' && scene.id !== 'window').map(e => e.line)[0]
    if (line(first) && line(later)) assert.notEqual(line(first), line(later), 'the second visit says the same thing')
  })
}

test('all seven districts have a scene, and every corner is on a street', () => {
  assert(sceneList.length >= 12)
  for (const d of districts) assert(sceneList.some(s => s.district === d.id), d.name)
  for (const s of sceneList) {
    assert(inside(s.x, s.y), s.id)
    assert(s.outcomes.length >= 2)
    for (const id of Object.keys(hints[s.id])) assert(s.outcomes.includes(id), s.id + '/' + id)
  }
})

test('people stand where people can stand', () => {
  for (const d of defs) {
    const b = at(d.id, {from: [0, 0]})
    for (const c of b.scene().cast) if (!c.afloat && !c.aboard && c.pose !== 'gone' && !(c.z > 0) && !inside(c.x, c.y)) {
      // Someone on the kerb is fine. Someone inside a wall is not.
      assert([[40, 0], [-40, 0], [0, 40], [0, -40]].some(([x, y]) => inside(c.x + x, c.y + y)), d.id + ' ' + c.id)
    }
  }
})

test('every chain can be finished from a fresh save', () => {
  // Scenes are proven above, so here each step only has to become true in order.
  const b = player({seed: 3, drum: 0, save: base})
  const p = b.game.tools.p
  for (const c of chains) {
    for (const s of c.steps) assert(s.text && s.why && s.where(b.game.tools))
    if (c.id === 'band') continue
    const ids = {rolls: ['baker', 'ferrymen', 'boats'], moon: ['window', 'fisher'], licence: ['registrar', 'mayor'], sheets: ['laundry', 'dyer', 'rope'], late: ['tram', 'suitcase', 'statue']}[c.id]
    for (const id of ids) p.scenes[id] = {outcomes: [sceneList.find(s => s.id === id).outcomes[0]], last: 'x', night: 1, visits: 1}
    if (c.id === 'moon') p.flags['moon-dance'] = true
    if (c.id === 'licence') p.flags.licence = 'shown'
  }
  b.tick(60)
  for (const c of chains) if (c.id !== 'band') {
    const a = achievements.find(x => x.metric === 'chain:' + c.id)
    assert(b.state.profile.achievements.includes(a.id), c.id)
    if (a.item) assert(b.state.profile.items.includes(a.item), a.item)
  }
  for (const i of items.filter(x => x.need === 'nobodys-licence')) assert(b.game.equip(i.slot, i.id))
})

test('lines fit a speech slip', () => {
  const dir = new URL('../src/game/', import.meta.url)
  for (const file of [...readdirSync(dir), ...readdirSync(new URL('scenes/', dir)).map(f => 'scenes/' + f)].filter(f => f.endsWith('.mjs'))) {
    const text = readFileSync(new URL(file, dir), 'utf8').replace(/^\s*\/\/.*$/gm, '')
    for (const [, line] of text.matchAll(/'((?:[^'\\\n]|\\.)*)'/g)) assert(line.length <= 90, file + ': ' + line.length + ' ' + line)
  }
})

test('every voice from a window can be given what it asks for', () => {
  for (const a of asks) {
    const b = player({seed: 7, drum: 0, care: .02, save: base}), g = b.game.tools
    g.parade.jump({x: -435, y: 1530})
    b.tick(4)
    g.houses.forEach((h, i) => { if (dist(h, b.state.lead) < 320) g.rouse(i, 2, {high: true}) })
    const house = g.houses.findIndex((h, i) => b.state.awake[i] >= 1 && visible(b.state.lead, g.doors[i]))
    const xp = b.game.save().xp
    b.state.ask = {id: a.id, does: a.does, kind: a.kind, house, got: 0, need: a.need ?? 1, left: 60, marks: a.marks, seal: a.seal, people: a.people, yes: a.yes}
    if (a.does === 'beat' || a.does === 'groove') b.drum = 1
    if (a.does === 'power') b.game.power(a.kind, b.beat)
    if (a.does === 'come') b.walk(g.doors[house])
    b.until(() => b.saw('ask', {done: true}).length, 56)
    assert.equal(b.saw('ask', {id: a.id, done: true}).length, 1, a.id)
    assert(b.game.save().xp > xp)
    assert(a.marks || a.seal || a.people, a.id + ' pays in kind')
    b.state.ask = {id: a.id, does: 'come', house: 0, left: 1, got: 0, need: 1}
    b.wait(2)
    assert.equal(b.state.ask, null, 'ignoring it is fine')
  }
})

test('the band talks between streets, and never repeats an exchange', () => {
  const b = player({seed: 7, drum: 0, save: {...base, counts: {sets: 3, sealedSets: 4, caught: 1, bridgeFalls: 1}}})
  b.game.tools.parade.jump({x: 2180, y: -400})
  b.wait(1400)
  const said = b.saw('say').filter(e => ['drum', ...band].includes(e.who)).map(e => e.line)
  assert(said.length > 12, said.length + ' lines')
  assert.equal(new Set(said).size, said.length)
})

test('no finished corner stands between you and a musician or a stage', () => {
  const scenes = Object.fromEntries(sceneList.map(s => [s.id, {outcomes: [s.outcomes[0]], last: s.outcomes[0], night: 1, visits: 1}]))
  for (const kind of band) {
    const b = player({drum: 0, save: {...base, members: band.filter(k => k !== kind), scenes, flags: {button: true}}})
    const {x, y} = b.state.band.find(m => m.kind === kind)
    b.game.tools.parade.jump({x, y: y + 40})
    b.tick(40)
    assert.equal(b.state.prompt?.id, kind)
  }
  for (const d of districts) {
    const b = player({drum: 0, save: {...base, scenes}})
    b.game.tools.parade.jump({x: d.x, y: d.y + 40})
    b.tick(40)
    assert.equal(b.state.prompt?.kind, 'stage', d.name)
  }
})
