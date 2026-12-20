// The rules of the street, checked through the same calls the screens use.
import assert from 'node:assert/strict'
import test from 'node:test'
import {createGame, houses, lamps} from '../src/game/index.mjs'
import {achievements, items, prices, ranks} from '../src/game/catalog.mjs'
import {KEY, migrate, restore} from '../src/game/profile.mjs'
import {dist, random, visible} from '../src/game/geo.mjs'
import {spots} from '../src/game/scenes/spots.mjs'
import {nightOf, nights} from '../src/game/tonight.mjs'
import {districts} from '../src/districts.mjs'
import {inside} from '../src/map.mjs'
import {formBand, player} from './game-player.mjs'

const band = ['bass', 'brass', 'keys']
const done = {intro: false, members: band, claimed: ['visit:moon']}
const shelf = (start = {}) => {
  const data = new Map(Object.entries(start))
  return {getItem: k => data.get(k) ?? null, setItem: (k, v) => data.set(k, v), data}
}
const put = (b, x, y) => { b.game.tools.parade.jump({x, y}); b.tick(2) }
const people = (b, n) => { for (let i = 0; i < n; i++) b.game.tools.parade.add({x: b.state.lead.x, y: b.state.lead.y}) }

test('the drum is judged against the beat', () => {
  const b = player({drum: 0, save: done})
  b.wait(8)
  const top = Math.ceil(b.beat) + 4
  const tries = [[0, 'perfect'], [1.09, 'perfect'], [2.15, 'good'], [2.85, 'good'], [4.3, 'off'], [5.5, 'off']]
  for (const [at, quality] of tries) assert.equal(b.game.hit(top + at).quality, quality, at)
  assert.equal(b.state.combo, 0)
  // Two taps inside one beat are a stumble, and a bounced key is nothing at all.
  assert.equal(b.game.hit(top + 8).quality, 'perfect')
  const hits = b.game.save().counts.hits
  b.game.hit(top + 8.05)
  assert.equal(b.game.save().counts.hits, hits)
  assert.equal(b.game.hit(top + 8.18).quality, 'off')
})

test('groove climbs through four tiers, each with a wider ring, and settles when nobody plays', () => {
  const b = player({drum: 1, care: 0, save: done})
  const seen = new Map()
  b.until(s => { seen.set(s.tier, Math.max(seen.get(s.tier) ?? 0, ...b.saw('ring').filter(e => e.tier === s.tier).map(e => e.radius), 0)); return s.tier === 3 }, 80)
  assert.deepEqual([...seen.keys()], [0, 1, 2, 3])
  b.tick(30)
  const widest = [0, 1, 2, 3].map(t => Math.max(...b.saw('ring').filter(e => e.tier === t && e.quality === 'perfect').map(e => e.radius)))
  assert(widest[0] < widest[1] && widest[1] < widest[2] && widest[2] < widest[3])
  const at = Math.ceil(b.beat) + .5
  assert.equal(b.game.hit(at).quality, 'good', 'the and counts once it swings')
  b.drum = 0
  b.wait(60)
  assert.equal(b.state.groove, 0)
  assert.equal(b.state.combo, 0)
})

test('the first half minute is worth it for anybody', () => {
  for (const [who, how] of Object.entries({still: {drum: 0}, walker: {drum: 0}, drummer: {drum: 1, care: .08}, clumsy: {drum: 1, care: .6}})) {
    const b = player({seed: 4, ...how})
    if (who === 'walker') b.to({x: 0, y: 1200})
    b.tick(60 * 25)
    assert(b.saw('say').length >= 1, who + ' heard nobody')
    assert(b.saw('wake').length >= 2, who + ' woke nobody')
    assert(b.saw('join', {kind: 'fan'}).length >= 1, who + ' walks alone')
    const first = b.saw('join', {kind: 'fan'})[0].at
    assert(first < (how.drum ? 6 : 20), who + ' waited ' + first)
  }
})

test('the introduction can be skipped and never comes back', () => {
  const b = player({drum: 0})
  assert(b.state.intro)
  assert(b.game.skipIntro())
  b.tick(5)
  assert.equal(b.state.intro, null)
  assert.equal(b.state.hint, null)
  assert.equal(player({save: b.game.save()}).state.intro, null)
  assert(b.state.objective.target, 'there is still somewhere to go')
})

