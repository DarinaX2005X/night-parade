// Everything a player can earn, wear or be called. No rules live here.
// Item ids are shared with the cast, the world, the wardrobe and the server.

import {outfits, starters} from '../cast/outfits.mjs'

export const slots = ['mara', 'band', 'drum', 'ring', 'lantern']

// Where each earned thing comes from. The cast draws the clothes, drums and
// lanterns and says how they should be won; the game says by what exactly.
const needs = {
  'mara-oilskin': 'wet-feet', 'mara-baker': 'warm-rolls', 'mara-lamplighter': 'lamp-count',
  'mara-skylight': 'hill-star', 'mara-rigger': 3, 'mara-tram': 9, 'mara-tails': 20,
  'kai-gala': 'bass:3', 'kai-velvet': 'bass:4', 'kai-pilot': 'bass:5',
  'inez-storm': 'brass:3', 'inez-sunburst': 'brass:4', 'inez-flight': 'brass:5',
  'sol-loft': 'keys:3', 'sol-waltz': 'keys:4', 'sol-cardigan': 'keys:5',
  'drum-barrel': 'same-boat', 'drum-clock': 'metronome', 'drum-tub': 'clean-sheets',
  'drum-tide': 'seven-stages', 'drum-field': 5, 'drum-lantern': 11,
  'lantern-tin': 7, 'lantern-fish': 15, 'lantern-moon': 'moon-as-promised', 'lantern-boat': 'paper-fleet'
}

// The light a hit throws down the street.
const rings = [
  {id: 'ring-gold', name: 'Lamp Gold', how: 'free', blurb: 'The colour of a window that has just been opened.'},
  {id: 'ring-tide', name: 'Tide', how: 'rank', need: 4, blurb: 'Rolls out flat and comes back with foam on it.'},
  {id: 'ring-petal', name: 'Petals', how: 'rank', need: 12, blurb: 'Every hit shakes a tree that is not there.'},
  {id: 'ring-coral', name: 'Dyer’s Coral', how: 'achievement', need: 'true-colours', blurb: 'Maudie’s best red. It stains the fog.'},
  {id: 'ring-steam', name: 'Steam', how: 'achievement', need: 'nine-stops-late', blurb: 'One short whistle, then everyone gets off.'},
  {id: 'ring-wax', name: 'Wax Seal', how: 'achievement', need: 'nobodys-licence', blurb: 'Stamped, signed and impossible to read.'},
  {id: 'ring-thunder', name: 'Thunder', how: 'achievement', need: 'long-roar', blurb: 'For people who were told to keep it down.'},
  {id: 'ring-dawn', name: 'First Light', how: 'achievement', need: 'whole-city', blurb: 'What seven districts look like with the lights on.'}
]

// how: free · rank · achievement · bond · sealed. Nothing here changes a rule.
export const items = [
  ...outfits.map(o => ({
    id: o.id, slot: o.slot, kind: o.kind ?? null, name: o.name, how: o.how,
    need: needs[o.id] ?? null, blurb: o.line
  })),
  ...rings.map(r => ({kind: null, need: null, ...r, slot: 'ring'}))
]

export const itemById = new Map(items.map(i => [i.id, i]))
// The band is dressed one musician at a time, so `equipped` has a place each.
export const defaults = {
  mara: starters.drum, bass: starters.bass, brass: starters.brass, keys: starters.keys,
  drum: starters.shell, lantern: starters.lantern, ring: 'ring-gold'
}
export const placeOf = item => item.slot === 'band' ? item.kind : item.slot

