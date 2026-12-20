// Low Moon: the baker, the cat, the third-floor window and the man on the bridge.

const baker = {
  id: 'baker', title: 'Forty Warm Rolls', hook: 'Someone is kneading in time',
  outcomes: {
    rise: {xp: 50, marks: 8, says: 'Forty rolls, all round.'},
    flat: {xp: 40, marks: 6, says: 'Forty moon biscuits.'}
  },
  setup(s, $) {
    $.person('odile', 'baker', -505, 1290, {name: 'Odile', dx: 1, dy: 0, pose: 'knead'})
    $.thing('table', 'bench', -468, 1290, 0)
    $.thing('dough', 'dough', -468, 1290, 44, 'soft', {rise: 0})
    s.data = {good: 0, bad: 0, need: s.again ? 16 : 12}
  },
  tick(s, $) {
    const dough = $.prop('dough')
    if (s.phase === 'idle' && $.near(250)) {
      $.to('play')
      $.say('odile', s.last === 'flat' ? 'The moon biscuits sold out. Nobody needs to know it was an accident.' :
        s.last === 'rise' ? 'You again. Good. My left arm’s been lonely.' : 'Don’t stand there. Slap, turn, slap, turn. On the beat.')
    }
    if (s.phase === 'play') {
      dough.rise = s.data.good / s.data.need
      s.cue = {pattern: [0, 1, 2, 3], got: s.data.good, need: s.data.need, mine: true}
      if (s.t > 14 && $.near(250) && $.once('coax')) $.say('odile', 'Forty people’s breakfast, and you’re admiring the oven.')
      if (!$.near(520)) { $.to('idle'); s.cue = null }
    }
  },
  hit(s, $, quality) {
    if (s.phase !== 'play' || s.t < 4 || !$.near(230)) return
    if (quality === 'off') {
      if (++s.data.bad === 2) $.say('odile', 'That’s a dough, not a burglar.')
      if (s.data.bad >= 5) {
        $.finish('flat')
        $.say('odile', 'Flat as a flounder. I’ll call them moon biscuits and charge double.', {now: true})
      }
      return
    }
    if (++s.data.good === Math.ceil(s.data.need / 2)) $.say('odile', 'There. Hear it sigh? That’s bread agreeing with you.')
    if (s.data.good >= s.data.need) {
      $.finish('rise')
      $.say('odile', 'Look at them. Take forty for the road, they’re no use cold.', {now: true})
    }
  },
  after(s, $, how, fresh) {
    $.prop('dough').state = how === 'rise' ? 'risen' : 'flat'
    $.prop('dough').rise = how === 'rise' ? 1 : .1
    $.who('odile').pose = 'wave'
    if (!fresh) return
    $.flags.rolls = true
    $.wake(how === 'rise' ? 460 : 300)
  },
  prompt: (s, $) => s.phase === 'after' && $.near(130) ? 'Talk to Odile' : null,
  call(s, $) {
    $.page('odile', s.outcome === 'rise' ? 'Bo and Pip used to row over for these. They stopped speaking, so they stopped eating.' :
      'A biscuit is only bread with its mind made up.', [['bye', 'Back to the street']], () => $.shut())
  }
}