test('an about-turn turns all the way round', () => {
  const b = player({drum: 0, save: done}), {lead} = b.state
  for (const [x, y] of [[0, -1], [0, 1], [0, -1], [1, 0], [-1, 0]]) {
    b.state.lead.x = 0
    for (let i = 0; i < 40; i++) b.game.step(1 / 60, {x, y, beat: b.beat += 1 / 32})
    assert(lead.dx * x + lead.dy * y > .99, x + ',' + y + ' faces ' + lead.dx.toFixed(2) + ',' + lead.dy.toFixed(2))
  }
})

test('a ring follows the street and stops at a corner', () => {
  const b = player({drum: 0, save: done})
  put(b, 0, 985)
  b.state.groove = 60
  b.game.hit(Math.ceil(b.beat) + 4)
  b.wait(3)
  const woken = b.saw('wake').map(e => houses[e.house])
  assert(woken.length > 0)
  for (const h of woken) assert(visible({x: 0, y: 985}, b.game.tools.doors[houses.indexOf(h)]))
})

test('top floors sleep through a tap and come down for a trumpet', () => {
  const quiet = h => Object.values(spots).every(s => dist(s, h) > 900)
  const tall = houses.findIndex(h => h.kind === 'tall' && quiet(h) && inside(h.x + Math.sin(h.side) * 70, h.y + Math.cos(h.side) * 70))
  const h = houses[tall], b = player({drum: 0, save: done})
  put(b, h.x + Math.sin(h.side) * 70, h.y + Math.cos(h.side) * 70)
  for (let i = 0; i < 8; i++) { b.game.hit(Math.ceil(b.beat)); b.wait(4) }
  assert(b.state.awake[tall] > .3 && b.state.awake[tall] < 1, 'a light goes on, nobody comes')
  assert(b.game.power('brass', b.beat).ok)
  b.wait(3)
  assert.equal(b.state.awake[tall], 1)
  assert.equal(b.game.power('brass', b.beat).ok, false, 'it needs its breath back')
})

test('the whole band can be won from the front door', () => {
  for (const seed of [1, 2, 3]) {
    const b = player({seed, care: .05})
    assert(formBand(b), 'seed ' + seed)
    assert(b.state.profile.achievements.includes('the-trio') || (b.tick(60), b.state.profile.achievements.includes('the-trio')))
  }
  // Without one drumbeat, too.
  const quiet = player({drum: 0})
  quiet.walk({x: 0, y: 1440})
  quiet.game.call()
  assert(quiet.pick('plain'))
  quiet.tick(2)
  assert(quiet.state.powers.bass.owned)
})

test('Copper Bridge carries a dozen, breaks under a crowd, and holds when Kai knocks', () => {
  const cross = (n, how) => {
    const b = player({seed: 6, drum: 0, save: done})
    put(b, -235, 1000)
    people(b, n)
    b.wait(4)
    b.to({x: -235, y: 440})
    for (let i = 0; i < 60 * 12 && b.state.lead.y > 450; i++) {
      if (how === 'march' && b.state.lead.y < 850) b.game.power('bass', b.beat)
      b.tick()
      for (const a of [b.state.lead, ...b.state.crowd]) assert(Number.isFinite(a.x + a.y + a.z))
    }
    b.wait(8)
    return b
  }
  assert.equal(cross(9).saw('bridge', {state: 'breaking'}).length, 0)
  const wet = cross(45)
  const states = wet.saw('bridge').map(e => e.state)
  assert.deepEqual(states.slice(0, 3), ['strain', 'breaking', 'down'])
  const [strain, breaking] = wet.saw('bridge')
  assert(breaking.at - strain.at > .8, 'the planks say so first')
  assert.equal(wet.state.following, 45, 'everybody climbs out')
  assert(inside(wet.state.lead.x, wet.state.lead.y))
  const start = wet.time
  wet.until(() => wet.saw('bridge', {state: 'safe'}).length, 80)
  assert(wet.time - start < 30, 'and it is back within half a minute')
  assert.equal(cross(45, 'march').saw('bridge', {state: 'breaking'}).length, 0)
})

