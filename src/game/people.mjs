// The three musicians, and what they say. Each wants something tonight.
import {gifts, prices} from './catalog.mjs'

export const names = {drum: 'Mara', bass: 'Kai', brass: 'Inez', keys: 'Sol'}
export const places = {
  bass: {x: 0, y: 1370}, brass: {x: -235, y: 975}, keys: {x: 430, y: 1060}
}

export const people = {
  bass: {
    meet: ['One hour till the crane starts up. Give me four steady hits.', 'Then I’ll know if you’re walking or falling.'],
    asks: {listen: 'Four steady hits. Listen.', plain: 'Or you could just come with us'},
    joins: 'That’ll hold. Mind the tuning pegs on corners.',
    plain: 'Fine. You’re carrying the stool.',
    almost: 'Again. I’ve got till the crane.',
    greet: ['Still behind you. It’s where the bass goes.', 'Street’s quieter ahead. That’s a compliment or a warning.',
      'My mother thinks I’m at the crane.', 'Somebody back there is wearing two left slippers.'],
    warm: ['You’ve got good time. I don’t say it. I’ve now said it.', 'Crane’s starting without me. First time in six years.'],
    crossing: 'Copper groans at a dozen people. I knock, they march, it holds.',
    stories: {
      2: ['You learn weight on a crane. One knock, the chain’s tight.', 'Two knocks, the load’s free. That’s my whole bass line.',
        'Nobody’s ever danced to a crane. I checked.'],
      4: ['I played one show when I was nineteen. Walked off after the first song.', 'Went straight up the crane. It never asked me why.',
        'You didn’t either. I noticed that.']
    },
    thanks: 'Rosin. The good kind. Who told you?'
  },
  brass: {
    meet: ['The ferry whistle walked all over my solo. In front of people.', 'Tonight I want the first note of the first set. Mine.'],
    asks: {promise: 'You open. I promise.', plain: 'Come along, and we’ll see'},
    joins: 'Good. If anyone breathes before bar one, I’ll know who.',
    plain: '“We’ll see.” My mother says that. It means no.',
    greet: ['My lip is warm and my patience isn’t.', 'Somebody on the fourth floor is pretending to be asleep.',
      'I’m saving a note. No, you can’t have it yet.', 'You dropped your left hand on that last turn. Just saying.'],
    warm: ['You kept your word. People keep umbrellas longer.', 'Stand there a second. Good. That’s where the sound is.'],
    sore: ['I took a breath for that first note. Then somebody else played it.', 'You can still make it right. Ask me again.'],
    crossing: 'The quay. My cases don’t swim.',
    stories: {
      2: ['Nine years I whistled the night shift home from this bridge.', 'One winter a horn answered me, out on the water. Four notes.',
        'So I bought a trumpet. What would you have done?'],
      4: ['I never found out who it was. I leave them a gap, every set.', 'Third bar. It’s the one you keep filling.',
        'Don’t stop. I think I’d miss it now.']
    },
    thanks: 'Honey drops. You’ve been listening to my throat. That’s odd and kind.'
  },
  keys: {
    meet: ['I’d play, but I’m short a button. Low C. Big white cat took it.', 'He’s up on the awnings in the square. Would you ask him nicely?'],
    asks: {cat: 'Leave the cat to me', plain: 'Play without the low C'},
    plain: 'I did once. At a wedding. It’s still called The Incident, isn’t it?',
    joins: 'My button! Hold on. Yes. That’s the note. Where are we going?',
    greet: ['Did you leave the kettle on, or is that me?', 'That lady’s dressing gown is better than my coat, isn’t it?',
      'Leave a gap after the two and I’ll put something nice in it.', 'I told the sails I’d be back by six. They don’t mind.'],
    warm: ['Do you know you hum when you’re happy? No? Forget I said it.', 'I’ve patched sails for thirty years. You’re the first wind I’ve followed.'],
    crossing: 'Slow way round, by the water. Why would you hurry past a quay?',
    stories: {
      2: ['I danced with a man once, right through to morning. Terrible feet.', 'Have you ever just not minded?',
        'I wore the good suit. It still has his flower in the pocket.'],
      4: ['He took the six o’clock ferry. I held the rope for it.', 'Thirty years mending sails. You’d think I’d have let go slower.',
        'Play the waltz tonight, would you? Somebody on a ferry might hear it.']
    },
    thanks: 'Beeswax! Smell that. No, closer. Isn’t that a whole summer?'
  }
}

