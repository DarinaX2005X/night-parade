// Every wearable the cast can draw. The game builds its catalogue from this
// list, so an id here is an id everywhere. `how` is the intended way to get it.
// The first entry of a slot (and of each musician) is what they start in.
export const outfits = [
  // Mara
  {id:'mara-ferry', slot:'mara', kind:'drum', name:'Ferry Shift', how:'free',
    line:'The jacket she works in. She sewed the gold on herself.'},
  {id:'mara-pyjama', slot:'mara', kind:'drum', name:'Straight from Bed', how:'free',
    line:'Some nights you hear a beat and forget to get dressed.'},
  {id:'mara-oilskin', slot:'mara', kind:'drum', name:'Rain Shift', how:'achievement',
    line:'Every drop that hits this coat lands on the beat.'},
  {id:'mara-baker', slot:'mara', kind:'drum', name:'Flour and Brass', how:'achievement',
    line:'The baker lent it. He wants it back clean, which is funny.'},
  {id:'mara-tram', slot:'mara', kind:'drum', name:'Last Tram', how:'rank',
    line:'Hold tight, please. This one does not stop until morning.'},
  {id:'mara-lamplighter', slot:'mara', kind:'drum', name:'Wick and Ladder', how:'achievement',
    line:'The hat is lit. Mind the awnings.'},
  {id:'mara-rigger', slot:'mara', kind:'drum', name:'Ropewalk Rigger', how:'rank',
    line:'Rolled sleeves, good knots and nowhere to be until six.'},
  {id:'mara-tails', slot:'mara', kind:'drum', name:'Curtain Call', how:'rank',
    line:'For the night the Moon Shell finally puts your name on the board.'},
  {id:'mara-skylight', slot:'mara', kind:'drum', name:'Glass Hill', how:'achievement',
    line:'Cut from the old skylight. Stand near a lamp and look at the pavement.'},
  {id:'mara-copper-moon', slot:'mara', kind:'drum', name:'Copper Moon', how:'sealed',
    line:'The moon came down for one night and asked for a drummer.'},
  {id:'mara-admiral', slot:'mara', kind:'drum', name:'Admiral of the Last Ferry', how:'sealed',
    line:'She has one boat, no navy and the best hat in the harbour.'},
  {id:'mara-firebird', slot:'mara', kind:'drum', name:'Firebird', how:'sealed',
    line:'Forty feathers, all of them louder than the Registrar would like.'},
  {id:'mara-deep-water', slot:'mara', kind:'drum', name:'Deep Water', how:'sealed',
    line:'Brought up from under Copper Bridge, still shining.'},

  // Kai
  {id:'kai-crane', slot:'band', kind:'bass', name:'Night Crane', how:'free',
    line:'Long coat, flat hat, and he will not explain the glasses.'},
  {id:'kai-gala', slot:'band', kind:'bass', name:'Crane Gala', how:'bond',
    line:'The canvas sling from the number four crane, pressed for the occasion.'},
  {id:'kai-velvet', slot:'band', kind:'bass', name:'Low Notes', how:'bond',
    line:'A velvet suit the colour of two in the morning.'},
  {id:'kai-pilot', slot:'band', kind:'bass', name:'Harbour Pilot', how:'bond',
    line:'He brought a liner in once, in fog, humming.'},

  // Inez
  {id:'inez-bell', slot:'band', kind:'brass', name:'Last Shift', how:'free',
    line:'Sleeves wide enough to breathe in.'},
  {id:'inez-storm', slot:'band', kind:'brass', name:'Rain Call', how:'bond',
    line:'A storm cape that opens every time she lifts the horn.'},
  {id:'inez-sunburst', slot:'band', kind:'brass', name:'One Long Breath', how:'bond',
    line:'The collar is the sun coming up. She plays it early.'},
  {id:'inez-flight', slot:'band', kind:'brass', name:'High Window', how:'bond',
    line:'For playing to the people on the top floor.'},

  // Sol
  {id:'sol-pleats', slot:'band', kind:'keys', name:'Sailcloth', how:'free',
    line:'He repaired this one out of seven others.'},
  {id:'sol-loft', slot:'band', kind:'keys', name:'Sail Loft', how:'bond',
    line:'The train opens and closes with the bellows.'},
  {id:'sol-waltz', slot:'band', kind:'keys', name:'Old Waltz', how:'bond',
    line:'He wore it once, for a dance he still talks about.'},
  {id:'sol-cardigan', slot:'band', kind:'keys', name:'Quay Cardigan', how:'bond',
    line:'Knitted by three sisters who disagreed about the colour.'},

  // Drum shells
  {id:'drum-moon', slot:'drum', name:'Moon Drum', how:'free',
    line:'Borrowed from the ferry office. Nobody has asked for it back.'},
  {id:'drum-windows', slot:'drum', name:'Four Lit Windows', how:'free',
    line:'The ferry at night, seen from the quay.'},
  {id:'drum-barrel', slot:'drum', name:'Herring Barrel', how:'achievement',
    line:'It smells of the job, and it booms.'},
  {id:'drum-field', slot:'drum', name:'Long Field Drum', how:'rank',
    line:'Deep, roped and heard two streets away.'},
  {id:'drum-clock', slot:'drum', name:'Station Clock', how:'achievement',
    line:'The hands only move when you keep time.'},
  {id:'drum-tub', slot:'drum', name:'Copper Wash Tub', how:'achievement',
    line:'Monday laundry, Saturday drum.'},
  {id:'drum-lantern', slot:'drum', name:'Lantern Drum', how:'rank',
    line:'Paper sides and a lamp inside. It glows when you hit it.'},
  {id:'drum-tide', slot:'drum', name:'Tide Shell', how:'achievement',
    line:'Scalloped like the Moon Shell, and nearly as loud.'},

  // What the crowd carries
  {id:'lantern-paper', slot:'lantern', name:'Paper Globe', how:'free',
    line:'Round, warm and cheap at the corner shop.'},
  {id:'lantern-tin', slot:'lantern', name:'Watchman’s Tin', how:'rank',
    line:'Punched tin. It throws little stars on the wall.'},
  {id:'lantern-moon', slot:'lantern', name:'Crescent', how:'achievement',
    line:'Everyone gets their own moon.'},
  {id:'lantern-boat', slot:'lantern', name:'Paper Boat', how:'achievement',
    line:'From the race on the canal. Yours came second.'},
  {id:'lantern-fish', slot:'lantern', name:'Night Herring', how:'rank',
    line:'It swims if you walk in time.'}
]

export const starters = {
  drum:'mara-ferry', bass:'kai-crane', brass:'inez-bell', keys:'sol-pleats',
  shell:'drum-moon', lantern:'lantern-paper'
}
export const outfit = id => outfits.find(o => o.id === id) ?? null
