// Ferry End and the Salt Pans: two ferrymen, a statue, a race and a fishing rod.

const quarrel = [
  ['bo', 'Tell him it was ham.'], ['pip', 'Tell HIM it was cheese.'],
  ['bo', 'Tell him I carried his sandwich nine winters.'], ['pip', 'Tell him it was my sandwich!'],
  ['bo', 'Tell him his rowing’s improved.'], ['pip', 'Tell him I’m not speaking to him. And thanks.']
]
const ferrymen = {
  id: 'ferrymen', title: 'The Sandwich', hook: 'Two ferrymen are shouting across the dock',
  outcomes: {
    truce: {xp: 70, marks: 8, says: 'One sandwich each. It was that simple.'},
    shanty: {xp: 70, marks: 8, says: 'They are still arguing, but now it rhymes.'},
    louder: {xp: 35, marks: 4, says: 'You passed it on word for word. Never do that.'}
  },
  setup(s, $) {
    $.person('bo', 'ferryman', 4590, 1500, {name: 'Bo', dx: 1, dy: 0, pose: 'shout'})
    $.person('pip', 'ferryman', 4835, 1560, {name: 'Pip', dx: -1, dy: 0, pose: 'shout', afloat: true})
    $.thing('boat', 'rowboat', 4835, 1560, 0, 'tied')
    s.data = {line: 0, at: 0, good: 0}
  },
  tick(s, $, dt) {
    if (s.phase === 'after') {
      const pip = $.who('pip')
      if (s.outcome !== 'louder' && pip.x > 4742) $.prop('boat').x = pip.x -= 22 * dt
      return
    }
    if (s.phase === 'idle' && $.near(380)) {
      $.to('shout')
      if (s.again) $.say('bo', s.last === 'truce' ? 'We shared a pie last night. He took the big half!' : 'We’ve moved on from sandwiches. It’s about soup.')
    }
    if (s.phase !== 'shout' && s.phase !== 'shanty') return
    if (!$.near(700)) { s.cue = null; s.data.good = 0; return $.to('idle') }
    if (s.phase === 'shout' && s.t > s.data.at && !$.busy) {
      $.say(...quarrel[s.data.line++ % quarrel.length])
      s.data.at = s.t + 9
    }
  },
  hit(s, $, quality) {
    if (!['shout', 'shanty'].includes(s.phase) || s.t < 4 && s.phase === 'shout' || !$.near(190) || quality === 'off') return
    s.cue = {pattern: [0, 1, 2, 3], got: ++s.data.good, need: 12, mine: true}
    if (s.data.good === 4) { $.to('shanty'); $.say('bo', 'Tell him it was HAM—', {now: true}) }
    if (s.data.good === 7) $.say('pip', '—and tell him it was CHEESE—')
    if (s.data.good < 12) return
    $.finish('shanty')
    $.say('bo', '—and the bread went over the side, boys, the bread went over the side!', {now: true})
  },
  prompt: (s, $) => s.phase === 'shout' && $.near(150) ? 'Carry a message across' : s.phase === 'after' && $.near(120) ? 'Talk to Bo' : null,
  call(s, $) {
    if (s.phase === 'after') return $.page('bo', s.outcome === 'louder' ? 'You told him what I said! Nobody tells him what I SAID!' :
      'It was cheese. I’ve always known it was cheese. Don’t you dare.', [['bye', 'Your secret’s safe']], () => $.shut())
    const list = [['kind', 'He says he misses your whistling'], ['plain', 'He says it was cheese']]
    if ($.flags.rolls) list.unshift(['rolls', 'Here. Two of Odile’s rolls. One each.'])
    $.page('bo', 'Well? What does he say?', list, id => {
      $.shut()
      if (id === 'plain') { $.finish('louder'); $.say('bo', 'CHEESE? Get me an oar. Get me a LOUD oar.', {now: true}); return }
      if (id === 'rolls') delete $.flags.rolls
      $.finish('truce')
      $.say('bo', id === 'rolls' ? 'One each. Nine winters, and nobody thought of one each.' : 'He said that? …I only do the sad ones. I’ll do him a sad one.', {now: true})
      $.say('pip', id === 'rolls' ? 'Keep the bag! There’s a girl at the Pans who’s mad for paper!' : 'What did you tell him? He’s whistling! I hate it! Don’t stop!')
    })
  },
  after(s, $, how, fresh) {
    for (const c of s.cast) c.pose = how === 'louder' ? 'shout' : 'row'
    if (!fresh) return
    $.flags.bag = true
    $.wake(480)
    if (how !== 'louder') $.follow('ferryman', 'Bo’s cousin', {x: 4640, y: 1620})
  }
}

