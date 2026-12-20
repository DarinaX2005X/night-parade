import assert from 'node:assert/strict'
import test from 'node:test'
import {items, itemById, defaults, ranks, achievements, placeOf, slots} from '../src/game/catalog.mjs'

test('every item has a way in, and that way hands it over', () => {
  assert.equal(itemById.size, items.length)
  for (const i of items) {
    assert(slots.includes(i.slot), i.id)
    assert(i.name && i.blurb)
    if (i.how === 'free' || i.how === 'sealed') assert.equal(i.need, null, i.id)
    else if (i.how === 'rank') assert.equal(ranks[i.need - 1]?.reward.item, i.id)
    else if (i.how === 'achievement') assert.equal(achievements.find(a => a.id === i.need)?.item, i.id, i.id)
    else assert(/^(bass|brass|keys):[2-5]$/.test(i.need), i.id)
  }
  for (const [place, id] of Object.entries(defaults)) {
    assert.equal(placeOf(itemById.get(id)), place)
    assert.equal(itemById.get(id).how, 'free')
  }
})

test('ranks climb, and each one gives something by name', () => {
  assert.equal(ranks.length, 20)
  ranks.forEach((r, i) => {
    assert.equal(r.rank, i + 1)
    assert(r.name && r.gives)
    if (i) assert(r.xp > ranks[i - 1].xp && Object.keys(r.reward).length)
  })
  for (const a of achievements) if (a.item) assert(itemById.has(a.item), a.id)
})
