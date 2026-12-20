// Voices from the windows. Somebody leans out and wants one small thing from the
// band. It takes a few bars, it pays at once, and ignoring it costs nothing.
import {dist} from './geo.mjs'

// beat: land that many hits in a row · hush: no drumming for that many beats ·
// power: use that musician · groove: reach that tier · come: walk under the window.
export const asks = [
  {id: 'proposal', does: 'beat', need: 8, ask: 'Keep that steady! I’m asking him to marry me!', yes: 'He said yes! He said it in time!', people: 2},
  {id: 'stairs', does: 'beat', need: 6, ask: 'Don’t stop, I’m getting a piano down these stairs!', yes: 'It’s down! Most of it’s down!', marks: 4},
  {id: 'hiccups', does: 'beat', need: 8, ask: 'Eight good loud ones, please. He’s got the hiccups.', yes: 'That did it. He says hello. He says it normally.', people: 1, marks: 2},
  {id: 'carpet', does: 'beat', need: 6, ask: 'Ooh, I can beat the carpet to that! Go on!', yes: 'Cleanest it’s been since the wedding.', marks: 3},
  {id: 'souffle', does: 'hush', need: 6, ask: 'Stop! One minute! There’s a soufflé in!', yes: 'It’s up. It’s UP. Carry on, you beauties.', marks: 4},
  {id: 'cards', does: 'hush', need: 6, ask: 'Shh! I’ve nearly finished this house of cards!', yes: 'Nine floors! Now knock it down, go on!', people: 1},
  {id: 'trombone', does: 'power', kind: 'brass', ask: 'Is that a trumpet? Give us the trumpet! My wife says it isn’t!', yes: 'It IS a trumpet! I’m coming down! She can’t stop me!', people: 2},
  {id: 'gran', does: 'power', kind: 'brass', ask: 'Can she aim that horn at the attic? Gran’s missing it all!', yes: 'She’s up! She’s got her coat on! She’s ninety!', people: 1, marks: 3},
  {id: 'jam', does: 'power', kind: 'bass', ask: 'Big fella! Do the low one! This jar won’t open!', yes: 'Pop! Straight off! Have some, it’s plum.', marks: 4},
  {id: 'picture', does: 'power', kind: 'bass', ask: 'Can he make it rumble? My picture’s been crooked for years!', yes: 'Straight! Nobody move! Nobody ever move!', marks: 4},
  {id: 'feet', does: 'power', kind: 'keys', ask: 'A waltz! We had a waltz, and then we had the twins!', yes: 'He’s still got it! Mind my toes, Gerald!', people: 2},
  {id: 'knit', does: 'power', kind: 'keys', ask: 'Anything in three? I’ve dropped a stitch, I need to count!', yes: 'One two three, there she is. You’ve saved a sleeve.', marks: 4},
  {id: 'attic', does: 'groove', need: 2, ask: 'Can you get any louder? My brother sleeps like a boot!', yes: 'He fell out of bed! Thank you! He’s delighted!', people: 2},
  {id: 'bet', does: 'groove', need: 2, ask: 'I’ve a bet on that you can’t make my plates dance!', yes: 'There go the plates! Half of this is yours!', marks: 6},
  {id: 'roof', does: 'groove', need: 3, ask: 'Take the roof off! It leaks anyway!', yes: 'I felt that in my teeth! Wait for me!', people: 2, marks: 3},
  {id: 'basket', does: 'come', ask: 'Here! Under the window! I’m letting a basket down!', yes: 'Cheese and a seal, dear. The seal was my husband’s.', seal: 1},
  {id: 'boots', does: 'come', ask: 'You, with the drum! Come and stand here, I’ll drop it!', yes: 'Two marks and a sock. Keep the sock.', marks: 3},
  {id: 'twins', does: 'come', ask: 'Come closer! They want to see the hat!', yes: 'They’ve touched the feather. They’ll never wash now.', people: 2}
]

export function createAsks(game) {
  const {state, p, profile, lead, houses, doors} = game
  let wait = 46, recent = []

  function choose() {
    // A window that is already open, close enough to be shouting at you.
    const near = []
    for (let i = 0; i < houses.length; i++) {
      const d = dist(doors[i], lead)
      if (game.awake[i] >= 1 && d > 70 && d < 330) near.push([i, d])
    }
    if (!near.length) return null
    const able = asks.filter(a => !recent.includes(a.id) && (a.does !== 'power' || p.members.includes(a.kind) && state.powers[a.kind].left < 6) &&
      (a.does !== 'groove' || state.tier < a.need && state.tier > 0) && (a.does !== 'hush' || state.combo > 4) &&
      (a.seal ? game.rnd() < .5 : true))
    if (!able.length) return null
    // The one you are walking towards, so the answer is ahead of you.
    const ahead = ([i, d]) => ((doors[i].x - lead.x) * lead.dx + (doors[i].y - lead.y) * lead.dy) / d
    const [i] = near.reduce((a, b) => ahead(b) > ahead(a) ? b : a)
    return {...game.rnd.pick(able), house: i}
  }
  function end(good) {
    const a = state.ask, h = houses[a.house]
    state.ask = null
    game.emit('ask', {id: a.id, house: a.house, done: good})
    if (!good) return
    game.say('window', a.yes, {name: 'From the window', x: h.x, y: h.y, now: true})
    profile.reward({xp: 15, marks: a.marks ?? 0, seal: a.seal ?? 0}, 'window')
    profile.bump('favours')
    for (let n = 0; n < (a.people ?? 0); n++) game.come(a.house)
  }

  return {
    hit(quality) {
      const a = state.ask
      if (!a) return
      if (a.does === 'beat') a.got = quality === 'off' ? Math.max(0, a.got - 2) : a.got + 1
      if (a.does === 'hush') a.got = 0
      if (a.does === 'beat' && a.got >= a.need) end(true)
    },
    power(kind) { if (state.ask?.does === 'power' && state.ask.kind === kind) end(true) },
    step(beats) {
      const a = state.ask
      if (a) {
        a.left -= beats
        if (a.does === 'hush' && (a.got += beats) >= a.need) return end(true)
        if (a.does === 'groove' && state.tier >= a.need) return end(true)
        if (a.does === 'come' && dist(doors[a.house], lead) < 60) return end(true)
        if (a.left <= 0 || dist(doors[a.house], lead) > 620 || state.set) end(false)
        return
      }
      wait -= beats
      if (wait > 0 || state.set || state.talk || game.busy || game.falling || state.intro ||
        state.scenes.some(s => s.phase !== 'after' && dist(s, lead) < 480)) return
      wait = 10
      const next = choose()
      if (!next) return
      const h = houses[next.house]
      wait = 70 + game.rnd.int(50)
      recent = [...recent.slice(-9), next.id]
      state.ask = {
        id: next.id, does: next.does, kind: next.kind ?? null, house: next.house, x: h.x, y: h.y, door: {x: doors[next.house].x, y: doors[next.house].y},
        got: 0, need: next.need ?? 1, left: 34, marks: next.marks, seal: next.seal, people: next.people, yes: next.yes
      }
      game.emit('ask', {id: next.id, house: next.house, does: next.does})
      game.say('window', next.ask, {name: 'From the window', x: h.x, y: h.y})
    }
  }
}