const statue = {
  urgent: (s, $) => !!$.flags.bruno,
  id: 'statue', title: 'The Admiral Is Not a Statue', hook: 'That statue was facing the other way',
  outcomes: {
    caught: {xp: 60, marks: 6, says: 'Her name is Dilys, and her shift ended on Tuesday.'},
    behind: {xp: 70, marks: 6, says: 'You never looked round. She was right behind you.'},
    relief: {xp: 90, marks: 10, says: 'Bruno took the plinth. Dilys took the tram.'}
  },
  setup(s, $) {
    $.person('admiral', 'statue', 5180, 2440, {name: 'The Admiral', pose: 'salute', mood: 'stone'})
    $.thing('plinth', 'plinth', 5180, 2440, 0, 'empty')
    s.data = {steps: 0, seen: 0, moving: false}
  },
  tick(s, $, dt) {
    const a = $.who('admiral'), l = $.lead
    if (s.phase === 'after') {
      if (a && a.pose !== 'tea' && $.walk(a, {x: 5320, y: 2440}, 60, dt)) a.pose = 'tea'
      return
    }
    if (s.phase === 'idle' && $.near(300)) {
      $.to('watch')
      $.mara(s.again ? 'Right. Which way were you facing yesterday?' : 'Old Admiral Holt. Lost two ships, one of them twice. Was he always saluting?')
    }
    if (s.phase !== 'watch') return
    // Nobody can hold a salute under a long look.
    if (s.t > 26 && $.near(190) && $.once('stare')) {
      $.finish('caught')
      return $.say('admiral', 'Ah— ah— CHOO. Oh, bother. Eleven hours, and it’s always the nose. I’m Dilys.', {now: true})
    }
    if (!$.near(760)) { Object.assign(a, {x: s.x, y: s.y, pose: 'salute', speed: 0}); s.data.moving = false; return $.to('idle') }
    const d = Math.hypot(a.x - l.x, a.y - l.y) || 1
    const facing = ((a.x - l.x) * l.dx + (a.y - l.y) * l.dy) / d > .15
    if (!facing && d > 78 && s.t > 2) {
      $.walk(a, l, 118, dt)
      a.pose = 'tiptoe'
      s.data.moving = true
      s.data.steps += dt
    } else if (s.data.moving && facing) {
      // Caught with one foot in the air.
      s.data.moving = false
      a.pose = ['salute', 'telescope', 'one-leg', 'sneeze'][++s.data.seen % 4]
      a.speed = 0
      if (s.data.seen === 1) $.mara('You were over there. You had a hand down.')
      if (s.data.seen >= 2) {
        $.finish('caught')
        $.say('admiral', 'Oh, all right! I’m not the Admiral. I’m Dilys. My shift finished on Tuesday!', {now: true})
      }
    } else if (!facing && d <= 80 && s.data.steps > .5) {
      $.finish('behind')
      $.say('admiral', 'Boo. Sorry. You’ve no idea how long I’ve waited to do that. Can I come?', {now: true})
      $.follow('statue', 'Dilys', a)
      s.cast.splice(0, 1)
    }
  },
  prompt(s, $) {
    const a = $.who('admiral')
    if ($.flags.bruno && s.phase !== 'idle' && $.near(140, a ?? s)) return 'Introduce Bruno'
    return s.phase === 'after' && a && $.near(120, a) ? 'Talk to Dilys' : null
  },
  call(s, $) {
    if (s.phase === 'after' && !$.flags.bruno) return $.page('admiral', s.outcome === 'relief' ? 'Nine stops late. Said he fell asleep in his luggage. I said which of us hasn’t.' :
      'Bruno was meant to take over. He went for a nap before his shift. In a suitcase.', [['bye', 'Stand easy, Admiral']], () => $.shut())
    delete $.flags.bruno
    if (!$.who('admiral')) $.person('admiral', 'statue', s.x + 60, s.y + 30, {name: 'Dilys'})
    $.reopen()
    $.finish('relief')
    $.say('admiral', 'Bruno! Nine stops! I’ve had a pigeon on my head since TUESDAY!', {now: true})
    $.say('bruno', 'It’s a lovely plinth, though. Is it dry? Can I lie down on it?')
  },
  after(s, $, how, fresh) {
    $.prop('plinth').state = how === 'relief' ? 'bruno' : 'empty'
    const a = $.who('admiral')
    if (a) Object.assign(a, {name: 'Dilys', pose: 'stretch', mood: 'calm'})
    if (how === 'behind' && !fresh) s.cast.splice(0, 1)
    if (how === 'relief') $.person('bruno', 'bruno', 5180, 2440, {name: 'Bruno', z: 46, pose: 'salute'})
  }
}

