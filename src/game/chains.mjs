// Longer stories told across several corners. Each step is something a person
// asked for, and the last one always changes how a street looks or sounds.
import {districts} from '../districts.mjs'
import {places} from './people.mjs'
import {spots} from './scenes/spots.mjs'

const venue = id => districts.find(d => d.id === id)
const seen = id => g => !!g.p.scenes[id]?.outcomes.length
const member = k => g => g.p.members.includes(k)
const scene = id => g => g.scenes?.goal(id) ?? spots[id]
const always = () => true

export const chains = [
  {
    id: 'band', title: 'Four for a Parade', blurb: 'A drum on its own is a complaint.', open: always,
    reward: {xp: 60, marks: 10},
    steps: [
      {text: 'Find Kai in Wick Lane', why: 'He has a double bass and an hour.', where: () => places.bass, done: member('bass')},
      {text: 'Find Inez by Copper Bridge', why: 'She has a trumpet and a grudge.', where: () => places.brass, done: member('brass')},
      {text: 'Get Sol’s button back', why: 'A white cat in the east square has it.', where: scene('cat'), done: g => g.p.flags.button === true || member('keys')(g)},
      {text: 'Take the button to Sol', why: 'He’s waiting by Lantern Quay with one finger in the hole.', where: () => places.keys, done: member('keys')},
      {text: 'Play the Moon Shell', why: 'All four of you, on one stage.', where: () => venue('moon'), done: g => g.p.played.moon > 0 && g.p.members.length === 3}
    ]
  },
  {
    id: 'rolls', title: 'Odile’s Round', blurb: 'Forty warm rolls and nobody awake to eat them.', open: seen('baker'),
    reward: {xp: 100, marks: 10},
    steps: [
      {text: 'Bake with Odile', why: 'She kneads in time.', where: scene('baker'), done: seen('baker')},
      {text: 'Take rolls to Bo and Pip', why: 'Two ferrymen at Chain Rail, and one sandwich between them.', where: scene('ferrymen'), done: seen('ferrymen')},
      {text: 'Bring Nil the empty bag', why: 'She’s racing boats at the Salt Pans and she’s out of paper.', where: scene('boats'), done: seen('boats')}
    ]
  },
  {
    id: 'moon', title: 'The Moon, as Promised', blurb: 'Forty years late is still a delivery.', open: g => seen('window')(g) || seen('fisher')(g),
    reward: {xp: 120, seal: 1},
    steps: [
      {text: 'Find the right tune for Mrs. Vesper', why: 'Third floor, off Wick Lane. Not drums, she says.', where: scene('window'), done: seen('window')},
      {text: 'Find the man fishing for the moon', why: 'He sits out on the Dry Rim at the Salt Pans.', where: scene('fisher'), done: seen('fisher')},
      {text: 'Play Chain Pier for the two of them', why: 'She’s bringing the shoes. He’s bringing the moon.', where: () => venue('ferry'), done: g => g.p.flags['moon-dance'] === true}
    ]
  },
  {
    id: 'licence', title: 'A Licence for Nobody', blurb: 'There’s a form for everything, if you ask in your sleep.', open: seen('registrar'),
    reward: {xp: 140, seal: 2},
    steps: [
      {text: 'Meet Ledger on the bridge', why: 'He comes out alone, when he thinks nobody’s listening.', where: scene('registrar'), done: seen('registrar')},
      {text: 'Walk the Mayor home', why: 'He sleepwalks along Hawser Row with his stamp in his pocket.', where: scene('mayor'), done: seen('mayor')},
      {text: 'Show Ledger the licence', why: 'It’s stamped. The name is blank. Back to Copper Bridge.', where: scene('registrar'), done: g => g.p.flags.licence === 'shown'}
    ]
  },
  {
    id: 'sheets', title: 'Clean Sheets', blurb: 'A parade should have a flag. The laundry has eleven.', open: g => seen('laundry')(g) || seen('dyer')(g),
    reward: {xp: 100, marks: 15},
    steps: [
      {text: 'Run the washing lines', why: 'The steam laundry hangs everything on Boiler Ramp.', where: scene('laundry'), done: seen('laundry')},
      {text: 'Dye a sheet with Maudie', why: 'Her vats are in the Dye Gallery at Rainmarket.', where: scene('dyer'), done: seen('dyer')},
      {text: 'Hoist it at the Ropewalk', why: 'The Twine sisters can get anything up a pole.', where: scene('rope'), done: seen('rope')}
    ]
  },
  {
    id: 'late', title: 'Nine Stops Late', blurb: 'One suitcase has been knocking since Tuesday.', open: g => seen('tram')(g) || seen('suitcase')(g),
    reward: {xp: 110, seal: 1},
    steps: [
      {text: 'Stop the night tram', why: 'Number nine goes down Clock Street and stops for nobody.', where: scene('tram'), done: seen('tram')},
      {text: 'Answer the knocking suitcase', why: 'Lost luggage, Baggage Hall. It knocks back.', where: scene('suitcase'), done: seen('suitcase')},
      {text: 'Get Bruno to work', why: 'He’s a statue at Ferry End, and his understudy has been up there since Tuesday.', where: scene('statue'), done: seen('statue')}
    ]
  }
]