test('nobody in the parade is ever lost or inside a wall', () => {
  const b = player({seed: 9, drum: 1, care: .06, hurry: true, save: {...done, xp: 99999}})
  put(b, 0, 985)
  people(b, 88)
  for (const p of [{x: 440, y: 1000}, {x: 440, y: 400}, {x: -455, y: 0}, {x: -455, y: -1790}, {x: 0, y: -2300}, {x: 0, y: -1790}, {x: -455, y: 200}]) {
    b.walk(p)
    for (const a of b.state.crowd) assert(inside(a.x, a.y), a.x + ',' + a.y)
  }
  b.wait(30)
  for (const a of b.state.crowd.filter(a => a.joined)) assert(dist(a, b.state.lead) < 900, 'left behind at ' + a.x + ',' + a.y)
  for (const m of b.state.band) assert(dist(m, b.state.lead) < 320)
})

test('chalk is public and a seal is not', () => {
  const b = player({drum: 0, save: {...done, seals: 2}})
  assert(b.game.book('glass', 'chalk'))
  assert.equal(b.state.board.venue, 'glass')
  assert.equal(b.state.board.guess, 'glass')
  assert(b.state.clerks.every(c => dist(c, districts.find(d => d.id === 'glass')) < 700))
  assert(b.game.book('rope', 'sealed'))
  assert.equal(b.state.board.venue, null)
  assert.notEqual(b.state.board.guess, 'rope')
  assert(!JSON.stringify(b.state.board).includes('rope') && !b.state.board.line.includes('Spindle'))
  assert.equal(b.state.profile.seals ?? 0, b.game.save().seals + 1, 'spent one')
  b.game.book('rope', 'sealed')
  assert.equal(b.game.book('rope', 'sealed'), false, 'and cannot spend what is not there')
  // Habit gives you away where the board does not.
  const regular = player({drum: 0, save: {...done, seals: 9, played: {glass: 6, moon: 1}}})
  regular.game.book('glass', 'sealed')
  assert.equal(regular.state.board.guess, 'glass')
})

test('the review says what the Registrar read, where he went and what the other way would have changed', async () => {
  const {createRegistry} = await import('../src/game/registry.mjs')
  const told = (id, how, {played = {}, amnesty = 0, here = false, walk = false} = {}) => {
    const data = {played, amnesty}, r = createRegistry({rnd: Object.assign(() => .5, {int: n => 0 * n}), emit() {}, profile: {data, rank: 1}})
    r.book(id, how, here)
    if (walk) r.summon(0, 1500, districts.find(d => d.id === id))
    return {...r.review(), sent: r.board.guess, clerks: r.clerks.length}
  }
  const chalk = told('glass', 'chalk')
  assert.match(chalk.learned, /“Skylight, tonight\. Paid: one drummer\.” So Ledger sent 2 clerks there/)
  assert.match(chalk.otherwise, /would have guessed another one/)
  const sealed = told('glass', 'sealed')
  assert.notEqual(sealed.sent, 'glass')
  assert.ok(sealed.learned.includes('Stage not stated') && sealed.learned.includes('guessed ' + districts.find(d => d.id === sealed.sent).venue) && !sealed.learned.includes('Skylight'))
  assert.match(sealed.otherwise, /Chalk would have named this stage/)
  // Habit: he is right without the board, and a seal would not have helped.
  const often = {played: {glass: 6, moon: 1}}
  assert.match(told('glass', 'sealed', often).learned, /most nights, so Ledger guessed right and sent 2 clerks/)
  assert.match(told('glass', 'chalk', often).otherwise, /but you play here most nights/)
  assert.match(told('rope', 'sealed', often).learned, /tried Skylight, where you play most, and 2 clerks waited there for nobody/)
  assert.match(told('rope', 'chalk', often).otherwise, /would have tried Skylight/)
  // Paid at the stage, and a quiet night.
  assert.match(told('glass', 'chalk', {here: true}).learned, /nobody was waiting\.$/)
  assert.match(told('glass', 'chalk', {here: true, walk: true}).learned, /two clerks read it and walked in/)
  const quiet = told('glass', 'chalk', {amnesty: 1})
  assert.deepEqual([quiet.clerks, /sent nobody/.test(quiet.learned)], [0, true])
})