// Twenty ranks. xp is the running total that earns the rank.
// Each gives one thing you can name: a thing to wear, a seal, a longer crowd.
export const ranks = [
  {rank: 1, name: 'Somebody with a Drum', xp: 0, reward: {}, gives: 'One borrowed hour'},
  {rank: 2, name: 'Window Tapper', xp: 80, reward: {seal: 1}, gives: 'A wax seal'},
  {rank: 3, name: 'Lane Walker', xp: 220, reward: {item: 'mara-rigger'}, gives: 'Ropewalk Rigger outfit'},
  {rank: 4, name: 'Shutter Rattler', xp: 420, reward: {item: 'ring-tide', crowd: 6}, gives: 'Tide rings and six more people in step'},
  {rank: 5, name: 'Corner Caller', xp: 700, reward: {item: 'drum-field'}, gives: 'Long Field Drum'},
  {rank: 6, name: 'Market Regular', xp: 1050, reward: {seal: 1, marks: 10, crowd: 6}, gives: 'A wax seal, 10 marks and a longer parade'},
  {rank: 7, name: 'Bridge Crosser', xp: 1500, reward: {item: 'lantern-tin'}, gives: 'Watchman’s Tin lanterns'},
  {rank: 8, name: 'Night Conductor', xp: 2050, reward: {marks: 20, crowd: 6}, gives: '20 marks and a longer parade'},
  {rank: 9, name: 'Tram Stopper', xp: 2700, reward: {item: 'mara-tram'}, gives: 'Last Tram outfit'},
  {rank: 10, name: 'Talk of the Quay', xp: 3450, reward: {seal: 2, crowd: 6}, gives: 'Two wax seals and a longer parade'},
  {rank: 11, name: 'Keeper of the Second Beat', xp: 4300, reward: {item: 'drum-lantern'}, gives: 'Lantern Drum'},
  {rank: 12, name: 'Tree Shaker', xp: 5250, reward: {item: 'ring-petal'}, gives: 'Petal rings'},
  {rank: 13, name: 'Known at the Pans', xp: 6300, reward: {seal: 2, crowd: 6}, gives: 'Two wax seals and a longer parade'},
  {rank: 14, name: 'Ringer of Seven Bells', xp: 7450, reward: {marks: 40}, gives: '40 marks'},
  {rank: 15, name: 'Half the Harbor’s Cousin', xp: 8700, reward: {item: 'lantern-fish'}, gives: 'Night Herring lanterns'},
  {rank: 16, name: 'The One They Wait Up For', xp: 10100, reward: {seal: 3, crowd: 6}, gives: 'Three wax seals and a longer parade'},
  {rank: 17, name: 'Unlicensed Institution', xp: 11600, reward: {marks: 60}, gives: '60 marks'},
  {rank: 18, name: 'Moon’s Understudy', xp: 13300, reward: {seal: 3, crowd: 6}, gives: 'Three wax seals and a longer parade'},
  {rank: 19, name: 'Last Off the Ferry', xp: 15200, reward: {marks: 100}, gives: '100 marks'},
  {rank: 20, name: 'Grand Marshal of Bellwater', xp: 17500, reward: {item: 'mara-tails', crowd: 6}, gives: 'Curtain Call outfit and room for ninety'}
]

