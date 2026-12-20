// A reason to go back. Each line is for an ending this player has not seen yet.
const has = kind => g => g.p.members.includes(kind)
export const hints = {
  baker: {rise: ['Keep time with Odile and see what rises'], flat: ['Odile has never seen a loaf rushed. Rush one']},
  cat: {
    purr: ['Admiral might come down if nobody drummed at him'], chase: ['Admiral has never been annoyed by a whole band'],
    bounce: ['Kai keeps looking at those awnings', has('bass')]
  },
  window: {open: ['Somebody should play Mrs. Vesper the right thing', has('keys')], neighbour: ['Mr. Ott would like the wrong tune, please', has('brass')]},
  registrar: {duet: ['Ledger is humming again, and he’s nearly in time'], slip: ['Let Ledger have his evening. Walk by without a word']},
  lamplighter: {dream: ['Wendell’s asleep on the ladder again. Slippers'], crash: ['Nobody has ever drummed under Wendell. Probably wise']},
  laundry: {flags: ['The sheets come loose if you run at them'], tangle: ['You could just walk through the Mayor’s washing']},
  rope: {skip: ['The Twine sisters think you’ve eight jumps in you'], bow: ['Miss the rope on purpose and see what the sisters do']},
  mayor: {home: ['Drum the Mayor gently back to his own front door'], woken: ['Somebody ought to wake the Mayor. With a trumpet, say']},
  ferrymen: {
    truce: ['Bo is waiting for somebody to say something kind'], shanty: ['Bo and Pip shout in rhythm. Somebody should tell them'],
    louder: ['Tell Bo exactly what Pip said. Exactly']
  },
  statue: {caught: ['Stare at the Admiral until something gives'], behind: ['Turn your back on the Admiral and keep walking']},
  boats: {win: ['Nil says nobody can beat the electricity bill'], lose: ['Let Nil win one. She’ll be unbearable']},
  fisher: {catch: ['Stand very still with Mr. Anselm'], ripple: ['Drum on the bank and see what the moon does']},
  tram: {thump: ['Number nine needs stopping by something heavy. Kai has ideas', has('bass')], chase: ['Number nine might stop by herself if you look sad enough']},
  suitcase: {open: ['Answer the knocking until it opens by itself'], porter: ['Ask Lil whether the hatbox is actually locked']},
  chess: {swap: ['Ask the chess players to change chairs'], blitz: ['Make the chess players move on the beat'], rain: ['Remind the chess players that it’s raining']},
  dyer: {
    red: ['Maudie’s red vat wants a drum'], gold: ['Maudie’s gold vat wants a trumpet', has('brass')],
    violet: ['Maudie’s violet vat wants an accordion', has('keys')], teal: ['Nobody has tried a bass on Maudie’s fourth vat', has('bass')]
  }
}