test('a clerk needs two bars, costs a fifth, and a corner is enough to lose him', () => {
  const meet = () => {
    const b = player({drum: 0, save: done})
    put(b, 0, 985)
    people(b, 30)
    b.wait(4)
    const c = b.game.tools.registry.spawn({x: 0, y: 790 + 60}, [{x: 0, y: 850}])
    c.dx = 0; c.dy = 1
    return b
  }
  const held = meet()
  held.until(() => held.saw('caught').length, 12)
  assert.equal(held.saw('caught').length, 1)
  assert.equal(held.state.following, 24)
  assert(held.state.clerks[0]?.note >= 1, 'the form filled up first')
  held.wait(20)
  assert.equal(held.saw('caught').length, 1, 'one form each')
  const gone = meet()
  gone.wait(3)
  gone.hurry = true
  gone.walk({x: -435, y: 1300})
  gone.wait(12)
  assert.equal(gone.saw('caught').length, 0)
  const waltz = meet()
  waltz.wait(3)
  assert(waltz.game.power('keys', waltz.beat).ok)
  waltz.wait(4)
  assert.equal(waltz.state.clerks[0].mood, 'dance')
  assert.equal(waltz.state.clerks[0].note, 0)
})

function show({opener = 'drum', how = 'chalk', save = done, n = 20, ...hands} = {}) {
  const b = player({seed: 8, care: .04, drum: 0, ...hands, save})
  put(b, 0, 150)
  people(b, n)
  b.wait(2)
  assert.equal(b.game.openSet(opener), false, 'the crew wants paying')
  assert(b.game.book('moon', how))
  assert(b.game.openSet(opener))
  b.until(s => !s.set, 60)
  return b
}

test('a set has eight bars, pays for how it was played and cannot fail', () => {
  const played = show({opener: 'bass', drum: 1}), silent = show({opener: 'brass'}), own = show({drum: 1})
  const bow = b => b.saw('set', {phase: 'bow'})[0]
  assert.equal(bow(played).grade, 3)
  assert.equal(bow(silent).grade, 1)
  assert(bow(own).grade >= 2)
  assert(bow(played).xp > bow(silent).xp && bow(silent).xp > 0 && bow(silent).marks > 0)
  assert.equal(played.saw('set').filter(e => e.phase === 'call').length, 3)
  assert.equal(played.saw('set').filter(e => e.phase === 'answer').length, 3)
  assert(played.state.following >= 10, 'half stay for another street')
  assert.equal(played.game.openSet('drum'), false, 'one booking, one show')
})

test('chalk at the stage door brings clerks in off the street, after the first show', () => {
  const first = show({n: 30}), second = show({n: 30, save: {...done, counts: {sets: 3}}})
  assert.equal(first.saw('caught').length, 0)
  assert(second.saw('caught').length >= 1)
  assert(second.saw('caught')[0].at > 6)
  assert.equal(show({n: 30, how: 'sealed', save: {...done, seals: 1, counts: {sets: 3}}}).saw('caught').length, 0)
})

test('a promise is remembered either way', () => {
  const save = {...done, promise: true}
  const kept = show({opener: 'brass', save}), broken = show({opener: 'keys', save})
  assert(kept.saw('set', {phase: 'bow'})[0].kept)
  assert(broken.saw('set', {phase: 'bow'})[0].broken)
  assert.equal(kept.game.save().trust.brass, 1)
  assert.equal(broken.game.save().trust.brass, -1)
  assert(kept.game.save().bonds.brass > broken.game.save().bonds.brass)
})

test('three shows end a night, the city dozes with a lamp on, and the next night has a rule', () => {
  const b = player({seed: 2, drum: 0, save: {...done, setsTonight: 2}})
  put(b, -435, 1500)
  b.drum = 1
  b.wait(12)
  b.drum = 0
  put(b, 0, 150)
  const met = b.saw('wake').map(e => e.house)
  assert(met.length)
  b.game.book('moon'); b.game.openSet('drum')
  b.until(s => !s.set, 60)
  assert.equal(b.state.night, 2)
  assert.equal(b.saw('night')[0].tonight.id, b.state.tonight.id)
  b.hurry = true
  b.walk({x: 0, y: 1650}); b.walk({x: 0, y: 2300})
  b.wait(40)
  for (const i of met) if (dist(houses[i], b.state.lead) > 800) assert(b.state.awake[i] > .2 && b.state.awake[i] < .4)
  const xp = b.game.save().xp
  b.wait(60)
  assert.equal(b.game.save().xp, xp, 'standing still earns nothing')
  const six = Array.from({length: 6}, (_, i) => nightOf(i + 2).id)
  assert.deepEqual([...six].sort(), Object.keys(nights).sort())
  assert.deepEqual(Array.from({length: 6}, (_, i) => nightOf(i + 8).id).sort(), Object.keys(nights).sort())
})