// When the line is down, or the player would rather not send one, the musicians
// still answer what was said. First match wins.
const answers = {
  bass: [
    [/\b(sorry|apolog)/i, 'You’re fine. Cranes swing back.'],
    [/\b(hello|hi|hey|evening)\b/i, 'Evening. You’re early or I’m late.'],
    [/\b(cat|admiral)\b/i, 'That cat owes me a sandwich.'],
    [/\b(registrar|ledger|clerk|licen[cs]e)/i, 'Ledger? He counts people. I count bars. Mine’s shorter.'],
    [/\b(scared|afraid|nervous)/i, 'Me too. Play slower. It looks like confidence.'],
    [/\b(crane|work|job|shift)\b/i, 'Crane can wait. It’s very good at standing still.'],
    [/\b(love|like|great|good|beautiful|best)\b/i, 'Careful. I’ll have to play well now.'],
    [/\b(moon|star|night|sky)\b/i, 'From the crane you can nearly polish it.'],
    [/\b(bridge|copper)\b/i, 'Keep them marching and it’ll hold. Probably.'],
    [/\?\s*$/, 'Ask me after the low part.'],
    [/./, 'Say it again with the drum.']
  ],
  brass: [
    [/\b(sorry|apolog)/i, 'Noted. Keep that voice for the next time, too.'],
    [/\b(hello|hi|hey|evening)\b/i, 'You’re flat. But hello.'],
    [/\b(cat|admiral)\b/i, 'He hit a high B last Tuesday. I was impressed and furious.'],
    [/\b(registrar|ledger|clerk|licen[cs]e)/i, 'Ledger hums when he thinks he’s alone. In tune. It’s infuriating.'],
    [/\b(scared|afraid|nervous)/i, 'Breathe in for four. Now you’re a trumpet player.'],
    [/\b(sol|accordion)\b/i, 'Sol answers me properly. One bar late, every time, on purpose.'],
    [/\b(love|like|great|good|beautiful|best)\b/i, 'Obviously. Go on, though.'],
    [/\b(moon|star|night|sky)\b/i, 'I aim for it. It hasn’t complained.'],
    [/\b(whistle|ferry|horn)\b/i, 'Don’t. That whistle and I are not speaking.'],
    [/\?\s*$/, 'Ask me on the second breath.'],
    [/./, 'Louder, and mean it.']
  ],
  keys: [
    [/\b(sorry|apolog)/i, 'Oh, that’s mended already. Did you not see the stitch?'],
    [/\b(hello|hi|hey|evening)\b/i, 'Hello, you. Have you eaten?'],
    [/\b(cat|admiral)\b/i, 'He’s not a thief, is he? He’s a collector.'],
    [/\b(registrar|ledger|clerk|licen[cs]e)/i, 'He was a lovely dancer, you know. Before the forms.'],
    [/\b(scared|afraid|nervous)/i, 'So are sails. Then the wind turns up, doesn’t it?'],
    [/\b(inez|trumpet|horn)\b/i, 'She finishes every sentence. I just do the sigh after it.'],
    [/\b(love|like|great|good|beautiful|best)\b/i, 'Stop it. No, don’t stop it.'],
    [/\b(moon|star|night|sky)\b/i, 'Needs a patch on the left side, don’t you think?'],
    [/\b(dance|waltz)\b/i, 'One two three. Everyone remembers it in the knees.'],
    [/\?\s*$/, 'What do you think? I’d go with that.'],
    [/./, 'Now say it like there’s a tune under it.']
  ],
  registrar: [
    [/\b(sorry|apolog)/i, 'Apologies are form eleven. I will pretend you filed it.'],
    [/\b(hum|song|tune|music|sing)/i, 'I was not humming. I was counting. With notes.'],
    [/\b(who|paid|pays|money|seal)/i, 'Somebody pays for it. I only want the name. It is a small box.'],
    [/\b(why|reason)\b/i, 'If it is not written down, who will know it happened?'],
    [/\b(join|come|walk|dance|drum)\b/i, 'I have a form to finish. It is quite long. Walk slowly.'],
    [/\b(lantern|light|down|off)\b/i, 'It is heavy, I grant you. Very well. One song.'],
    [/\b(thank|kind|nice|good)\b/i, 'There is no box for that. I shall write it in the margin.'],
    [/\?\s*$/, 'I ask the questions. It is on the badge.'],
    [/./, 'I see. And how is that spelled?']
  ]
}
const intents = [
  ['promise', /\b(open|opening|first note|first bar|promise|you start|solo)\b/i],
  ['invite', /\b(come|join|walk with|play with|with us|follow)\b/i],
  ['requestSol', /\b(sol|accordion)\b/i],
  ['rehearse', /\b(rehears|practi[cs]e|again|play|rhythm)\b/i],
  ['story', /\b(story|tell me|how did|why|remember|when you)\b/i],
  ['copper', /\b(copper|bridge|short way)\b/i],
  ['quay', /\b(quay|water|long way)\b/i],
  ['permit', /\b(please|let us|just (one|once)|tonight|permi|allow)\b/i],
  ['lantern', /\b(lantern|light|put (it|that) down|hum|song|tune|listen)\b/i]
]
export function localReply(kind, text, allowed) {
  const line = answers[kind].find(([test]) => test.test(text))[1]
  const action = intents.find(([id, test]) => allowed.includes(id) && test.test(text))?.[0] ?? 'pass'
  return {line, action}
}