// metric names a counter in the profile, goal is when it lands.
export const achievements = [
  {id: 'first-light', name: 'Who’s That?', blurb: 'Wake your first window.', metric: 'woken', goal: 1},
  {id: 'full-street', name: 'Sorry About the Noise', blurb: 'Wake 100 homes.', metric: 'woken', goal: 100, marks: 10},
  {id: 'half-city', name: 'Nobody Is Sorry Now', blurb: 'Wake 400 homes.', metric: 'woken', goal: 400, seal: 1},
  {id: 'in-the-pocket', name: 'In the Pocket', blurb: 'Land 16 hits in a row.', metric: 'bestCombo', goal: 16},
  {id: 'metronome', name: 'Better Than the Clock', blurb: 'Land 96 hits in a row.', metric: 'bestCombo', goal: 96, item: 'drum-clock'},
  {id: 'thunder', name: 'Roar', blurb: 'Fill the groove to Roar.', metric: 'roars', goal: 1},
  {id: 'long-roar', name: 'They Heard It in the Pans', blurb: 'Hold Roar for 16 bars, all told.', metric: 'roarBars', goal: 16, item: 'ring-thunder'},
  {id: 'hundred-perfect', name: 'Dead Centre', blurb: 'Land 100 perfect hits.', metric: 'perfect', goal: 100, marks: 10},
  {id: 'thousand-perfect', name: 'The Dent Is Getting Deeper', blurb: 'Land 1000 perfect hits.', metric: 'perfect', goal: 1000, seal: 2},
  {id: 'the-trio', name: 'Four Is a Parade', blurb: 'Win over Kai, Inez and Sol.', metric: 'members', goal: 3, seal: 1},
  {id: 'first-set', name: 'Is This Thing On', blurb: 'Play your first stage.', metric: 'sets', goal: 1},
  {id: 'open-book', name: 'Open Book', blurb: 'Play 5 sets paid in chalk.', metric: 'chalkSets', goal: 5, marks: 20},
  {id: 'nobodys-business', name: 'Nobody’s Business', blurb: 'Play 5 sets paid under seal.', metric: 'sealedSets', goal: 5, marks: 15},
  {id: 'clean-getaway', name: 'Through the Side Street', blurb: 'Play a chalked set without being written up.', metric: 'slipped', goal: 1, marks: 10},
  {id: 'dance-with-the-law', name: 'Dancing on Duty', blurb: 'Make clerks waltz 5 times.', metric: 'clerkWaltz', goal: 5, marks: 10},
  {id: 'frequent-offender', name: 'Frequent Offender', blurb: 'Get written up 3 times. Keep the receipts.', metric: 'caught', goal: 3, marks: 15},
  {id: 'copper-march', name: 'In Step', blurb: 'Take 20 people over Copper Bridge in one piece.', metric: 'copperCrowd', goal: 20, marks: 10},
  {id: 'wet-feet', name: 'Wet Feet', blurb: 'Go through Copper Bridge the other way. Down.', metric: 'bridgeFalls', goal: 1, item: 'mara-oilskin'},
  {id: 'thirty-behind', name: 'Is Everyone Behind Us?', blurb: 'Lead 30 people at once.', metric: 'bestCrowd', goal: 30, marks: 10},
  {id: 'sixty-behind', name: 'Everyone Is Behind Us', blurb: 'Lead 60 people at once.', metric: 'bestCrowd', goal: 60, marks: 20},
  {id: 'seven-stages', name: 'All Seven', blurb: 'Play every stage in Bellwater.', metric: 'venues', goal: 7, item: 'drum-tide'},
  {id: 'street-reader', name: 'Nosy', blurb: 'See 8 street scenes through.', metric: 'scenes', goal: 8, marks: 25},
  {id: 'both-ways', name: 'The Other Ending', blurb: 'See 5 scenes end a second way.', metric: 'secondEndings', goal: 5, seal: 1},
  {id: 'every-corner', name: 'Every Corner', blurb: 'See every street scene in Bellwater.', metric: 'scenes', goal: 16, seal: 2},
  {id: 'old-friends', name: 'Old Friends', blurb: 'Reach bond 5 with one musician.', metric: 'topBond', goal: 5, marks: 20},
  {id: 'good-neighbour', name: 'Anything Else, Madam', blurb: 'Do 10 favours for people in windows.', metric: 'favours', goal: 10, marks: 15},
  {id: 'lamp-count', name: 'Wendell Can Sleep In', blurb: 'Light 150 street lamps.', metric: 'lamps', goal: 150, item: 'mara-lamplighter'},
  {id: 'warm-rolls', name: 'Warm Rolls', blurb: 'Finish Odile’s delivery round.', metric: 'chain:rolls', goal: 1, item: 'mara-baker'},
  {id: 'moon-as-promised', name: 'The Moon, as Promised', blurb: 'Get Mr. Anselm and Mrs. Vesper to one dance.', metric: 'chain:moon', goal: 1, item: 'lantern-moon'},
  {id: 'nobodys-licence', name: 'A Licence for Nobody', blurb: 'Get the parade a licence with no name on it.', metric: 'chain:licence', goal: 1, item: 'ring-wax'},
  {id: 'clean-sheets', name: 'Clean Sheets', blurb: 'Turn a washing line into a flag.', metric: 'chain:sheets', goal: 1, item: 'drum-tub'},
  {id: 'nine-stops-late', name: 'Nine Stops Late', blurb: 'Get Bruno out of the suitcase and to work.', metric: 'chain:late', goal: 1, item: 'ring-steam'},
  {id: 'same-boat', name: 'Same Boat', blurb: 'Settle things between Bo and Pip.', metric: 'scene:ferrymen', goal: 1, item: 'drum-barrel'},
  {id: 'paper-fleet', name: 'Paper Fleet', blurb: 'Race Nil’s boats down the canal.', metric: 'scene:boats', goal: 1, item: 'lantern-boat'},
  {id: 'hill-star', name: 'Light on the Hill', blurb: 'Earn a star on Glass Hill.', metric: 'star:glass', goal: 1, item: 'mara-skylight'},
  {id: 'true-colours', name: 'True Colours', blurb: 'Mix a colour with Maudie.', metric: 'scene:dyer', goal: 1, item: 'ring-coral'},
  {id: 'whole-city', name: 'Good Morning, Bellwater', blurb: 'Earn a star in all seven districts.', metric: 'starred', goal: 7, item: 'ring-dawn'}
]

export const bondLevels = [0, 30, 80, 160, 280]
export const bondGives = {
  1: 'Walks with you',
  2: 'Tells you a story',
  3: 'A solo that reaches further, and a new outfit',
  4: 'The rest of the story, and another outfit',
  5: 'The outfit they were saving'
}

// What marks can buy. A thing on this list always does something you can see.
export const prices = {seal: 10, dressing: 12, gift: 12, lamps: 60}
export const gifts = {
  bass: {name: 'a block of good rosin', who: 'Kai'},
  brass: {name: 'a jar of honey drops', who: 'Inez'},
  keys: {name: 'a tin of beeswax', who: 'Sol'}
}

export const tiers = ['Tap', 'Strut', 'Swing', 'Roar']
export const starsAt = [.4, .75, 1]