test('nothing is paid twice, across reloads as well', () => {
  const storage = shelf()
  const a = player({seed: 3, storage, care: .03, save: null})
  a.drum = 1
  a.walk({x: 0, y: 1000})
  a.wait(40)
  assert(a.game.persist())
  const saved = JSON.parse(storage.getItem(KEY)), xp = saved.xp
  const b = player({seed: 3, storage, drum: 0})
  b.tick(20)
  assert.equal(b.game.save().xp, xp)
  assert.deepEqual(b.game.save().items, saved.items)
  assert.equal(b.saw('achievement').length + b.saw('rank').length + b.saw('star').length, 0)
  const ids = a.events.filter(e => ['achievement', 'rank', 'groove'].includes(e.type)).map(e => e.type + (e.id ?? e.rank ?? e.tier))
  assert.equal(new Set(ids).size, ids.length)
})

test('a damaged save loses the damage and nothing else', () => {
  const good = player({save: {...done, xp: 800, marks: 40}}).game.save()
  const broken = {...good, marks: 'lots', bonds: null, equipped: {mara: 'mara-tails', ring: '<b>'}, items: [...good.items, 'mara-tails', 'nonsense', 'mara-firebird'],
    stars: {moon: 99}, scenes: {baker: {outcomes: 'x'}, '../x': {}}, sheet: {date: 5}, night: -4, known: '9:zz', extra: {a: 1}}
  const p = restore(broken)
  assert.equal(p.xp, 800)
  assert.equal(p.marks, 0)
  assert.equal(p.night, 1)
  assert.equal(p.stars.moon, 3)
  assert.deepEqual(p.members, band)
  assert(!p.items.includes('mara-tails') && !p.items.includes('nonsense'), 'a rank outfit still needs the rank')
  assert(p.items.includes('mara-firebird'), 'a sealed edition is the server’s word, kept')
  assert.equal(p.equipped.mara, 'mara-ferry')
  assert(!('extra' in p))
  for (const junk of [null, 7, 'x', [], {xp: NaN}, {v: 2}, {flags: {a: {}}}]) player({save: junk}).tick(10)
  const storage = shelf({[KEY]: '{oops'})
  player({storage}).tick(10)
  const full = {getItem: () => null, setItem() { throw new Error('full') }}
  player({storage: full}).wait(16)
})

test('the first game’s purse and friendships come along', () => {
  const storage = shelf({
    'parade.v1.tour.1': JSON.stringify({marks: 22, stamps: ['moon', 'rail', 'moon', 'mars'], skin: 'stage'}),
    'parade.company.v1.tour': JSON.stringify({trust: {bass: 2, brass: -1, keys: 3}})
  })
  const p = migrate(storage)
  assert.equal(p.marks, 22)
  assert.equal(p.played.rail, 1)
  assert(p.bonds.keys > p.bonds.bass && p.bonds.brass === 0)
  const b = player({storage})
  assert.equal(b.state.profile.marks, 22)
  assert.equal(b.state.intro, null, 'they know where the sticks are')
  assert.equal(migrate(shelf()), null)
})

test('clothes are earned or bought, and only worn once owned', () => {
  const b = player({drum: 0, save: done})
  assert.equal(b.game.equip('mara', 'mara-tails'), false)
  assert.equal(b.game.grant('mara-tails'), false, 'a rank cannot be granted')
  assert(b.game.grant('mara-firebird'))
  b.game.drain()
  assert(b.game.grant('mara-firebird'))
  assert.equal(b.game.drain().filter(e => e.type === 'reward').length, 0)
  assert(b.game.equip('mara', 'mara-firebird'))
  assert.equal(b.game.equip('drum', 'mara-firebird'), false)
  assert.equal(b.state.profile.equipped.mara, 'mara-firebird')
  for (const i of items.filter(i => i.how === 'free')) assert(b.game.equip(i.slot, i.id), i.id)
})

