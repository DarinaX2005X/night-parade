// The Switchyard and Rainmarket: a tram, a suitcase, a chess game, four vats.

const tram = {
  id: 'tram', title: 'Number Nine Doesn’t Stop', hook: 'There’s a tram that never stops for anybody',
  outcomes: {
    thump: {xp: 80, marks: 8, says: 'Number nine stopped. The driver seemed as surprised as you.'},
    chase: {xp: 60, marks: 6, says: 'She stopped out of pity. It still counts.'}
  },
  setup(s, $) {
    $.thing('tram', 'tram', 3800, -900, 0, 'away', {from: -900, to: -2340})
    $.person('ida', 'conductor', 3780, -900, {name: 'Ida, number nine', pose: 'ride', aboard: true})
    s.data = {pass: 0, good: 0, on: false, next: 0}
    if (s.phase === 'after') { Object.assign($.prop('tram'), {y: s.y, state: 'stopped'}); $.who('ida').y = s.y }
  },
  tick(s, $, dt, beats) {
    const o = $.prop('tram')
    if (s.phase === 'idle' && $.near(620)) { $.to('run'); Object.assign(s.data, {next: 3, on: false}) }
    if (s.phase !== 'run') return
    if (!$.near(1000)) { o.state = 'away'; return $.to('idle') }
    if (!s.data.on) {
      if (s.t < s.data.next) return
      Object.assign(s.data, {on: true, good: 0})
      Object.assign(o, {y: o.from, state: 'running'})
      $.say('ida', [s.again ? 'Oh, it’s you! Not tonight! I’ve a reputation!' : 'Number nine! We don’t stop! We have never stopped!', 'Still not stopping! Nice hat, though!', 'Are you doing this on purpose?'][Math.min(2, s.data.pass)])
    }
    // Good drumming makes her look round, which slows the tram a little.
    o.y -= 150 * (1 - Math.min(.6, s.data.good * .1) - (s.data.pass >= 2 ? .25 : 0)) * beats
    $.who('ida').y = o.y
    if (s.data.pass >= 2 && Math.abs(o.y - $.lead.y) < 200 && Math.abs(o.x - $.lead.x) < 340)
      return halt(s, $, 'chase', 'Oh, get ON. Nobody’s got on since March. I’ve missed saying mind the step.')
    if (o.y > o.to) return
    s.data.on = false
    s.data.next = s.t + 8
    o.state = 'away'
    if (++s.data.pass === 1) $.mara($.member('bass') ? 'Kai, that thing you do to shutters. Could you do it to a tram?' : 'We need something heavier than me to stop that.')
  },
  hit(s, $, quality) { if (s.data.on && quality !== 'off' && Math.abs($.prop('tram').y - $.lead.y) < 460) s.data.good++ },
  power(s, $, kind) {
    if (s.phase !== 'run' || !s.data.on || kind !== 'bass' || Math.abs($.prop('tram').y - $.lead.y) > 620) return
    halt(s, $, 'thump', 'WHAT was that? These brakes have never even met. Well. Mind the step.')
  },
  after(s, $, how, fresh) {
    if (!fresh) return
    $.prop('tram').state = 'stopped'
    $.flags.tram = true
    $.crowd(3)
  }
}
function halt(s, $, how, line) {
  $.finish(how)
  $.say('ida', line, {now: true})
  $.say('ida', 'I’ll wait by the stages from now on. Anywhere you’ve been, I’ll take you back.')
}