const perches = [{x: 688, y: 1223, z: 150}, {x: 377, y: 1230, z: 138}, {x: 688, y: 1448, z: 156}]
const cat = {
  id: 'cat', title: 'Admiral’s Button', hook: 'There’s a cat on the awning with something shiny',
  outcomes: {
    purr: {xp: 60, marks: 4, says: 'Admiral has decided you may follow him.'},
    chase: {xp: 45, marks: 4, says: 'One button, slightly chewed.'},
    bounce: {xp: 60, marks: 6, says: 'Nobody has ever been so surprised by an awning.'}
  },
  setup(s, $) {
    const loot = s.again ? 'pencil' : 'button'
    s.data = {perch: 0, loot, quiet: 0, scares: 0}
    $.person('admiral', 'cat', perches[0].x, perches[0].y, {name: 'Admiral', z: perches[0].z, pose: 'loaf', dx: -1, dy: 0})
    perches.forEach((q, i) => $.thing('awning' + i, 'awning', q.x, q.y, q.z - 14, 'still'))
    $.thing('loot', loot, perches[0].x - 12, perches[0].y, perches[0].z + 6, 'mouth')
  },
  tick(s, $, dt, beats) {
    const c = $.who('admiral'), loot = $.prop('loot'), q = perches[s.data.perch]
    if (s.phase === 'after') return
    if (s.phase === 'idle' && $.near(330)) {
      $.to('play')
      $.mara(s.again ? 'Admiral. Is that a clerk’s pencil? Good boy. I mean, give it here.' : 'Evening, Admiral. That button isn’t yours. He hates drums, this one.')
    }
    if (s.data.jump > 0) {
      s.data.jump -= dt * 1.6
      const f = 1 - Math.max(0, s.data.jump), from = s.data.from
      c.x = from.x + (q.x - from.x) * f
      c.y = from.y + (q.y - from.y) * f
      c.z = from.z + (q.z - from.z) * f + Math.sin(f * Math.PI) * 90
      c.pose = f < 1 ? 'leap' : 'loaf'
    }
    loot.x = c.x - 12; loot.y = c.y; loot.z = c.z + 6
    if (s.phase !== 'play') return
    if (!$.near(700)) return $.to('idle')
    const close = Math.hypot($.lead.x - c.x, $.lead.y - c.y) < 230
    s.data.quiet = close && $.lead.speed < 8 ? s.data.quiet + beats : 0
    c.mood = s.data.quiet > 2 ? 'curious' : 'smug'
    if (s.data.quiet > 3 && $.once('slow')) $.say('admiral', 'Mrp?')
    if (s.data.quiet >= 8) {
      c.z = 0
      loot.state = 'given'
      $.finish('purr')
      $.mara('He put it down by my boot. He’s coming with us. I don’t think we get a say.', true)
      $.follow('cat', 'Admiral', c)
      s.cast.splice(s.cast.indexOf(c), 1)
    }
  },
  hit(s, $) {
    // He only minds a drum that is right underneath him.
    if (s.phase !== 'play' || s.data.jump > 0 || s.t < 5 || !$.near(250, $.who('admiral'))) return
    s.data.quiet = 0
    if (++s.data.scares >= 4) {
      $.prop('loot').state = 'given'
      $.finish('chase')
      $.say('admiral', 'MROW.', {now: true})
      $.mara('He threw it at me. He actually threw it.')
      return
    }
    const c = $.who('admiral')
    s.data.from = {x: c.x, y: c.y, z: c.z}
    s.data.perch = (s.data.perch + 1) % perches.length
    s.data.jump = 1
  },
  power(s, $, kind) {
    if (s.phase !== 'play' || kind !== 'bass') return
    $.prop('awning' + s.data.perch).state = 'bounce'
    $.prop('loot').state = 'given'
    $.who('admiral').pose = 'leap'
    $.finish('bounce')
    $.say('bass', 'Huh. Trampoline.', {now: true})
  },
  after(s, $, how) {
    $.prop('loot').state = 'given'
    if (how === 'purr' && $.who('admiral')) s.cast.splice(0, 1)
    if (how === 'chase') $.who('admiral').pose = 'sulk'
    if (!$.member('keys')) $.flags.button = true
  }
}