test('every item can be reached by playing', () => {
  const metrics = new Set(achievements.map(a => a.metric))
  for (const i of items.filter(i => i.how === 'achievement')) assert(metrics.has(achievements.find(a => a.id === i.need).metric))
  // Ranks and bonds hand theirs over on the way up.
  const top = player({drum: 0, save: {...done, xp: ranks.at(-1).xp - 1, bonds: {bass: 279, brass: 279, keys: 279}}})
  top.game.tools.profile.reward({xp: 1})
  for (const k of band) top.game.tools.profile.befriend(k, 1)
  for (const i of items.filter(i => ['rank', 'bond', 'free'].includes(i.how))) assert(top.game.save().items.includes(i.id), i.id)
  assert.equal(top.game.tools.profile.limit, 90)
  // Every counter an achievement waits for can move.
  for (const a of achievements) {
    const full = player({drum: 0, save: done})
    const now = full.game.tools.profile.metric(a.metric)
    assert(Number.isFinite(now), a.id)
  }
})

test('marks always buy something', () => {
  const b = player({drum: 0, save: {...done, marks: 200, stars: {moon: 1}}})
  assert(b.game.buy('seal'))
  assert(b.game.buy('dressing'))
  assert.equal(b.game.buy('dressing'), false)
  assert(b.game.buy('lamps', 'moon'))
  assert.equal(b.game.buy('lamps', 'moon'), false)
  assert.equal(b.game.buy('lamps', 'glass'), false, 'a district has to know you first')
  assert.equal(b.game.buy('a bridge'), false)
  assert.equal(b.game.save().marks, 200 - prices.seal - prices.dressing - prices.lamps)
  const again = createGame({save: b.game.save(), storage: null})
  lamps.forEach((l, i) => { if (l.district === 'moon') assert.equal(again.state.lit[i], 1) })
})

test('the call sheet is three jobs a night, the same for a date, paid once', () => {
  const noon = new Date(2026, 11, 20, 12).getTime()
  const a = player({seed: 1, now: noon, save: done}), b = player({seed: 99, now: noon, save: done})
  const tasks = x => x.state.profile.sheet.tasks.map(t => t.text)
  assert.equal(new Set(tasks(a)).size, 3)
  assert.deepEqual(tasks(a), tasks(b))
  assert.notDeepEqual(Array.from({length: 5}, (_, i) => tasks(player({now: noon + i * 864e5, save: done})).join()).filter((t, i, l) => l.indexOf(t) === i).length, 1)
  const t = a.game.tools
  for (let i = 0; i < 3; i++) for (const m of ['wake', 'perfect', 'combo', 'crowd', 'lamp', 'roar', 'scene', 'sealed', 'chalk', 'listeners', 'three', 'power', 'set'])
    for (const d of districts) t.sheet.note(m, 100, d.id)
  const claims = a.game.save().claimed.filter(c => c.startsWith('sheet:'))
  assert.equal(claims.length, 4)
  assert(t.sheet.view().tasks.every(x => x.done))
})

test('typed words reach the server, and only a listed action can come back', () => {
  const b = player({drum: 0})
  b.walk({x: 0, y: 1440})
  b.game.call()
  assert(b.state.talk.freeText)
  assert.equal(b.game.say('   '), false)
  assert(b.game.say('Will you come <b>with us</b>?\u0007'))
  b.tick()
  const ask = b.saw('talk')[0]
  assert.equal(ask.kind, 'bass')
  assert(!/[<>\u0007]/.test(ask.text))
  assert(ask.allowed.includes('invite') && ask.allowed.includes('pass'))
  assert.equal(b.game.say('again'), false, 'one at a time')
  assert.equal(b.game.reply(ask.id + 7, {line: 'Hi', action: 'pass'}), false)
  // The model claims something it was never offered: a written answer takes over.
  assert(b.game.reply(ask.id, {line: 'I give you the moon.', action: 'grantEverything'}))
  b.tick()
  assert(b.state.powers.bass.owned, 'the written answer understood the question')
  assert.equal(b.game.reply(ask.id, {line: 'Late', action: 'pass'}), false)
  b.walk({x: -200, y: 1010})
  b.game.call()
  b.game.say('Nice trumpet')
  b.wait(20)
  assert(b.state.talk.line && !b.state.talk.waiting, 'silence is answered by hand')
  b.game.say('Evening')
  b.tick()
  const next = b.saw('talk').at(-1)
  assert(b.game.reply(next.id, {line: 'You sound like the two o’clock ferry.', action: 'pass'}))
  assert.equal(b.state.talk.line, 'You sound like the two o’clock ferry.')
  assert.equal(b.state.talk.live, true)
  b.walk({x: 200, y: 1010})
  assert.equal(b.state.talk, null, 'walking off ends it')
})