const knocks = [[0, 1, 2, 3], [0, 1, 1.5, 3], [0, .5, 1, 2.5], [0, 1.5, 2, 3]]
const suitcase = {
  id: 'suitcase', title: 'Lost Luggage', hook: 'A suitcase in the Baggage Hall is knocking',
  outcomes: {
    open: {xp: 80, marks: 8, says: 'It opened from the inside.'},
    porter: {xp: 50, marks: 6, says: 'It was never locked. She did try to say.'}
  },
  setup(s, $) {
    $.person('lil', 'porter', 4200, -2290, {name: 'Lil, lost property', pose: 'lean'})
    $.thing('case', 'suitcase', 4275, -2275, 0, 'shut', {knock: 0})
    s.data = {right: 0, wrong: 0, hits: [], bar: -1, tried: false}
  },
  tick(s, $) {
    const d = s.data
    if (s.phase === 'idle' && $.near(260)) {
      $.to('listen')
      $.say('lil', s.again ? 'It’s a different one tonight. Hatbox. Very polite knock.' : 'That one’s been knocking since Tuesday. I knock back, but I’m no musician.')
      Object.assign(d, {start: $.bar(4), bar: -1, right: 0, wrong: 0, tried: false})
    }
    if (s.phase !== 'listen') return
    if (!$.near(420)) { s.cue = null; return $.to('idle') }
    // It knocks for a bar and then waits for a bar.
    const bar = Math.floor((s.mark = $.beat - d.start + .25) / 4)
    if (bar < 0) return
    if (bar !== d.bar) {
      if (d.bar % 2 === 1 && d.tried) {
        if (d.hits.filter(Boolean).length >= 3) {
          if (++d.right >= 2) return burst(s, $)
          $.say('lil', 'It stopped! No. It’s thinking. Do the next one.')
        } else if (++d.wrong >= 3) return pry(s, $)
        else if (d.wrong === 1) $.say('lil', 'Listen to the whole knock first. Then you. It’s manners.')
      }
      d.bar = bar
      if (bar % 2 === 0) d.pattern = knocks[(d.right * 2 + (s.again ? 1 : 0)) % knocks.length]
      d.hits = d.pattern.map(() => 0)
      d.tried = false
    }
    const at = s.mark - .25 - bar * 4, mine = bar % 2 === 1
    $.prop('case').knock = !mine && d.pattern.some(n => at >= n && at < n + .22) ? 1 : 0
    s.cue = {pattern: d.pattern, hits: d.hits, mine, at, got: d.right, need: 2}
  },
  hit(s, $, quality, beat) {
    const d = s.data
    if (s.phase !== 'listen' || d.bar < 0 || d.bar % 2 !== 1) return
    const at = beat - d.start - d.bar * 4
    let best = -1, near = .3
    d.tried = true
    d.pattern.forEach((n, i) => { const gap = Math.abs(n - at); if (!d.hits[i] && gap < near) { near = gap; best = i } })
    if (best >= 0) d.hits[best] = 1
  },
  prompt(s, $) {
    if (s.phase === 'listen') return $.near(110) ? 'Ask Lil to just open it' : null
    return s.phase === 'after' && $.near(110) ? 'Talk to Lil' : null
  },
  call(s, $) {
    if (s.phase === 'after') return $.page('lil', 'Nine years in lost property. Nobody’s ever lost a person twice.', [['bye', 'Keep an eye on the hatboxes']], () => $.shut())
    pry(s, $)
  },
  after(s, $, how, fresh) {
    $.prop('case').state = 'open'
    if (!fresh) return
    if (!$.game.p.scenes.statue?.outcomes.includes('relief')) $.flags.bruno = true
    $.follow('bruno', 'Bruno')
  }
}
function burst(s, $) {
  $.finish('open')
  $.say('bruno', 'Is it still Tuesday? I only got in for a nap. I’m due on a plinth at Ferry End.', {now: true})
}
function pry(s, $) {
  $.finish('porter')
  $.say('lil', 'It isn’t locked. I did say. I said it quite quietly.', {now: true})
  $.say('bruno', 'Morning! Is it still Tuesday? I’m a statue. Ferry End. I’m terribly late.')
}

const chess = {
  id: 'chess', title: 'Eleven Years, White to Move', hook: 'Two people are playing chess in the rain',
  outcomes: {
    swap: {xp: 70, marks: 8, says: 'Each of them was winning, from the other chair.'},
    blitz: {xp: 70, marks: 8, says: 'Nine moves in nine beats. The table will recover.'},
    rain: {xp: 55, marks: 6, says: 'The rain won. It usually does in the end.'}
  },
  setup(s, $) {
    $.person('quill', 'professor', -3085, 2060, {name: 'Professor Quill', dx: 1, dy: 0, pose: 'sit'})
    $.person('abara', 'chessplayer', -2985, 2060, {name: 'Mrs. Abara', dx: -1, dy: 0, pose: 'sit'})
    $.thing('board', 'chessboard', -3035, 2060, 40, 'stuck', {moves: 0})
    $.thing('umbrella', 'umbrella', -3035, 2060, 130, 'up')
    s.data = {good: 0}
  },
  tick(s, $) {
    if (s.phase === 'idle' && $.near(300)) {
      $.to('think')
      $.say('abara', s.again ? 'New game. It’s only been going since yesterday, so don’t rush him.' : 'Eleven years. It’s his move. He says it’s mine. Have you got a good argument?')
    }
    if (['think', 'blitz'].includes(s.phase) && !$.near(600)) { s.cue = null; $.to('idle') }
  },
  hit(s, $, quality) {
    if (s.phase !== 'blitz' || quality === 'off' || !$.near(300)) return
    const n = $.prop('board').moves = ++s.data.good
    s.cue = {pattern: [0, 1, 2, 3], got: n, need: 9, mine: true}
    if (n === 4) $.say('quill', 'Bishop! Is that a bishop? It’s wet!', {now: true})
    if (n < 9) return
    $.finish('blitz')
    $.say('abara', 'Mate! No. Stalemate! No. That’s a biscuit. Wonderful game!', {now: true})
  },
  prompt: (s, $) => s.phase === 'think' && $.near(140) ? 'Settle the chess' : s.phase === 'after' && $.near(120) ? 'Ask who won' : null,
  call(s, $) {
    if (s.phase === 'after') return $.page(s.cast[0].id, {
      swap: 'I’m losing from this side. It’s marvellous. I’d no idea she was so clever.',
      blitz: 'Nobody won. We’d no time to. We’re doing it again at two.',
      rain: 'We left the board out. If it moves, it counts.'
    }[s.outcome], [['bye', 'Good game']], () => $.shut())
    $.page('quill', 'Well? Speak for the board. One good argument.', [
      ['swap', 'Swap chairs and look at it again'], ['blitz', 'One move a beat, and I’ll drum'], ['rain', 'There’s a parade, and you’re soaked']
    ], id => {
      $.shut()
      if (id === 'blitz') { $.to('blitz'); s.data.good = 0; $.say('quill', 'A beat? A BEAT? Very well. Madam, guard your queen.', {now: true}); return }
      $.finish(id)
      $.say(id === 'swap' ? 'quill' : 'abara', id === 'swap' ? 'Good heavens. You’ve been winning since the spring. Why didn’t you say?' :
        'She has a point. My king has been floating for some time.', {now: true})
    })
  },
  after(s, $, how, fresh) {
    $.prop('board').state = how === 'blitz' ? 'scattered' : how
    if (how === 'swap') { Object.assign($.who('quill'), {x: -2985, dx: -1}); Object.assign($.who('abara'), {x: -3085, dx: 1}) }
    if (how === 'rain') {
      if (fresh) $.follow('professor', 'Professor Quill', $.who('quill'))
      s.cast.splice(0, 1)
    }
    if (fresh) $.wake(380)
  }
}