const tastes = {
  keys: {first: 'No drums, thank you. The last man to play under here had bellows.', again: 'The slow one tonight. With the breathing in it.'},
  bass: {again: 'Something low, please. I’ve had a day.'},
  brass: {again: 'Something rude, dear. I’d like to wake the Otts.'}
}
const wrong = {
  bass: 'Is that the pipes? I pay for those pipes.',
  brass: 'Far too proud. He was never proud. That was the trouble.',
  keys: 'Lovely. Not tonight, though. I’d only cry on the geraniums.'
}
const window3 = {
  id: 'window', title: 'Third Floor, Not Drums', hook: 'A window on the third floor is being fussy',
  outcomes: {
    open: {xp: 70, marks: 6, says: 'Mrs. Vesper opened the window.'},
    neighbour: {xp: 45, marks: 5, says: 'The wrong window opened, and it was delighted.'}
  },
  setup(s, $) {
    const list = ['keys', 'bass', 'brass'].filter(k => k === 'keys' || $.member(k))
    s.data = {want: s.again ? list[$.game.p.night % list.length] : 'keys', misses: 0}
    $.person('vesper', 'widow', -270, 1398, {name: 'Mrs. Vesper', z: 282, pose: 'behind-glass'})
    $.person('ott', 'neighbour', -215, 1398, {name: 'Mr. Ott', z: 178, pose: 'hidden'})
    $.thing('sash', 'window', -270, 1404, 282, 'shut')
    $.thing('sash2', 'window', -215, 1404, 178, 'shut')
    $.thing('shadow', 'instrument-shadow', -270, 1404, 296, s.data.want)
  },
  tick(s, $) {
    if (s.phase === 'idle' && $.near(190)) {
      $.to('play')
      const t = tastes[s.data.want]
      $.say('vesper', s.again ? t.again : t.first)
    }
    if (s.phase === 'play') {
      if (s.data.slam && s.t > s.data.slam) { s.data.slam = 0; $.prop('sash').state = 'shut' }
      if (s.t > 16 && $.near(260) && $.once('clue') && !s.again)
        $.say('vesper', $.member('keys') ? 'You’ve a man there with bellows. I can see him. I’m not blind.' : 'If you ever meet an accordion, dear, bring it round.')
      if (!$.near(640)) $.to('idle')
    }
  },
  hit(s, $) {
    if (s.phase !== 'play' || !$.near(230) || s.data.slam) return
    $.prop('sash').state = 'slam'
    s.data.slam = s.t + 5
    if ($.once('drums')) $.say('vesper', 'I said. I did say.')
  },
  power(s, $, kind) {
    if (s.phase !== 'play' || !$.near(330)) return
    if (kind === s.data.want) {
      $.finish('open')
      $.say('vesper', s.again ? 'There it is. I’ll put the kettle on for the whole street.' : 'Forty years, and you still play it too slow. Lovely.', {now: true})
      if (!s.again) $.say('vesper', 'There’s a man at the Salt Pans with a fishing rod. Tell him it’s late.')
      return
    }
    $.say('vesper', wrong[kind], {now: true})
    if (++s.data.misses < 2) return
    $.finish('neighbour')
    $.say('ott', 'I’ll have it! Whatever it is! I’m coming down!')
    $.say('vesper', 'Take him. And tell the man with the fishing rod he’s late.')
  },
  after(s, $, how, fresh) {
    const open = how === 'open'
    $.prop(open ? 'sash' : 'sash2').state = 'open'
    $.who(open ? 'vesper' : 'ott').pose = 'lean'
    if (!open) $.who('ott').pose = 'gone'
    if (!fresh) return
    if (open) $.wake(360)
    else $.follow('neighbour', 'Mr. Ott')
  },
  prompt: (s, $) => s.phase === 'after' && s.outcome === 'open' && $.near(120) ? 'Call up to Mrs. Vesper' : null,
  call(s, $) {
    $.page('vesper', $.flags['moon-dance'] ? 'He stood on my foot twice. I’ve never been happier with a foot.' :
      $.seen('fisher') ? 'You’ve seen him? Is he still in that awful hat? Good.' : 'He promised me the moon. I said Tuesday would be fine.', [['bye', 'Good night, Mrs. Vesper']], () => $.shut())
  }
}