const boats = {
  id: 'boats', title: 'Nil’s Regatta', hook: 'A girl is racing paper boats, and winning',
  outcomes: {
    win: {xp: 70, marks: 8, says: 'She says you cheated. She wants to go again.'},
    lose: {xp: 55, marks: 6, says: 'Beaten by the electricity bill.'}
  },
  setup(s, $) {
    $.person('nil', 'kid', 40, 4780, {name: 'Nil', dx: 1, dy: 0, pose: 'crouch'})
    $.thing('mine', 'paper-boat', 100, 4780, 0, 'ready', {owner: 'Mara', run: 0})
    $.thing('hers', 'paper-boat', 136, 4780, 0, 'ready', {owner: 'Nil', run: 0})
    $.thing('finish', 'finish-line', 118, 5140)
  },
  tick(s, $, dt, beats) {
    if (s.phase === 'idle' && $.near(300)) {
      $.to('wait')
      $.say('nil', !s.again ? 'I’ve beaten everyone. That’s me, Nan and a duck. Drum at your boat, it makes waves.' :
        s.last === 'win' ? 'It’s the cheater! I’ve got a new boat! It’s got a lawyer!' : 'Come to lose some more? I don’t mind. I’ve got all night.')
    }
    if (s.phase === 'wait' && !$.near(640)) $.to('idle')
    if (s.phase !== 'race') return
    const at = $.beat - s.data.start, mine = $.prop('mine'), hers = $.prop('hers')
    if (at < 0) return
    s.cue = {pattern: [0, 1, 2, 3], got: Math.round(mine.run * 100), need: 100, mine: true}
    mine.run = Math.min(1, mine.run + beats * .006)
    hers.run = Math.min(1, hers.run + beats * (.049 + .016 * Math.sin(at * .9)))
    for (const b of [mine, hers]) b.y = 4780 + b.run * 360
    if (at > 8 && $.once('half')) $.say('nil', mine.run > hers.run ? 'That’s splashing! Splashing’s illegal!' : 'You have to mean it! Ducks can do this!')
    if (mine.run < 1 && hers.run < 1) return
    const won = mine.run >= hers.run
    $.finish(won ? 'win' : 'lose')
    $.say('nil', won ? 'You cheated. Do it again. Show me how you cheated.' : 'I’ve been practising since I was six. I’m seven.', {now: true})
  },
  hit(s, $, quality) {
    if (s.phase !== 'race' || quality === 'off' || $.beat < s.data.start - .3) return
    const mine = $.prop('mine')
    mine.run = Math.min(1, mine.run + (quality === 'perfect' ? .066 : .05))
  },
  prompt(s, $) {
    if (s.phase === 'wait') return $.near(150) ? $.flags.bag ? 'Give Nil the bag and race' : 'Race Nil' : null
    return s.phase === 'after' && $.near(110) ? 'Talk to Nil' : null
  },
  call(s, $) {
    if (s.phase === 'after') return $.page('nil', 'When I’m big I’m going to be a canal. Not work on one. Be one.', [['bye', 'You’ll be a good one']], () => $.shut())
    const bag = $.flags.bag
    if (bag) delete $.flags.bag
    $.to('race')
    s.data.start = $.bar(3)
    $.say('nil', bag ? 'Proper bun bag! That’s the fastest paper there is. Ready, steady—' : 'Mine’s the electricity bill. It’s very fast. Ready, steady—', {now: true})
  },
  after(s, $, how, fresh) {
    $.prop('mine').state = how === 'win' ? 'won' : 'lost'
    $.prop('hers').state = how === 'win' ? 'lost' : 'won'
    $.who('nil').pose = how === 'win' ? 'accuse' : 'cheer'
    if (fresh) $.wake(420)
  }
}