const vats = {
  drum: ['red', 'Red! Look at it! That’s a drummer’s red, that’ll never wash out.'],
  brass: ['gold', 'Gold, off one long note. She’s bubbled it! Who taught you to bubble?'],
  keys: ['violet', 'Violet. It breathes when he does, see? In and out. I could watch it all night.'],
  bass: ['teal', 'That’s teal, that is. Went right down to the bottom and came up blue.']
}
const dyer = {
  id: 'dyer', title: 'Maudie’s Four Vats', hook: 'The dye vats need stirring, and a spoon won’t do',
  outcomes: {
    red: {xp: 60, marks: 6, says: 'A drummer’s red.'}, gold: {xp: 60, marks: 6, says: 'A trumpet’s gold.'},
    violet: {xp: 60, marks: 6, says: 'An accordion’s violet.'}, teal: {xp: 60, marks: 6, says: 'A bass player’s teal.'}
  },
  setup(s, $) {
    $.person('maudie', 'dyer', -2480, 1760, {name: 'Maudie', dx: 1, dy: 0, pose: 'stir'})
    Object.values(vats).forEach(([colour], i) => $.thing(colour, 'vat', -2430 + i * 70, 1690, 0, 'still', {colour}))
    s.data = {good: 0}
  },
  tick(s, $) {
    if (s.phase === 'idle' && $.near(280)) {
      $.to('stir')
      $.say('maudie', s.again ? 'Back for another colour? You’ll end up like my kitchen.' : 'You can’t stir colour, love, you have to shake it. Who’s loud? Pick a player.')
    }
    if (s.phase !== 'stir') return
    if (s.t > 18 && $.near(280) && $.once('help')) $.say('maudie', 'Drum’s red. Horn’s gold, bellows go violet. No idea what a bass does. Show me.')
    if (!$.near(620)) { s.cue = null; $.to('idle') }
  },
  hit(s, $, quality) {
    if (s.phase !== 'stir' || s.t < 4 || quality === 'off' || !$.near(210)) return
    s.cue = {pattern: [0, 1, 2, 3], got: ++s.data.good, need: 12, mine: true}
    $.prop('red').state = 'shaking'
    if (s.data.good >= 12) mix(s, $, 'drum')
  },
  power(s, $, kind) { if (s.phase === 'stir' && $.near(330)) mix(s, $, kind) },
  prompt: (s, $) => s.phase === 'after' && $.near(120) ? 'Talk to Maudie' : null,
  call(s, $) {
    $.page('maudie', $.seen('laundry') ? 'The sheet’s done. Get it up somewhere high, the Twine girls have a pole.' :
      'I’ve colour and no cloth. If you ever rob a washing line, you know where I am.', [['bye', 'It’s a good colour']], () => $.shut())
  },
  after(s, $, how) { $.prop(how).state = 'glowing' }
}
function mix(s, $, kind) {
  const [colour, line] = vats[kind]
  $.flags.colour = colour
  $.finish(colour)
  $.say('maudie', line, {now: true})
  $.wake(340)
}

export const markets = [tram, suitcase, chess, dyer]
