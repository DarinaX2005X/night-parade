// Standalone paper model for SYSTEMS.md. No persistence or runtime dependencies.
import assert from 'node:assert/strict'

const net = { room: 4, street: 5, headline: 7 }
const fees = { house: 0, chart: 2, cart: 3, both: 5 }
const venues = ['Shell', 'Skylight', 'Nine', 'Pier', 'Organ', 'Hall', 'Spindle']
const fresh = () => ({ marks: 0, slot: 0, played: [], costume: false })
const buy = s => s.costume || s.marks < 10 ? s : { ...s, marks: s.marks - 10, costume: true }

// Reserve against the opening balance. A miss releases the reservation.
// Close a successful slot atomically, including the optional service fee.
function close(s, { mode, slot, venue, bill, setup, win }) {
  if (mode !== 'tour' || !win || slot !== s.slot || !venues.includes(venue) ||
      s.played.includes(venue) || !Object.hasOwn(net, bill) || !Object.hasOwn(fees, setup) ||
      s.marks < fees[setup]) return s
  const played = [...s.played, venue]
  return { ...s, slot: slot + 1, marks: s.marks + net[bill] - fees[setup],
    played: played.length === 3 ? [] : played }
}

const gig = (s, venue, bill, setup = 'house') =>
  ({ mode: 'tour', slot: s.slot, venue, bill, setup, win: true })

// Worked examples. Both start penniless and take the same first two calls.
const initial = fresh()
const room = gig(initial, 'Hall', 'room')
const four = close(initial, room)
const street = close(four, gig(four, 'Shell', 'street', 'chart'))
const last = close(street, gig(street, 'Nine', 'headline', 'cart'))
assert.deepEqual([four.marks, street.marks, last.marks, buy(last).marks], [4, 7, 11, 1])
assert.deepEqual(last.played, [])
assert.equal(close(last, room), last) // stale even after a new night opens
assert.equal(close(last, gig(last, 'Hall', 'room')).marks, 15)
const quiet = close(street, gig(street, 'Nine', 'room', 'cart'))
assert.equal(quiet.marks, 8)
assert.equal(buy(quiet), quiet)
assert.equal(close(quiet, gig(quiet, 'Hall', 'room')).marks, 12)

// An idealized queue at the venue door. Each seat costs a full service interval.
function seats(approach, rate, extra = 0) {
  return Math.min(36, Math.floor(Math.max(0, 20 - approach - extra) * rate))
}
assert.deepEqual([seats(12, 3), seats(15, 8), seats(15, 8, 3)], [24, 36, 16])
assert.equal(seats(15, 8, 6), 0)

// Explore two nights from zero. Pay depends on membership, not the order of
// previous stops. Merge only those states with the same options and balance.
const key = s => JSON.stringify([s.marks, s.slot, [...s.played].sort(), s.costume])
let frontier = [fresh()]
for (let slot = 0; slot < 6; slot++) {
  const next = new Map()
  for (const prev of frontier) {
    assert.equal(prev.slot, slot)
    assert.equal(prev.played.length, slot % 3)
    const purchase = buy(prev)
    assert.equal(buy(purchase), purchase)
    assert.equal(purchase.costume, prev.costume || prev.marks >= 10)
    assert.equal(purchase.marks + 10 * Number(purchase.costume), prev.marks + 10 * Number(prev.costume))
    for (const s of new Set([prev, purchase])) {
      let freeChoices = 0
      for (const venue of venues) {
        const offer = gig(s, venue, 'room')
        for (const mode of ['daily', 'practice', 'walk', 'guest', 'replay'])
          assert.equal(close(s, { ...offer, mode }), s)
        for (const bill of Object.keys(net)) for (const setup of Object.keys(fees)) {
          const run = gig(s, venue, bill, setup)
          assert.equal(close(s, { ...run, win: false }), s)
          const out = close(s, run)
          if (s.played.includes(venue) || fees[setup] > s.marks) {
            assert.equal(out, s)
            continue
          }
          if (bill === 'room' && setup === 'house') freeChoices++
          assert.equal(out.marks - s.marks, net[bill] - fees[setup])
          assert.ok(Number.isSafeInteger(out.marks) && out.marks >= 4)
          assert.equal(out.slot, slot + 1)
          assert.equal(close(out, run), out) // repeated finale callback
          assert.equal(close(out, offer), out) // old alternate offer
          next.set(key(out), out)
        }
      }
      assert.equal(freeChoices, venues.length - slot % 3)
    }
  }
  frontier = [...next.values()]
  assert.equal(Math.max(...frontier.map(s => s.marks)), 7 * (slot + 1))
}
console.log('Tour model passed. Two nights from zero, free recovery, optional spending, replay isolation and crossing bounds.')

// Optional live contract probes. Use the actual simulation, including the
// grace period, without assuming an exact attendance under future tuning.
if (process.argv.includes('--routes')) {
  const { booking } = await import('../src/booking.mjs')
  function play(mode, bridge, wait = 0, detour = false) {
    const game = booking(mode)
    // Match the five-unit steering tolerance used in tests/crowd.mjs.
    const path = [[0, 975], ...(detour ? [[-235, 975]] : []),
      [bridge, 975], [bridge, 450], [0, 450], ...(wait ? [[0, 310]] : []), [0, 130]]
    for (let tick = 0; game.phase !== 'finale'; tick++) {
      assert.ok(tick < 60 * 60, 'Booking did not close')
      const [x, y] = path[0]
      const dx = x - game.lead.x, dy = y - game.lead.y
      const d = Math.hypot(dx, dy)
      if (d < 5 && path.length > 1) {
        path.shift()
        if (y === 310) for (let i = 0; i < wait * 60; i++) game.advance(0, 0)
      }
      game.advance(dx / (d || 1), dy / (d || 1))
    }
    const stage = game.events.find(e => e.kind === 'stage')
    return { mode, crossing: bridge < 0 ? 'Copper' : 'Quay', detour, wait,
      stage: Number(stage?.time.toFixed(2)), curtain: Number(game.t.toFixed(2)),
      joined: game.count, seated: game.arrived, Inez: game.mix().brass, won: game.success }
  }

  const fast = play('full', -235)
  const recover = play('full', -235, 4)
  const quay = play('full', 440)
  const sweep = play('full', 440, 0, true)
  const brass = play('brass', -235)
  const emptyChair = play('brass', 440)
  const detour = play('brass', 440, 0, true)
  console.table([fast, recover, quay, sweep, brass, emptyChair, detour])
  assert.equal(fast.joined, recover.joined)
  assert.ok(!fast.won && recover.won && recover.seated > fast.seated, 'Waiting must rescue this route')
  assert.ok(quay.won && quay.seated > recover.seated, 'Width should matter')
  assert.ok(sweep.won && sweep.Inez && sweep.seated > quay.seated,
    'An ambitious detour should improve the Full House record')
  assert.ok(brass.won && brass.Inez && emptyChair.seated > brass.seated && !emptyChair.Inez && !emptyChair.won,
    'A small brass set should beat the larger crowd on the second bill')
  assert.ok(detour.won && brass.stage < detour.stage && brass.seated < detour.seated,
    'The full-band route must give up time to gain listeners')
}
