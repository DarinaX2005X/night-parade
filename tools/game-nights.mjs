// Plays whole nights with four kinds of player and prints what each would have
// seen by 30 seconds, 2 minutes, 10 minutes, 30 minutes and an hour.
//   node tools/game-nights.mjs [minutes] [newcomer|sloppy|good|explorer]
import {player} from '../tests/game-player.mjs'
import {districts} from '../src/districts.mjs'
import {dist} from '../src/game/geo.mjs'
import {sceneList} from '../src/game/scenes/index.mjs'

const minutes = Number(process.argv[2]) || 12, only = process.argv[3]
const kinds = {
  newcomer: {drum: 0, care: .1, hurry: false},
  sloppy: {drum: .8, care: .17, hurry: false},
  good: {drum: 1, care: .045, hurry: true},
  explorer: {drum: .7, care: .08, hurry: true, roam: true}
}
const marks = [30, 120, 600, 1800, 3600]
const fresh = new Set(['rank', 'achievement', 'star', 'scene', 'district', 'groove', 'bond', 'quest', 'story', 'night', 'sheet', 'tram'])
const isNew = e => fresh.has(e.type) && (e.type !== 'scene' || e.phase === 'end' && e.first) && (e.type !== 'district' || e.first) ||
  e.type === 'join' && e.kind !== 'fan' || e.type === 'set' && e.phase === 'bow' || e.type === 'reward' && e.item
const name = e => e.type + ':' + (e.id ?? e.kind ?? e.name ?? e.venue ?? e.item ?? e.rank ?? '') + (e.outcome ? '/' + e.outcome : '') + (e.rank ? e.rank : '') + (e.n ? '*' + e.n : '')

function play(id, how) {
  const b = player({seed: 11, frame: 1 / 30, ...how}), {game, state} = b
  let news = [], gap = 0, longest = [0, 0], lastNew = 0, next = 0, visits = {}
  const report = []
  const sceneAt = Object.fromEntries(sceneList.map(s => [s.id, s]))
  b.onEvent = e => {
    if (!isNew(e)) return
    if (b.time - lastNew > longest[0] && b.time < 1800) longest = [b.time - lastNew, lastNew]
    lastNew = b.time
    news.push(Math.round(b.time) + 's ' + name(e))
  }
  const alive = () => {
    if (next < marks.length && b.time >= marks[next]) {
      const p = state.profile
      report.push([marks[next++] + 's', 'woken ' + p.woken, 'crowd ' + state.following, 'rank ' + p.rank, 'xp ' + p.xp, 'marks ' + p.marks,
        'seals ' + p.seals, 'items ' + p.items.length, 'ach ' + p.achievements.length, 'scenes ' + Object.keys(p.scenes).length,
        'sets ' + Object.values(p.played).reduce((a, c) => a + c), 'stars ' + Object.values(p.stars).reduce((a, c) => a + c)].join(' · '))
    }
    return b.time < minutes * 60
  }
  const answer = () => {
    const t = state.talk
    if (!t) return
    b.wait(3)
    if (!state.talk) return
    const ids = state.talk.options.map(o => o.id)
    const want = ['button', 'promise', 'story', 'next', 'rolls', 'swap', 'all', 'kind', 'sealed', 'chalk', state.profile.promise ? 'brass' : 'keys', 'bass', 'dressing', 'drum', 'cat', 'ask', 'gift', 'bye', 'later', 'listen', 'plain']
    const pick = id === 'newcomer' && ids.includes('plain') ? 'plain' : want.find(w => ids.includes(w)) ?? ids[0]
    game.choose(pick)
    if (pick === 'cat' || pick === 'listen') b.wait(2)
  }
  const explore = [...districts].sort((a, c) => dist(a, state.lead) - dist(c, state.lead)).map(d => d)
  let turn = 0
  while (alive()) {
    if (state.set) { b.until(s => !s.set || b.time > minutes * 60, 60); continue }
    if (state.talk) { answer(); continue }
    if (state.prompt && !(visits[state.prompt.id + state.prompt.label] > b.time - 60)) {
      visits[state.prompt.id + state.prompt.label] = b.time
      game.call()
      continue
    }
    const o = state.objective
    let goal = o.target
    // Scenes nearby pull anybody over.
    const s = state.scenes.find(x => x.phase !== 'after' && dist(x, state.lead) < 420)
    if (s && !(visits[s.id] > b.time - 90)) {
      visits[s.id] = b.time
      b.walk({x: s.x, y: s.y}, {within: 90, limit: 20})
      const quiet = ['cat', 'fisher', 'lamplighter'].includes(s.id), keep = b.drum
      if (quiet) b.drum = 0
      if (s.id === 'lamplighter') { b.hurry = false; b.walk({x: 0, y: state.lead.y > s.y ? -3000 : -2200}, {limit: 30}); b.hurry = how.hurry }
      for (let i = 0; i < 70 && s.phase !== 'after' && (i < 14 || s.cue || quiet || s.phase === 'walk' || s.phase === 'run'); i++) {
        if (state.talk) answer()
        else if (state.prompt?.id === s.id) game.call()
        b.wait(1)
        if (!quiet && i % 6 === 2) for (const k of ['bass', 'keys', 'brass']) game.power(k, b.beat)
        if (s.id === 'mayor' && s.phase === 'walk') { b.walk({x: -2700, y: -650}, {limit: 20}) }
      }
      b.drum = keep
      continue
    }
    if (how.roam && !o.scene) { const d = explore[turn % 7]; if (dist(d, state.lead) < 260) turn++; goal = explore[turn % 7] }
    if (!goal) { b.wait(4); continue }
    b.to(goal)
    for (let i = 0; i < 30 && alive() && !state.talk && dist(state.lead, goal) > 60; i++) {
      b.tick()
      if (state.prompt && !(visits[state.prompt.id + state.prompt.label] > b.time - 60)) break
    }
    if (b.drum && b.time % 12 < .6) for (const k of ['bass', 'brass', 'keys']) game.power(k, b.beat)
    if (dist(state.lead, goal) <= 60) { b.to(null); b.wait(2) }
  }
  console.log('\n== ' + id)
  console.log(report.join('\n'))
  console.log('longest wait for something new in the first half hour: ' + longest[0].toFixed(0) + 's, from ' + longest[1].toFixed(0) + 's')
  console.log(news.slice(0, minutes > 15 ? 400 : 120).join(' | '))
  console.log('last: ' + JSON.stringify(state.objective).slice(0, 220), Math.round(state.lead.x), Math.round(state.lead.y), JSON.stringify(state.prompt), state.scenes.map(s => s.id + ':' + s.phase).join(), JSON.stringify(game.tools.p.flags), JSON.stringify(state.talk))
}
for (const [id, how] of Object.entries(kinds)) if (!only || only === id) play(id, how)
