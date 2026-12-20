// Glass Hill and the Ropewalk: a ladder, a washing line, a skipping rope, a Mayor.

const lamplighter = {
  id: 'lamplighter', title: 'Wendell on the Ladder', hook: 'The lamps are out, and somebody is snoring',
  outcomes: {
    dream: {xp: 70, marks: 6, says: 'You got past without waking him.'},
    crash: {xp: 45, marks: 4, says: 'He says he was awake. He was testing the ladder.'}
  },
  setup(s, $) {
    s.data = {from: 0}
    $.person('wendell', 'lamplighter', -62, -2620, {name: 'Wendell', z: 118, pose: 'asleep', dx: 1, dy: 0})
    $.thing('ladder', 'ladder', -66, -2620, 0, 'up')
    $.thing('cart', 'fern-cart', -44, -2575, 0, 'full')
    if (s.phase !== 'after') $.dark(330)
  },
  tick(s, $) {
    if (s.phase === 'idle' && $.near(400)) {
      $.to('creep')
      s.data.from = Math.sign($.lead.y - s.y) || 1
      $.mara(s.again ? 'He’s at it again. Slippers, everyone. Walk.' : 'Shh. Wendell’s been lighting these since he was nine. No drum. Just walk.')
      $.hint('quiet', 'Walk past, no drumming, no running')
    }
    if (s.phase !== 'creep') return
    if ($.lead.hurry && $.near(210)) return fall(s, $)
    if (!$.near(470)) { $.hint(null); return $.to('idle') }
    if (Math.sign($.lead.y - s.y) === -s.data.from && !$.near(190)) {
      $.finish('dream')
      $.say('wendell', 'Mm… third lamp… tell her I kept it lit…', {now: true})
      $.lights(720)
    }
  },
  // Arriving mid-beat is forgiven. Carrying on under the ladder is not.
  hit(s, $) { if (s.phase === 'creep' && s.t > 5 && $.near(310) || s.phase === 'creep' && $.near(150)) fall(s, $) },
  power(s, $) { if (s.phase === 'creep' && $.near(400)) fall(s, $) },
  after(s, $, how) {
    $.hint(null)
    if (how === 'dream') return
    $.prop('ladder').state = 'down'
    $.prop('cart').state = 'squashed'
    Object.assign($.who('wendell'), {x: -44, y: -2575, z: 22, pose: 'ferns'})
  },
  goal: (s, $) => s.phase === 'creep' ? {x: 0, y: s.y - s.data.from * 260} : null,
  prompt: (s, $) => s.phase === 'after' && s.outcome === 'crash' && $.near(120) ? 'Help Wendell up' : null,
  call(s, $) {
    $.page('wendell', 'I was awake. That was a ladder test. It failed. Put that in your drum.', [['bye', 'Sleep well, Wendell']],
      () => { $.shut(); $.lights(500) })
  }
}
function fall(s, $) {
  $.finish('crash')
  $.say('wendell', 'FIRE! Flood! …Oh. Music. Who puts ferns under a ladder?', {now: true})
}

