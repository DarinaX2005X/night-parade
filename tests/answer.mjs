// The answer bar: every song a server could return must give a rhythm a person
// can play, and the performance must always come to its end.
import test from 'node:test'
import assert from 'node:assert/strict'
import {songs} from './sound-songs.mjs'
import {sketchSong,readRequest} from '../server/song.mjs'
import {tidy} from '../src/sound/tune.mjs'
import {createTurn,GATE,kindness,phraseOf} from '../src/sound/answer.mjs'

const run = (song,{bpm = 112,hand = () => [],until = 400,listen = null} = {}) => {
  const turn = createTurn(song,{bpm}), acts = [], done = new Set()
  let asked = 0
  for (let t = 0; t < until && turn.phase !== 'on'; t += .02) {
    if (listen !== null && t >= listen) turn.listen()
    for (const a of turn.step(t)) { acts.push({...a,t}); if (a.type === 'round') asked++ }
    for (const at of hand(turn,asked)) {
      const key = asked+':'+at
      if (!done.has(key) && t >= at) { done.add(key); turn.tap(at) }
    }
  }
  return {turn,acts}
}
const exact = turn => turn.phrase.notes.map(n => turn.turn+n.at)

test('every song gives four to six strokes that fit one bar and two hands',() => {
  const hand = ['tender','bright','wild'].map(mood => sketchSong(readRequest({for:'Ana',line:'The kettle sings',mood,lead:'brass'}).request))
  for (const song of [...songs,...hand]) {
    const {notes,lead} = phraseOf(song), at = notes.map(n => n.at)
    assert(notes.length >= 4 && notes.length <= 6,song.title)
    assert.equal(at[0],0,song.title+' starts on the bar')
    assert(at.at(-1) <= 3,song.title+' leaves a breath')
    assert(at.every((a,i) => a*2 === Math.round(a*2) && (!i || a-at[i-1] >= .5)),song.title)
    assert(notes.every((n,i) => n.len > 0 && n.at+n.len <= (at[i+1] ?? 4) && n.degree >= 0 && n.degree <= 9),song.title)
    assert(['brass','keys','bass'].includes(lead))
    // Only pitches that are in the song.
    const own = new Set(tidy(song).notes.map(n => n.degree))
    assert(notes.every(n => own.has(n.degree)),song.title)
    assert.deepEqual(phraseOf(song),phraseOf(song))
  }
})
test('a well shaped opening bar is asked for as it was written',() => {
  const song = {mood:'tender',lead:'keys',notes:[[0,3],[1,5],[1.5,6],[2,5],[4,6],[5.5,5],[6,3],[8,3],[12,5]].map(([at,degree]) => ({at,degree,len:.5}))}
  assert.deepEqual(phraseOf(song).notes.map(n => [n.at,n.degree]),[[0,3],[1,5],[1.5,6],[2,5]])
})
test('playing it back once is enough, at any speed and a little late',() => {
  for (const bpm of [84,112,132]) for (const late of [0,.12,-.12]) for (const song of songs) {
    const {turn,acts} = run(song,{bpm,hand:t => exact(t).map(x => x+late)})
    assert(turn.good,song.title)
    assert.equal(turn.round,1)
    assert.equal(acts.at(-1).at,GATE+8)
    assert.deepEqual(turn.rhythm,turn.phrase.notes.map(n => n.at))
  }
})
test('a miss brings the phrase round again on a bar line with longer to read it',() => {
  const {turn,acts} = run(songs[0],{hand:(t,round) => round === 1 ? [t.turn+3.4] : exact(t)})
  assert.deepEqual(acts.map(a => [a.type,a.at,!!a.twice]),[['round',20,false],['round',28,true],['go',40,false]])
  assert(turn.good)
})
test('the song goes on for someone who never touches anything',() => {
  for (const song of songs) {
    const {turn,acts} = run(song)
    assert.equal(turn.phase,'on')
    assert.equal(turn.played,false)
    assert.deepEqual(turn.rhythm,[])
    assert(acts.at(-1).at <= GATE+20)
  }
})
test('asking only to listen moves on at the next bar, whenever it is asked',() => {
  assert.deepEqual(run(songs[1],{listen:3}).acts.map(a => [a.type,a.at]),[['go',GATE]])
  for (const at of [20.5,23.9,25,27.2]) {
    const last = run(songs[1],{listen:at}).acts.at(-1)
    assert.equal(last.type,'go')
    assert(last.at%4 === 0 && last.at > last.t+.5 && last.at-last.t <= 4.7)
  }
})
test('someone who keeps missing is not kept, and what did land is used',() => {
  const {turn} = run(songs[1],{hand:t => [t.turn]})
  assert.equal(turn.round,4)
  assert.equal(turn.good,false)
  assert.deepEqual(turn.rhythm,[0])
})
test('every next step is known before it has to sound',() => {
  for (const bpm of [84,112,132]) for (const a of run(songs[2],{bpm,hand:t => [t.turn+1]}).acts) assert((a.at-a.t)*60/bpm > .2,`${bpm} ${a.type}`)
  assert(kindness(84) >= .238 && kindness(132) <= .42)
})

// The whole performance as the gift window runs it, on a page without sound.
test('a gift always reaches its end, whoever is listening', async () => {
  let clock = 1000, frames = []
  globalThis.window = {performance: {now: () => clock}}
  globalThis.document ??= {hidden: false}
  globalThis.requestAnimationFrame = f => frames.push(f)
  globalThis.cancelAnimationFrame = () => {}
  const {performance: perform} = await import('../src/ui/notation.mjs')
  const song = {title: 'A', for: 'B', lines: ['a', 'b', 'c', 'd'], mood: 'tender', lead: 'keys', gift: 'boats', window: 'mint',
    notes: [[0, 5, 1], [1, 6, .5], [1.5, 5, .5], [2, 3, 1], [4, 4, 1], [5, 5, 1], [8, 5, 1], [9, 8, 1.5], [12, 6, 1], [14, 3, 2]].map(([at, degree, len]) => ({at, degree, len}))}
  const run = act => {
    let ended = false, at = 0, passes = new Set()
    const show = perform({sound: null}, song, {turn: true, beat: (_, {t, pass, line}) => { at = t; if (line >= 0) passes.add(pass + ':' + line) }, end: () => { ended = true }})
    for (let i = 0; i < 60 * 150 && !ended; i++) { clock += 1000 / 60; const now = frames; frames = []; for (const f of now) f(clock); act(show, at) }
    show.stop()
    return {ended, at, turn: show.turn, lines: passes.size}
  }
  const given = new Set()
  const player = run((show, t) => show.turn.phase === 'turn' && show.turn.phrase.notes.forEach((n, i) => {
    if (!given.has(i) && t >= show.turn.turn + n.at) { given.add(i); show.tap(clock) }
  }))
  assert.deepEqual([player.ended, player.turn.good, player.turn.hits.every(Boolean), player.lines], [true, true, true, 8])
  const quiet = run(() => {}), hurried = run(show => show.listen())
  assert.deepEqual([quiet.ended, quiet.turn.good, quiet.lines], [true, false, 8])
  assert.deepEqual([hurried.ended, hurried.turn.round, hurried.lines], [true, 0, 8])
  assert.ok(hurried.at < player.at && player.at < quiet.at)
})