const registrar = {
  id: 'registrar', title: 'Off Duty', hook: 'Somebody is humming at the end of Copper Bridge',
  open: g => g.p.counts.sets > 0 && g.p.members.includes('brass'),
  urgent: (s, $) => $.flags.licence === 'stamped',
  outcomes: {
    duet: {xp: 70, seal: 1, marks: 0, says: 'For one night he isn’t looking.'},
    slip: {xp: 40, marks: 6, says: 'He studied the river very hard until you had gone.'},
    bearer: {xp: 120, seal: 2, marks: 0, says: 'Good evening, Mr. Bearer. All of you.'}
  },
  setup(s, $) {
    s.data = {good: 0, side: 0}
    $.person('registrar', 'registrar', -262, 872, {name: 'Registrar Ledger', dx: -1, dy: 0, pose: 'hum', stride: 0})
    $.thing('lantern', 'lantern', -250, 896, 0, 'lit')
  },
  tick(s, $) {
    const him = $.who('registrar')
    s.data.licence = $.flags.licence === 'stamped'
    if (s.phase === 'after') {
      if (s.data.licence && $.near(260) && $.once('paper')) $.say('registrar', 'You have a paper. I can always hear a paper.')
      return
    }
    const y = $.lead.y, x = $.lead.x, near = Math.abs(x + 235) < 130
    if (s.phase === 'idle' && $.near(300)) {
      $.to('play')
      s.data.side = y > 800 ? 1 : -1
      if (!s.data.licence) $.say('registrar', s.again ? '♪ Hm hm hmm, hm. ♪ You again. I was clearing my throat.' : '♪ Hm hm hmm, hm hm. ♪')
    }
    if (s.data.licence && $.near(260) && $.once('paper')) $.say('registrar', 'You have a paper. I can always hear a paper.')
    if (s.phase === 'play' || s.phase === 'duet') {
      if ($.near(170)) $.face(him)
      if (!$.near(620)) return $.to('idle')
    }
    // Walk by without a word or a drumbeat, and he returns the favour.
    if (s.phase === 'play' && near && !s.data.noise && !s.data.spoke && !s.data.licence && (s.data.side > 0 ? y < 700 : y > 1010)) {
      him.dx = -1; him.dy = 0
      $.finish('slip')
      $.say('registrar', 'What a very interesting river.', {now: true})
    }
  },
  hit(s, $, quality) {
    if (!['play', 'duet'].includes(s.phase) || !$.near(240)) return
    s.data.noise = true
    if (s.phase !== 'duet') {
      if ($.once('hush')) $.say('registrar', 'I am off duty. Please do not make me hear that officially.')
      return
    }
    if (quality === 'off') return
    s.cue = {pattern: [0, 1, 2, 3], got: ++s.data.good, need: 8, mine: true}
    if (s.data.good === 4) $.say('registrar', '♪ Hm hm hmm— ♪ Stop that. No. Do the second half.')
    if (s.data.good >= 8) {
      $.finish('duet')
      $.game.p.amnesty = Math.min(3, $.game.p.amnesty + 1)
      $.say('registrar', 'Tomorrow the board may say what it likes. I shall be looking at this river.', {now: true})
    }
  },
  prompt: (s, $) => !$.near(130) || s.phase === 'duet' ? null : s.data.licence ? 'Show him the licence' :
    s.phase === 'after' ? 'Talk to Ledger' : 'Say good evening',
  call(s, $) {
    s.data.spoke = true
    if (s.data.licence) return licence(s, $)
    if (s.phase === 'after') return $.page('registrar', s.outcome === 'bearer' ? 'Form closed. I find I have a free evening. It is quite large.' :
      'I was good, you know. There were medals. Small ones.', [['bye', 'Good night']], () => $.shut(), {freeText: true})
    const pages = [['drum', 'Drum along, softly'], ['ask', 'What’s that tune?'], ['bye', 'Leave him to it']]
    $.page('registrar', 'I am off duty. This is a bridge. Humming is not an offence.', pages, id => {
      if (id === 'ask') return $.page('registrar', 'The Low C Waltz. There was a hall. I was quite good. Then I was quite busy.',
        [['drum', 'Drum the waltz for him'], ['bye', 'Leave him to it']], next => next === 'drum' ? begin(s, $) : $.shut(), {freeText: true})
      if (id === 'drum') return begin(s, $)
      $.shut()
    }, {freeText: true})
  },
  rest(s, $) {
    $.prop('lantern').state = 'down'
    $.who('registrar').pose = 'listen'
    if (s.phase !== 'after' && !s.data.licence) $.finish('duet')
  },
  after(s, $, how) {
    $.who('registrar').pose = how === 'slip' ? 'river' : how === 'bearer' ? 'dance' : 'listen'
    if (how !== 'slip') $.prop('lantern').state = 'down'
  }
}
function begin(s, $) {
  $.shut()
  $.to('duet')
  $.who('registrar').pose = 'hum'
  s.cue = {pattern: [0, 1, 2, 3], got: 0, need: 8, mine: true}
}
function licence(s, $) {
  $.page('registrar', 'Stamped. Signed. And the name is “Bearer”. Which of you is Bearer?', [['all', 'Ask the parade']], () => {
    $.shut()
    $.flags.licence = 'shown'
    $.reopen()
    $.finish('bearer')
    $.game.p.amnesty = 3
    $.game.say('crowd', 'I am! Me! That’s me! My mother was a Bearer!', {name: 'Everybody', now: true})
    $.say('registrar', 'I see. Good evening, Mr. Bearer. All of you.')
  })
}

export const lowMoon = [baker, cat, window3, registrar]