const LINES = [-2030, -2140, -2250, -2360, -2470]
const laundry = {
  id: 'laundry', title: 'The Mayor’s Sheets', hook: 'Somebody has hung washing across the whole road',
  outcomes: {
    flags: {xp: 60, marks: 8, says: 'Five sheets came with you. They prefer it.'},
    tangle: {xp: 45, marks: 6, says: 'You are wearing Mr. Pell’s nightshirt.'}
  },
  setup(s, $) {
    $.person('halloran', 'laundress', -1290, -2180, {name: 'Mrs. Halloran', dx: 1, dy: 0, pose: 'basket'})
    LINES.forEach((y, i) => $.thing('line' + i, 'washing-line', -1180, y, 0, 'hanging', {width: 250}))
    s.data = {done: 0, stuck: 0, y: $.lead.y}
  },
  tick(s, $) {
    const y = $.lead.y, inRoad = Math.abs($.lead.x + 1180) < 135
    if (s.phase === 'idle' && $.near(430)) {
      $.to('play')
      $.say('halloran', s.again ? 'They’re the Mayor’s again. He’s a very damp man. Run!' : 'Not through the sheets! Oh, well. Run, then! Dawdle and they’ll have you!')
    }
    if (s.phase === 'play') {
      LINES.forEach((line, i) => {
        const o = $.prop('line' + i)
        if (o.state !== 'hanging' || !inRoad || y === s.data.y || (s.data.y - line) * (y - line) > 0) return
        const clean = $.lead.speed > 185
        o.state = clean ? 'flying' : 'stuck'
        s.data.done++
        if (!clean && ++s.data.stuck === 1) $.mara('I’ve got a pillowcase on my head. Nobody say anything.')
        $.wake(clean ? 260 : 140, .6, {x: -1180, y: line})
      })
      if (s.data.done === LINES.length) {
        $.finish(s.data.stuck >= 2 ? 'tangle' : 'flags')
        $.say('halloran', s.outcome === 'flags' ? 'You’ve five of them on you. Keep them. They look better moving.' :
          'That’s Mr. Pell’s nightshirt. Suits you more than him, and I’ve told him so.', {now: true})
      } else if (!$.near(760)) $.to('idle')
    }
    s.data.y = y
  },
  goal(s, $) {
    const left = LINES.filter((y, i) => $.prop('line' + i).state === 'hanging')
    if (!left.length) return null
    const y = left.reduce((a, b) => Math.abs(b - $.lead.y) > Math.abs(a - $.lead.y) ? b : a)
    return {x: -1180, y: y + Math.sign(y - $.lead.y) * 70}
  },
  after(s, $, how, fresh) {
    LINES.forEach((y, i) => { $.prop('line' + i).state = how === 'flags' ? 'gone' : i % 2 ? 'stuck' : 'hanging' })
    $.who('halloran').pose = 'laugh'
    if (fresh) { $.flags.sheet = true; $.crowd(3) }
  }
}

const rope = {
  id: 'rope', title: 'The Twine Sisters', hook: 'Two sisters are turning the longest rope in Bellwater',
  outcomes: {
    skip: {xp: 70, marks: 8, says: 'Eight turns, no knots.'},
    bow: {xp: 45, marks: 5, says: 'They tied you up and finished with a bow.'}
  },
  setup(s, $) {
    $.person('fern', 'ropemaker', -4530, -905, {name: 'Fern', dx: 1, dy: 0, pose: 'turn'})
    $.person('bess', 'ropemaker', -4230, -905, {name: 'Bess', dx: -1, dy: 0, pose: 'turn'})
    $.thing('rope', 'skipping-rope', -4380, -905, 0, 'turning', {from: -4530, to: -4230, turn: 0})
    if ($.flags.colour) $.thing('flag', 'flag', -4380, -1010, 60, $.flags.colour)
    s.data = {jumps: 0, missed: 0}
  },
  tick(s, $) {
    const o = $.prop('rope'), beat = $.beat
    o.turn = ((beat / 2) % 1 + 1) % 1
    if (s.phase === 'idle' && $.near(320)) {
      $.to('wait')
      $.say('fern', s.again ? 'It’s the drummer! Same rope, Bess, different ankles!' : 'One end’s mine, one end’s hers. Nobody’s jumped the middle since the war.')
    }
    if (s.phase === 'wait' && !$.near(640)) $.to('idle')
    if (s.phase !== 'jump') return
    if (!$.near(420)) { s.cue = null; return $.to('idle') }
    // The rope meets the ground on every other beat.
    const turn = Math.floor((beat - s.data.start + .3) / 2)
    if (turn > s.data.turn) {
      if (s.data.turn >= 0 && !s.data.hit) { s.data.missed++; o.state = 'caught' } else o.state = 'turning'
      s.data.turn = turn
      s.data.hit = false
      s.cue = {pattern: [0, 2], got: s.data.jumps, need: 6, mine: true}
      if (turn === 4) $.say('bess', 'Four! Fern, she’s doing it! Don’t look at her feet, you’ll put her off!')
    }
    if (turn < 8) return
    const good = s.data.jumps >= 6
    $.finish(good ? 'skip' : 'bow')
    $.say(good ? 'fern' : 'bess', good ? 'Eight! We’ve nobody to tell! Bess, who can we tell?' :
      'Hold still, you’re very tied. There. A bow. You’re a present now.', {now: true})
    if ($.flags.colour) $.say('fern', 'And that sheet goes up the pole. Look at it! You’ve got a flag!')
    else $.say('bess', 'Bring us something bright one night. We’ve a pole and nothing on it.')
  },
  hit(s, $, quality, at) {
    if (s.phase !== 'jump') return
    const turns = (at - s.data.start) / 2
    if (Math.abs(turns - Math.round(turns)) * 2 < .3 && turns > -.2 && !s.data.hit) { s.data.hit = true; s.data.jumps++ }
  },
  prompt: (s, $) => s.phase === 'wait' && $.near(170) ? 'Jump in' : null,
  call(s, $) {
    $.to('jump')
    Object.assign(s.data, {start: $.bar(2), turn: -1, hit: false, jumps: 0, missed: 0})
    $.say('fern', 'Hit your drum when it smacks the stones! Ready, and—', {now: true})
  },
  after(s, $, how, fresh) {
    $.prop('rope').state = how === 'skip' ? 'arch' : 'bow'
    if ($.prop('flag')) $.prop('flag').z = 330
    if (!fresh) return
    if ($.flags.colour) $.flags.flag = $.flags.colour
    $.wake(420)
  }
}

