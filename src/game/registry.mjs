// Registrar Amos Ledger reads the public board and sends clerks to what it says.
// Chalk shows the stage. A wax seal shows only that somebody paid for something.
import {districts} from '../districts.mjs'
import {clamp, dist, inside, slide, visible, walkRoute} from './geo.mjs'

// The beam is RANGE long and SPREAD radians wide from edge to edge.
const RANGE = 250, SPREAD = 1.05, WRITE = 8
const venue = id => districts.find(d => d.id === id)

export function createRegistry({rnd, emit, profile, extra = () => 0}) {
  const clerks = []
  const board = {venue: null, sealed: false, guess: null, line: 'Nothing on the board yet.'}
  let serial = 1, booked = null, wrote = false, read = null

  // He cannot read a sealed note. He can read habits.
  function habit() {
    const plays = profile.data.played
    const favourite = districts.reduce((a, b) => (plays[b.id] ?? 0) > (plays[a.id] ?? 0) ? b : a)
    const total = districts.reduce((n, d) => n + (plays[d.id] ?? 0), 0)
    return total >= 4 && plays[favourite.id] / total > .5 ? favourite.id : null
  }
  function guess(real) {
    const rest = districts.filter(d => d.id !== real), usual = habit()
    return usual ?? rest[rnd.int(rest.length)].id
  }
  // `here` means the crew is being paid at the stage door: nobody is waiting yet.
  function book(id, how, here = false) {
    const d = venue(id)
    booked = {id, sealed: how === 'sealed'}
    wrote = false
    clear(false)
    Object.assign(board, {venue: how === 'sealed' ? null : id, sealed: how === 'sealed', guess: how === 'sealed' ? guess(id) : id})
    board.line = how === 'sealed' ? 'Paid in full. Stage not stated.' : d.venue + ', tonight. Paid: one drummer.'
    read = {line: board.line, sealed: booked.sealed, real: id, sent: null, count: 0, walked: false, usual: habit(), quiet: false}
    if (profile.data.amnesty > 0) {
      read.quiet = true
      profile.data.amnesty--
      board.guess = null
      return
    }
    if (here && board.guess === id) return
    const watch = venue(board.guess)
    const n = Math.min(5, 2 + Math.floor(profile.rank / 7) + extra())
    for (let i = 0; i < n; i++) post(watch, i, n)
    Object.assign(read, {sent: board.guess, count: n})
  }
  // For the review after a set: what he learned, what he did with it, and what the other way
  // of paying would have changed. Told from what really happened, by the rules above.
  function review() {
    if (!read) return null
    const {line, sealed, real, sent, count, walked, usual, quiet} = read, said = `The board said “${line}”`
    const place = id => venue(id).venue, clerks = count === 1 ? 'a clerk' : count + ' clerks'
    if (quiet) return {learned: said + ' Ledger had put his lantern down for you and sent nobody.', otherwise: 'Tonight chalk and a seal came to the same.'}
    if (!sealed) return {
      learned: sent ? `${said} So Ledger sent ${clerks} there to wait for you.` :
        `${said} You paid at the stage, so nobody was waiting` + (walked ? ', but two clerks read it and walked in.' : '.'),
      otherwise: usual === real ? 'A seal would have hidden the stage, but you play here most nights and he knows it.' :
        usual ? `A seal would have hidden the stage. He would have tried ${place(usual)}, where you play most.` :
        'A seal would have hidden the stage, and he would have guessed another one.'
    }
    return sent === real ? {
      learned: `${said} But you play here most nights, so Ledger guessed right and sent ${clerks}.`,
      otherwise: 'Chalk would have brought them here too. Play somewhere new and a seal hides you again.'
    } : {
      learned: `${said} Ledger ${usual ? `tried ${place(sent)}, where you play most` : 'guessed ' + place(sent)}, and ${clerks} waited there for nobody.`,
      otherwise: 'Chalk would have named this stage, and they could have come straight here.'
    }
  }
  function post(d, i, n) {
    // A slow lap of the square in front of the stage, each with their own corner.
    const loop = [[-300, 300], [-60, 360], [250, 320], [310, 60], [0, 190], [-310, 40]]
      .map(([x, y]) => ({x: d.x + x, y: d.y + y}))
    const at = Math.floor(i * loop.length / n)
    spawn(loop[at], loop, at)
  }
  function spawn(p, loop, at = 0) {
    const c = {
      id: serial++, x: p.x, y: p.y, z: 0, dx: 0, dy: 1, speed: 0, stride: rnd(), mood: 'patrol', look: serial % 3,
      note: 0, wait: 0, beam: {range: RANGE, angle: SPREAD}, loop, at, away: 0, lit: false
    }
    clerks.push(c)
    return c
  }
  // Booked on the spot in chalk: they walk in from the street instead.
  function summon(x, y, d) {
    if (read) read.walked = true
    for (let i = 0; i < 2; i++) {
      const way = walkRoute({x, y}, {x: d.x + (i ? 120 : -120), y: d.y + 172})
      const c = spawn({x: x + i * 24, y}, way.length ? way : [{x: d.x, y: d.y + 300}])
      c.once = true
    }
  }
  function clear(all = true) {
    if (all) { booked = null; Object.assign(board, {venue: null, sealed: false, guess: null, line: 'Nothing on the board yet.'}) }
    for (const c of clerks) if (c.mood !== 'leave') { c.mood = 'leave'; c.away = 0 }
  }

  function walk(c, goal, pace, dt) {
    const d = dist(c, goal)
    if (d < 3) { c.speed = 0; return true }
    const k = Math.min(1, pace * dt / d)
    const to = slide(c.x, c.y, (goal.x - c.x) * k, (goal.y - c.y) * k)
    const moved = dist(c, to)
    c.x = to.x; c.y = to.y
    c.speed = moved / dt
    c.stride += moved / 60
    turn(c, goal, dt, 4)
    return d < 16 || moved < .05
  }
  function turn(c, p, dt, rate) {
    const want = Math.atan2(p.y - c.y, p.x - c.x), now = Math.atan2(c.dy, c.dx)
    let d = want - now
    while (d > Math.PI) d -= Math.PI * 2
    while (d < -Math.PI) d += Math.PI * 2
    const a = now + d * Math.min(1, dt * rate)
    c.dx = Math.cos(a); c.dy = Math.sin(a)
  }
  function sees(c, lead) {
    const d = dist(c, lead)
    if (d > c.beam.range) return false
    if (d < 42) return visible(c, lead)
    const dot = ((lead.x - c.x) * c.dx + (lead.y - c.y) * c.dy) / d
    return dot > Math.cos(c.beam.angle / 2) && visible(c, lead)
  }

  function step(dt, beats, {lead, waltz, hold, beat}) {
    let caught = false
    for (let i = 0; i < clerks.length; i++) {
      const c = clerks[i]
      c.lit = false
      if (c.mood === 'leave') {
        c.away += dt
        walk(c, {x: c.x + (c.x - lead.x || 1), y: c.y + (c.y - lead.y || 1)}, 130, dt)
        if (c.away > 5 || dist(c, lead) > 1100) clerks.splice(i--, 1)
        continue
      }
      if (waltz > beat && dist(c, lead) < 460 || c.dancing > beat) {
        if (c.mood !== 'dance') {
          c.dancing = Math.max(waltz, beat + 4)
          profile.bump('clerkWaltz')
          if (profile.once('line:clerk-waltz')) emit('say', {who: 'clerk', line: 'This is not in the handbook. Nobody tell the handbook.'})
        }
        c.mood = 'dance'
        c.speed = 0
        c.note = 0
        const a = beat * Math.PI / 2 + c.id
        c.dx = Math.cos(a); c.dy = Math.sin(a)
        continue
      }
      if (hold) { c.speed = 0; c.mood = c.mood === 'dance' ? 'patrol' : c.mood; continue }
      const seen = sees(c, lead)
      c.lit = seen
      if (seen) {
        if (c.mood === 'patrol' || c.mood === 'dance') {
          c.mood = 'alert'
          emit('say', {who: 'clerk', line: c.id % 2 ? 'You there. With the drum.' : 'Stay in the light, please. This is for the form.'})
        }
        c.note += beats / WRITE
        if (c.note > .3) c.mood = 'writing'
        turn(c, lead, dt, 5)
        if (dist(c, lead) > 150) walk(c, lead, 96, dt)
        else c.speed = 0
        if (c.note >= 1) {
          // One form per clerk. He has what he came for and goes home with it.
          caught = wrote = true
          c.mood = 'leave'
          c.away = 0
        }
        continue
      }
      c.note = Math.max(0, c.note - beats / 6)
      if (c.mood === 'writing' || c.mood === 'alert') {
        c.wait += beats
        turn(c, lead, dt, 1.2)
        c.speed = 0
        if (c.wait > 5) { c.mood = 'patrol'; c.wait = 0 }
        continue
      }
      c.mood = 'patrol'
      if (c.wait > 0) {
        c.wait -= beats
        c.speed = 0
        const a = Math.atan2(c.dy, c.dx) + Math.sin(beat * .7 + c.id) * dt * 1.4
        c.dx = Math.cos(a); c.dy = Math.sin(a)
        continue
      }
      if (walk(c, c.loop[c.at], c.once ? 92 : 62, dt)) {
        if (c.once && c.at === c.loop.length - 1) { turn(c, lead, dt, 4); continue }
        c.at = c.once ? Math.min(c.loop.length - 1, c.at + 1) : (c.at + 1) % c.loop.length
        c.wait = c.once ? 0 : 3
      }
    }
    return caught
  }

  return {
    // A phrase played right through makes a clerk lose his place on the form.
    fluster() {
      let any = false
      for (const c of clerks) if (c.note > .1 && c.mood !== 'leave') { c.note = Math.max(0, c.note - .45); any = true }
      return any
    },
    clerks, board, book, summon, clear, step, spawn, review,
    get booked() { return booked },
    get open() { return !!booked && !booked.sealed },
    get wrote() { return wrote }
  }
}
