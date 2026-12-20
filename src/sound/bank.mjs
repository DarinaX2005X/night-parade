// Every sound the game owns, with what to build first. The list is data, the
// building happens in workers so the street never waits for it.
import * as play from './instruments.mjs'
import {voice, gang} from './voices.mjs'
import {thing, air, crowdAir, room, grounds} from './things.mjs'
import {random, hash} from './dsp.mjs'

const makers = {...play, voice, gang, thing, air, crowdAir, room}
const full = 44100, mid = 32000, low = 24000
export const catalogue = []
// wave 0 is needed before the first beat, 1 before the first corner, 2 whenever.
const add = (id, wave, make, rate, seconds, spec = {}) => catalogue.push({id, wave, make, rate, seconds, spec})
const range = (from, to, step) => Array.from({length: Math.floor((to - from) / step) + 1}, (_, i) => from + i * step)

for (const quality of ['perfect', 'good', 'off']) for (let take = 0; take < 4; take++)
  add(`drum-${quality}-${take}`, 0, 'drum', full, quality === 'perfect' ? .62 : quality === 'good' ? .36 : .24, {quality, take})
add('shell', 0, 'shell', full, .95)
add('room', 0, 'room', full, .95)
for (const [name, seconds] of Object.entries({boom: .7, foot: .26, rim: .12, wood: .12, shaker: .12, ghost: .14, snare: .24, tomLow: .36, tomHigh: .28, tambourine: .2, steel: .5, crash: 1.5, ride: .5}))
  add(name, 0, 'percussion', full, seconds, {name})
for (const ground of Object.keys(grounds)) for (let take = 0; take < 3; take++)
  add(`step-${ground}-${take}`, ground === 'lane' || ground === 'market' ? 0 : 2, 'thing', mid, .2, {name: 'step', ground, take})
for (let i = 0; i < 4; i++) add(`clap-${i}`, 0, 'clap', full, .16)
add('claps-few', 0, 'hands', mid, .24, {people: 5, spread: .035})
add('claps-many', 1, 'hands', mid, .3, {people: 28, spread: .05})

for (const key of range(28, 58, 3)) add(`bass-${key}`, 1, 'bass', mid, key < 40 ? 2.4 : 2, {key})
for (const key of range(55, 85, 3)) add(`brass-${key}`, 1, 'brass', mid, 2.6, {key, force: .72})
for (const key of range(50, 83, 3)) add(`reeds-${key}`, 1, 'reeds', mid, 3.4, {key})
for (const key of range(50, 74, 3)) add(`pad-${key}`, 1, 'reeds', low, 3.6, {key, soft: true})
for (const key of range(55, 79, 4)) add(`mute-${key}`, 1, 'brass', mid, 1.8, {key, force: .5, mute: true})
for (const key of range(55, 85, 3)) add(`roar-${key}`, 2, 'brass', mid, 1.8, {key, force: 1})
for (const key of range(50, 78, 4)) add(`oh-${key}`, 2, 'choir', low, 3.4, {key, vowel: 'oh'})
for (const key of range(54, 78, 4)) add(`ah-${key}`, 2, 'choir', low, 3, {key, vowel: 'ah', singers: 8})
for (const key of range(50, 74, 4)) add(`mm-${key}`, 2, 'choir', low, 3, {key, vowel: 'mm', singers: 3})
for (const key of range(62, 90, 4)) add(`glass-${key}`, 1, 'glass', low, 2.6, {key})
for (const key of range(50, 80, 6)) add(`pencil-${key}`, 1, 'pencil', mid, .34, {key})
for (const key of range(38, 62, 4)) add(`oboe-${key}`, 1, 'oboe', low, 1.1, {key})
for (const key of [33, 38, 43, 48, 53]) add(`slap-${key}`, 2, 'bass', mid, 1.6, {key, slap: true})

const thingOf = (name, wave, seconds, takes = 1, extra = {}) => {
  for (let take = 0; take < takes; take++) add(takes > 1 ? `${name}-${take}` : name, wave, 'thing', mid, seconds, {name, take, ...extra})
}
thingOf('shutter', 0, .5, 5); thingOf('latch', 0, .4, 4); thingOf('sash', 1, .42, 3); thingOf('door', 1, .72, 3)
thingOf('lamp', 0, .6, 4); thingOf('knock', 1, .34); thingOf('marks', 1, .34); thingOf('wax', 1, .42); thingOf('stamp', 1, .26)
thingOf('cloth', 1, .4, 3); thingOf('pen', 1, .5, 3); thingOf('paper', 1, .36); thingOf('breath', 1, .8)
thingOf('drop', 1, .18, 4); thingOf('groan', 1, .66, 3)
for (const [name, seconds] of Object.entries({snap: .37, beam: .85, plank: .3, wash: 1.6, bubbles: .8, dough: .2, tram: 2.6, brake: 1.1, stone: .9, reel: .9, pipe: 1.5, horn: 1.6, coupling: .46}))
  thingOf(name, 2, seconds)

const line = (name, wave, seconds, takes, extra) => {
  for (let take = 0; take < takes; take++) add(`${name}-${take}`, wave, 'voice', low, seconds, {line: name, ...extra})
}
line('mumble', 1, .64, 5); line('yawn', 1, 1.4, 3); line('ooh', 1, .82, 3); line('gasp', 1, .34, 2); line('laugh', 1, .7, 3)
line('hey', 1, .44, 4); line('sigh', 1, .88, 2); line('grumble', 2, .82, 3)
for (let i = 0; i < 3; i++) {
  add(`ferryman-a-${i}`, 2, 'voice', low, 1.1, {line: 'argue', size: .93, base: 104})
  add(`ferryman-b-${i}`, 2, 'voice', low, 1.1, {line: 'argue', size: 1.04, base: 158})
}
for (let i = 0; i < 4; i++) add(`talk-${i}`, 1, 'voice', low, 1.1, {line: 'argue'})
line('hum', 1, 1.75, 1); line('snore', 2, 1.52, 1); line('meow', 2, .64, 2)
add('gang-hey', 1, 'gang', low, .5, {line: 'hey', people: 11, spread: .03})
add('gang-yeah', 1, 'gang', low, .95, {line: 'yeah', people: 14, spread: .14})
add('gang-ooh', 1, 'gang', low, 1, {line: 'ooh', people: 10, spread: .16})
add('gang-aww', 1, 'gang', low, 1.3, {line: 'aww', people: 10, spread: .2})
add('gang-gasp', 1, 'gang', low, .5, {line: 'gasp', people: 10, spread: .1})
add('stomp', 1, 'stomp', mid, .3, {people: 18, spread: .028})
add('applause', 2, 'applause', low, 4.4, {people: 34})

for (const name of ['moon', 'glass', 'rail', 'ferry', 'salt', 'rain', 'rope'])
  add(`air-${name}`, name === 'moon' ? 1 : 2, 'air', low, name === 'rope' ? 8.8 : 8.3 + name.length * .37, {name})
add('air-crowd', 2, 'crowdAir', low, 7.3, {people: 30})
catalogue.sort((a, b) => a.wave - b.wave)

export function build({id, make, rate, seconds, spec}) {
  return makers[make](rate, Math.ceil(rate * seconds), random(hash(id)), spec)
}