const fisher = {
  id: 'fisher', title: 'Fishing for the Moon', hook: 'An old man is fishing where there are no fish',
  outcomes: {
    catch: {xp: 80, marks: 6, says: 'It came up dripping, and bigger than he remembered.'},
    ripple: {xp: 55, marks: 6, says: 'One moon went in. About two hundred came out.'}
  },
  setup(s, $) {
    $.person('anselm', 'fisherman', 1462, 5240, {name: 'Mr. Anselm', dx: 1, dy: 0, pose: 'fish'})
    $.thing('moon', 'water-moon', 1575, 5240, 0, 'whole', {lift: 0})
    $.thing('rod', 'fishing-rod', 1480, 5240, 40, 'cast')
    s.data = {quiet: 0, hits: 0}
  },
  tick(s, $, dt, beats) {
    const moon = $.prop('moon')
    if (s.phase === 'after') {
      if (s.outcome === 'catch') moon.lift = Math.min(1, moon.lift + beats * .12)
      return
    }
    if (s.phase === 'idle' && $.near(300)) {
      $.to('quiet')
      $.say('anselm', s.again ? 'I put it back. It’s a bit much for a flat. Stand still, she nibbles about now.' : 'Shh. I nearly had her. Stand still a minute and she’ll come to the line.')
    }
    if (s.phase !== 'quiet') return
    if (!$.near(620)) return $.to('idle')
    s.data.quiet = $.near(190) && $.lead.speed < 8 ? s.data.quiet + beats : 0
    moon.lift = Math.min(.4, s.data.quiet * .05)
    $.prop('rod').state = s.data.quiet > 3 ? 'tug' : 'cast'
    if (s.data.quiet > 4 && $.once('tug')) $.say('anselm', 'There. Feel that? Don’t breathe. Well, breathe, but politely.')
    if (s.data.quiet < 8) return
    $.finish('catch')
    $.say('anselm', 'Got her! Forty years! Oh, she’s heavier than she looks. I know somebody like that.', {now: true})
    errand(s, $)
  },
  hit(s, $) {
    if (s.phase !== 'quiet' || s.t < 5 || !$.near(260)) return
    s.data.quiet = 0
    $.prop('moon').state = 'shaken'
    if (++s.data.hits === 1) $.say('anselm', 'You’ll frighten her! Look, she’s gone all edges.', {now: true})
    if (s.data.hits < 6) return
    $.finish('ripple')
    $.say('anselm', 'You’ve broken it. Now there’s hundreds. …That’s better, actually.', {now: true})
    errand(s, $)
  },
  prompt: (s, $) => s.phase === 'after' && $.near(120) ? 'Talk to Mr. Anselm' : null,
  call(s, $) {
    $.page('anselm', $.flags['moon-dance'] ? 'I stood on her foot. Twice. She said it was the best bit.' :
      $.seen('window') ? 'Chain Pier. Tell her Chain Pier, next time you play it. I’ll wear the hat.' :
      'I promised it to a girl on the third floor. I did say Tuesday.', [['bye', 'Mind the hook']], () => $.shut())
  },
  after(s, $, how) {
    $.prop('moon').state = how === 'catch' ? 'caught' : 'many'
    $.prop('rod').state = 'rest'
    $.who('anselm').pose = 'hold'
  },
  played(result, game) {
    const {p} = game
    if (result.venue !== 'ferry' || p.flags['moon-dance'] || !['window', 'fisher'].every(id => p.scenes[id]?.outcomes.length)) return
    p.flags['moon-dance'] = true
    game.say('vesper', 'You’re late.', {name: 'Mrs. Vesper'})
    game.say('anselm', 'There was a queue. Mind your feet, I’ve got my good boots on.', {name: 'Mr. Anselm'})
    game.emit('scene', {id: 'fisher', phase: 'dance'})
  }
}
function errand(s, $) {
  $.say('anselm', $.seen('window') ? 'She said late, did she? Then she’s been counting. Play Chain Pier. I’ll ask her.' :
    'It’s for a girl on the third floor, off Wick Lane. Well. She was a girl then.')
}

export const waters = [ferrymen, statue, boats, fisher]