// His own front step, on the west side of the Row.
const HOME = {x: -2722, y: -612}
const mayor = {
  id: 'mayor', title: 'The Sleepwalking Mayor', hook: 'A man in a nightshirt is walking toward the canal',
  outcomes: {
    home: {xp: 80, seal: 1, marks: 0, says: 'He stamped it in his sleep. It still counts.'},
    woken: {xp: 60, marks: 8, says: 'He voted yes. Nobody had asked him anything.'}
  },
  setup(s, $) {
    $.person('mayor', 'mayor', -2650, -330, {name: 'Mayor Pym', dx: 0, dy: 1, pose: 'sleepwalk'})
    $.thing('door', 'door', -2780, HOME.y, 0, 'ajar')
    s.data = {stir: 0, heard: -99, sleeve: false}
  },
  tick(s, $, dt) {
    const m = $.who('mayor')
    if (s.phase === 'after') {
      if (m.pose !== 'gone' && $.walk(m, HOME, 70, dt)) m.pose = 'gone'
      return
    }
    if (s.phase === 'idle' && $.near(430)) {
      $.to('walk')
      $.mara(s.again ? 'Mayor Pym’s out again. Same slippers. Same canal.' : 'That’s the Mayor. Asleep. That’s the canal. He follows a steady drum. Gently.')
    }
    if (s.phase !== 'walk') return
    if (!$.near(950)) { Object.assign(m, {x: s.x, y: s.y}); s.data.sleeve = false; return $.to('idle') }
    if ($.now - s.data.heard < 4 || s.data.sleeve) {
      if (Math.hypot(m.x - $.lead.x, m.y - $.lead.y) > 64) $.walk(m, $.lead, s.data.sleeve ? 130 : 100, dt)
      else m.speed = 0
    } else if (m.y < 296) $.walk(m, {x: -2650, y: 300}, 17, dt)
    // The canal wall. He always walks into it, and it always wakes him.
    else return rise(s, $, 'Is this the council? I vote yes. What are we drowning?')
    if (s.data.stir >= 4) return rise(s, $, 'Order! Order! Why am I outside? I vote yes. To all of it.')
    if (Math.hypot(m.x - HOME.x, m.y - HOME.y) < 90) {
      $.finish('home')
      $.say('mayor', 'Motion carried… stamp… next item… more custard…', {now: true})
      stamp(s, $)
    }
  },
  hit(s, $, quality) {
    if (s.phase !== 'walk') return
    if (quality !== 'off') s.data.heard = $.now
    else if (++s.data.stir === 2) $.say('mayor', 'Hrm? Is the gentleman from Drains still speaking?')
  },
  power(s, $, kind) {
    if (s.phase !== 'walk') return
    if (kind === 'brass') s.data.stir += 3
    else s.data.heard = $.now + 8
  },
  goal: (s, $) => s.phase !== 'walk' ? null : $.now - s.data.heard < 4 || s.data.sleeve ? HOME : {x: $.who('mayor').x, y: $.who('mayor').y},
  prompt: (s, $) => s.phase === 'walk' && !s.data.sleeve && $.near(110, $.who('mayor')) ? 'Take his sleeve' : null,
  call(s, $) {
    s.data.sleeve = true
    $.say('mayor', 'Thank you, dear. Is it far to the meeting?')
  },
  after(s, $, how, fresh) {
    $.who('mayor').pose = fresh ? how === 'woken' ? 'wave' : 'sleepwalk' : 'gone'
    $.prop('door').state = 'open'
  }
}
function stamp(s, $) {
  if ($.flags.licence) return
  $.flags.licence = 'stamped'
  $.mara('It’s a parade licence. He’s left the name blank. Ledger has to see this.')
}
function rise(s, $, line) {
  $.finish('woken')
  $.say('mayor', line, {now: true})
  stamp(s, $)
}

export const hills = [lamplighter, laundry, rope, mayor]