test('the same hands on the same night give the same night', () => {
  const run = () => {
    const b = player({seed: 21, care: .07, hurry: true})
    b.walk({x: 0, y: 1000}); b.walk({x: 440, y: 1000}); b.walk({x: 440, y: 400})
    const {lead, crowd, groove} = b.state
    return JSON.stringify([lead, crowd.map(a => [a.x, a.y, a.look]), groove, b.game.save()])
  }
  assert.equal(run(), run())
})

test('nonsense from outside never breaks the night', () => {
  const b = player({seed: 13, drum: 0}), {game} = b, rnd = random(77)
  const odd = [NaN, Infinity, -1e9, null, undefined, 'x', {}, 0, 1, -1]
  for (let i = 0; i < 4000; i++) {
    const pick = () => odd[rnd.int(odd.length)]
    if (i % 3 === 0) game.step(rnd() < .9 ? .016 : pick(), {x: pick(), y: pick(), hurry: pick(), beat: rnd() < .8 ? i * .03 : pick()})
    else if (i % 7 === 0) game.hit(pick())
    else if (i % 11 === 0) game.power(rnd.pick(['bass', 'brass', 'keys', 'kazoo']), pick())
    else if (i % 13 === 0) { game.call(); game.choose(pick()); game.say(pick()); game.reply(pick(), pick()) }
    else if (i % 17 === 0) { game.book(pick(), pick()); game.openSet(pick()); game.buy(pick(), pick()); game.equip(pick(), pick()); game.grant(pick()); game.track(pick()) }
    const {x, y} = game.state.lead
    assert(inside(x, y), i + ': ' + x + ',' + y)
  }
})

test('wandering and pressing everything never gets stuck', () => {
  for (const seed of [1, 2]) {
    const b = player({seed, frame: 1 / 30, hurry: true, drum: .8, care: .12, save: {...done, seals: 5, marks: 60, flags: {tram: true}}}), {game, state} = b
    const rnd = random(seed * 31), stops = [...districts, ...Object.values(spots)]
    const night = state.night
    for (let i = 0; i < 24; i++) {
      const to = rnd.pick(stops)
      const there = b.walk(to, {within: 40, limit: 130})
      assert(there || state.set, 'could not walk to ' + Math.round(to.x) + ',' + Math.round(to.y) + ' from ' + Math.round(state.lead.x) + ',' + Math.round(state.lead.y))
      for (let k = 0; k < 5; k++) {
        game.call()
        if (state.talk) game.choose(rnd.pick(state.talk.options).id)
        game.power(rnd.pick(band), b.beat)
        b.wait(2)
      }
      if (state.set) assert(b.until(s => !s.set, 60), 'a set that never ends')
      game.close()
      for (const a of state.crowd) assert(inside(a.x, a.y) && Number.isFinite(a.z))
      const p = game.save()
      assert(p.marks >= 0 && p.seals >= 0)
      assert(state.objective.target === null || state.objective.path.length, state.objective.title)
    }
    assert(state.night > night)
  }
})

test('ninety people cost well under two milliseconds a step', () => {
  const b = player({seed: 5, care: .05, hurry: true, save: {...done, xp: 99999}})
  put(b, 0, 985)
  people(b, 90)
  b.to({x: 440, y: 400})
  b.tick(300)
  const start = performance.now()
  b.to({x: 0, y: 1600})
  b.tick(900)
  const each = (performance.now() - start) / 900
  assert(each < 2, each.toFixed(3) + ' ms')
  console.log('step with ninety followers: ' + each.toFixed(3) + ' ms')
})

test('a show booked on a paused page still begins on a bar line', async () => {
  const {createSet} = await import('../src/game/stage.mjs')
  const set = createSet({venue: {id: 'moon', venue: 'Moon Shell'}, opener: 'bass', band: ['bass'], beat: 3, listeners: 5})
  set.start += 8
  assert.equal(set.step(set.start - 1), null)
  assert.equal(set.step(set.start), 'call')
  assert.equal(set.step(set.start + 4), 'answer')
  assert.equal(set.hit(set.start + 4), 'perfect')
})