export const giftLabel = kind => 'Give ' + gifts[kind].who + ' ' + gifts[kind].name + ' · ' + prices.gift + ' marks'

// Things people say on their way out of the front door.
export const sleepers = {
  any: ['Is it Saturday already?', 'I only came to complain. Is there room?', 'These are my good slippers.',
    'I’ve got work in four hours. Keep going.', 'My husband’s asleep. Don’t stop on his account.',
    'Is this the queue for something?', 'I thought that was my heart.', 'Left the bath running. It’ll keep.',
    'I know this one. I don’t know this one.', 'Who’s minding the baby? Oh. I’ve got him.',
    'I told them it wasn’t the pipes.', 'Turn it up. I’ve got neighbours to annoy.',
    'I was having the dullest dream.', 'Wait for me, I can only find one shoe.',
    'Nobody tell my boss. Oh, hello, boss.', 'I haven’t danced since the old tram.',
    'Is that soup? No. It’s a trumpet.', 'I brought the lamp. Nobody said bring a lamp. I brought it.'],
  moon: ['The whole lane’s up. Even the Pells.', 'I can see the Moon Shell from bed. Why am I ever in bed?'],
  glass: ['Mind the ferns, they bruise.', 'You can hear it up here with the skylights shut.'],
  rail: ['I thought you were the 2:10.', 'Nothing’s run on time tonight except that drum.'],
  ferry: ['I’ve held ropes for worse.', 'The gulls are up. They want a word.'],
  salt: ['Walk light, the crust’s thin.', 'Salt in the tea again. Well, I’m awake now.'],
  rain: ['Bring your own awning.', 'It’s not rain, it’s the laundry.'],
  rope: ['Don’t pull that. It’s holding up my shed.', 'Third floor, and I came down the rope.']
}
export const full = ['No room! Have this instead.', 'I’ll wave from up here. Catch.', 'Too many of you! Here, for the band.']
