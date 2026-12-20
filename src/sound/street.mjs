// The street itself: feet, shutters, lamps, weather, the bridge and whatever
// is going on at the corner. Everything is placed by where it stands.
import {clamp} from './dsp.mjs'
import {zoneAt} from '../map.mjs'

// Source times in seconds since the first joint went on Copper Bridge.
// [age, sound, level, pan, rate, smallest audience]
const fall = [
  [0, 'snap', .62, -.18, 1], [0, 'beam', .4, -.12, 1.17], [.032, 'snap', .32, .47, 1.5], [.081, 'plank', .3, .41, 1.33],
  [.14, 'gang-gasp', .34, -.2, 1, 3], [.14, 'gasp', .2, -.43, 1], [.195, 'snap', .25, .57, 1.42], [.35, 'snap', .5, .22, .62],
  [.35, 'beam', .55, .2, .91], [.48, 'plank', .26, -.63, .92], [.626, 'plank', .27, -.44, .67], [.72, 'plank', .2, .56, 1.23],
  [.885, 'plank', .2, .28, .93], [.95, 'wash', .6, -.48, 1], [.983, 'wash', .36, .29, 1.28], [1.06, 'bubbles', .16, -.3, .87],
  [1.3, 'wash', .5, .58, .91], [1.394, 'wash', .28, -.27, 1.37], [1.48, 'bubbles', .16, .41, 1.18], [1.55, 'plank', .15, -.53, .73],
  [1.75, 'gang-aww', .3, .1, 1, 5], [1.883, 'drop', .1, .46, .75], [2.12, 'wash', .15, -.51, 1.57], [2.28, 'drop', .1, .27, .42],
  [2.6, 'drop', .08, -.46, .91], [2.85, 'drop', .06, -.43, .61]
]
// What stirs behind a wall, and how often.
const stirs = [['shutter', .36], ['latch', .25], ['sash', .23], ['door', .16]]
const waking = ['mumble', 'yawn', 'mumble', 'ooh', 'grumble', 'laugh']
// [seconds between, spread, what: [sound, level, rate, delay][]]
const passing = {
  moon: [4, 4, [[['drop', .05, .8], ['drop', .03, 1.1, .23]], [['mumble', .05, .95]], [['wood', .05, .7], ['wood', .03, .74, .12]]]],
  glass: [4, 5, [[['rim', .03, 1.9], ['rim', .02, 2.2, .3]], [['latch', .05, 1.4]]]],
  rail: [5, 5, [[['coupling', .16, 1], ['coupling', .11, .92, .31]], [['coupling', .09, .7]], [['brake', .035, 1.2]]]],
  ferry: [7, 6, [[['horn', .12, 1]], [['groan', .08, .6], ['plank', .05, .7, .5]], [['plank', .07, .8], ['plank', .05, .72, .17]]]],
  salt: [6, 5, [[['pipe', .11, 1]], [['pipe', .08, .75]], [['plank', .05, 1.7]]]],
  rain: [2.5, 3, [[['drop', .08, .7], ['drop', .06, .9, .09], ['drop', .07, .62, .2], ['drop', .04, 1.1, .33]], [['cloth', .07, .8]]]],
  rope: [4, 4, [[['groan', .09, .8]], [['wood', .07, .62], ['wood', .06, .62, .235], ['wood', .05, .62, .47], ['wood', .04, .62, .705]]]]
}

// --- Corners ----------------------------------------------------------------
// loop(say, bar, i): what you hear from down the street, in time.
// arrive: the moment it comes into earshot. Notes are [beat, strip, sound, key, beats, level].
const corner = {
  baker: {
    loop: (say, bar, i) => { if (i === 0 || i === 8) say('dough', .5, i ? 1.05 : .95); if (i === 4 || (i === 12 && bar & 1)) say('cloth', .1, 1.5); if (i === 6) say('dough', .24, 1.2) },
    arrive: [[0, 'bass', 'slap', 38, .4, .8], [1, 'bass', 'slap', 45, .4, .7], [1.5, 'keys', 'reeds', 62, .3, .5], [2, 'bass', 'slap', 38, .5, .8]]
  },
  window: {
    loop: (say, bar, i) => { if (bar % 4 === 0 && i === 4) say('knock', .3); if (bar % 4 === 2 && i === 10) say('mumble', .2, 1.2) },
    arrive: [[0, 'sting', 'glass', 81, 1, .5], [.75, 'sting', 'glass', 77, 1, .45], [1.5, 'sting', 'glass', 79, 2, .5]]
  },
  ferrymen: {
    loop: (say, bar, i) => { if (i === 0) say('ferryman-a', .3, 1, -.42); if (i === 8) say('ferryman-b', .28, 1, .42); if (i === 14 && bar % 4 === 3) say('plank', .24, .8, -.42) },
    arrive: [[0, 'bass', 'slap', 38, .3, .8], [.5, 'keys', 'reeds', 63, .3, .5], [1, 'bass', 'slap', 38, .3, .8], [1.5, 'keys', 'reeds', 63, .3, .55], [2, 'keys', 'reeds', 62, .7, .5]]
  },
  cat: {
    loop: (say, bar, i) => { if (bar % 4 === 1 && i === 6) say('meow', .22); if (bar & 1 && i === 14) say('latch', .06, 2) },
    arrive: [[0, 'sting', 'pencil', 74, .3, .5], [.5, 'sting', 'pencil', 73, .3, .45], [1, 'sting', 'pencil', 72, .3, .5], [1.5, 'sting', 'pencil', 71, .3, .45], [2, 'sting', 'pencil', 62, .3, .6]]
  },
  lamplighter: {
    quiet: /creep/,
    loop: (say, bar, i) => { if (i === 0 && !(bar & 1)) say('snore', .34); if (bar % 4 === 3 && i === 10) say('groan', .08, 1.3) },
    arrive: [[0, 'crowd', 'mm', 62, 1.8, .5], [2, 'crowd', 'mm', 57, 1.8, .45]]
  },
  boats: {
    loop: (say, bar, i) => { if (i % 4 === 0) say('drop', .14, .7 + (i / 16) * .5, i / 8 - .8); if (i === 10) say('cloth', .06, 1.8) },
    arrive: [[0, 'keys', 'reeds', 69, .4, .5], [.5, 'keys', 'reeds', 72, .4, .45], [1, 'keys', 'reeds', 74, .4, .5], [1.5, 'keys', 'reeds', 77, .9, .55]]
  },
  tram: {
    loop: (say, bar, i) => { if (bar % 4 === 0 && i === 0) say('coupling', .2, .8) },
    arrive: [[0, 'bass', 'bass', 38, 1.4, .9], [1.5, 'bass', 'bass', 33, 1.4, .9], [3, 'bass', 'slap', 38, .4, .8]]
  },
  statue: {
    loop: (say, bar, i) => { if (bar % 8 === 5 && i === 8) say('stone', .12, 1.5) },
    arrive: [[0, 'drums', 'tomLow', 0, 0, .4], [1, 'clerk', 'oboe', 45, .8, .5], [2, 'clerk', 'oboe', 46, 1.6, .5]]
  },
  fisher: {
    quiet: /quiet/,
    loop: (say, bar, i) => { if (bar % 4 === 0 && i === 0) say('reel', .12); if (bar & 1 && i === 8) say('drop', .16, .55) },
    arrive: [[0, 'sting', 'glass', 69, 2, .5], [1, 'sting', 'glass', 76, 2, .4], [2.5, 'sting', 'glass', 74, 2.5, .5]]
  },
  laundry: {
    loop: (say, bar, i) => { if (i === 4 || i === 12) say('cloth', .24, i === 4 ? 1 : 1.2, i === 4 ? -.3 : .3) },
    arrive: [[0, 'keys', 'reeds', 77, .25, .5], [.25, 'keys', 'reeds', 76, .25, .45], [.5, 'keys', 'reeds', 72, .25, .45], [.75, 'keys', 'reeds', 69, .9, .5]]
  },
  chess: {
    loop: (say, bar, i) => { if (i % 4 === 0) say('wood', .1, i % 8 ? 1.5 : 1.7); if (i === 8 && bar % 4 === 2) say('wood', .34, .7); if (i === 11 && bar % 4 === 2) say('grumble', .16) },
    arrive: [[0, 'sting', 'pencil', 62, .3, .5], [1, 'sting', 'pencil', 68, .3, .5], [2, 'clerk', 'oboe', 50, .9, .4]]
  },
  registrar: {
    // His own tune, the one the clerks tap out, hummed when nobody is listening.
    quiet: /idle|play/,
    loop: (say, bar, i) => { for (const [n, rate, odd] of [[0, 1, 0], [8, 1.0595, 0], [0, .749, 1], [8, 1, 1]]) if (n === i && odd === (bar & 1)) say('hum', .4, rate) },
    arrive: [[0, 'clerk', 'oboe', 50, .7, .5], [1, 'clerk', 'oboe', 51, .5, .45], [2, 'clerk', 'oboe', 45, 1.6, .5]]
  },
  suitcase: {
    loop: (say, bar, i) => { if (bar % 4 === 2 && i === 12) say('latch', .12, .8) },
    arrive: [[0, 'drums', 'wood', 0, 0, .5], [.5, 'drums', 'wood', 0, 0, .4], [1, 'sting', 'mute', 65, .3, .6], [1.5, 'sting', 'mute', 66, .9, .6]]
  },
  dyer: {
    loop: (say, bar, i) => { if (i === 0) say('bubbles', .18, .8, bar & 1 ? .3 : -.3); if (i === 8) say('wash', .1, 1.7, bar & 1 ? -.3 : .3) },
    arrive: [[0, 'sting', 'glass', 69, 1, .5], [.5, 'sting', 'glass', 74, 1, .5], [1, 'sting', 'glass', 77, 1, .5], [1.5, 'sting', 'glass', 84, 2, .5]]
  },
  rope: {
    loop: (say, bar, i) => { if (i === 0 || i === 8) { say('plank', .2, 1.7, i ? .25 : -.25); say('cloth', .16, 1.8, i ? .25 : -.25) } },
    arrive: [[0, 'keys', 'reeds', 74, .22, .5], [.25, 'keys', 'reeds', 74, .22, .45], [.5, 'keys', 'reeds', 77, .4, .5], [1, 'keys', 'reeds', 74, .22, .5], [1.25, 'keys', 'reeds', 72, .22, .45], [1.5, 'keys', 'reeds', 69, .7, .5]]
  },
  mayor: {
    quiet: /walk/,
    loop: (say, bar, i) => { if (i === 0 && bar % 4 === 1) say('yawn', .2, .84); if (i === 4 && bar % 4 === 3) say('mumble', .26, .84) },
    arrive: [[0, 'crowd', 'mm', 62, 1.4, .5], [1.5, 'bass', 'bass', 38, .6, .7], [2.5, 'bass', 'bass', 37, .6, .6], [3, 'bass', 'bass', 36, 1.2, .7]]
  }
}
// How each ending felt. Anything not named here was a good night's work.
const endings = {
  wry: ['baker:flat', 'cat:chase', 'window:neighbour', 'lamplighter:crash', 'laundry:tangle', 'rope:bow', 'mayor:woken', 'ferrymen:louder', 'boats:lose', 'tram:chase', 'suitcase:porter', 'chess:rain'],
  quiet: ['lamplighter:dream', 'cat:purr', 'mayor:home', 'statue:behind', 'fisher:catch', 'fisher:ripple', 'registrar:slip']
}
// Things that make a noise when they change: [what, state] → [sound, level, rate].
const changes = {
  'window:open': ['sash', .6], 'window:slam': ['shutter', .7, 1.1], 'window:shut': ['shutter', .4], 'awning:bounce': ['cloth', .6, .7],
  'tram:running': ['tram', .7], 'tram:stopped': ['brake', .4], 'suitcase:open': ['latch', .7, .8], 'dough:risen': ['breath', .3], 'dough:flat': ['dough', .6, .7]
}
export function createStreet(desk, {houses, lamps, sing}) {
  const {ctx, buses} = desk
  let ear = {x: 0, y: 0, yaw: 0}, air = null, airName = null, crowdAir = null
  let nextPass = 2, nextStir = 0, nextVoice = 0, nextSpeech = 0, nextThanks = 0, nextFan = 0
  let foot = null, tier = 0, people = 0, moving = false, hush = false
  let bridge = {state: 'safe', hit: 0, creak: 0, level: 0}
  let queue = []
  const heard = new Map()

  // Right of the camera is right in the ears. Distance softens and blurs.
  function place(p) {
    if (!p || !Number.isFinite(p.x)) return {pan: Math.random() * 1.2 - .6, near: .6, d: 300}
    const dx = p.x - ear.x, dy = p.y - ear.y, d = Math.hypot(dx, dy)
    const side = dx * Math.cos(ear.yaw) + dy * Math.sin(ear.yaw)
    return {pan: clamp(side / (d + 90), -1, 1) * .92, near: 1 / (1 + (d / 330) ** 2), d}
  }
  function one(name, level, {pan = 0, rate = 1, delay = 0, distant = false, offset = 0} = {}) {
    return desk.start(desk.take(name), distant ? buses.far : buses.street, ctx.currentTime + Math.max(0, delay), {level, pan, rate, offset})
  }
  function at(p, name, level, {rate = 1, delay = 0} = {}) {
    const w = place(p)
    if (w.near < .03) return
    return one(name, level * Math.sqrt(w.near), {pan: w.pan, rate, delay: delay + w.d / 12000, distant: w.d > 420})
  }

  function settle(now) {
    // Windows answer in a ragged run. When too many wake together the nearest
    // ones are heard and the rest lean out quietly.
    if (queue.length > 9) { queue.sort((a, b) => a.d - b.d); queue.length = 9 }
    while (queue.length && now >= nextStir) {
      const it = queue.shift()
      if (it.lamp) {
        at(it, 'lamp', .3, {rate: it.rate})
        // The flame settles on a note of the street's chord, a long way back.
        sing([[0, 'street', 'glass', it.key, 1.4, .07]], {pan: place(it).pan, soon: true})
        nextStir = now + .05 + Math.random() * .08
        continue
      }
      let roll = it.roll, what = 'shutter'
      for (const [name, share] of stirs) { if (roll < share) { what = name; break } roll -= share }
      at(it, what, what === 'door' ? .42 : .5, {rate: it.rate})
      if (it.voice && now >= nextVoice) {
        at(it, waking[it.roll * 997 % waking.length | 0], .34, {rate: .92 + it.roll * .2, delay: .35 + it.roll * .5})
        nextVoice = now + .7 + Math.random() * .9
      }
      nextStir = now + .045 + Math.random() * .085 + (queue.length < 3 ? .05 : 0)
    }
  }

  function ground(lead, district) {
    if (district !== 'moon') return district
    return lead.y > -250 && lead.y < 1900 && Math.abs(lead.x) < 800 ? zoneAt(lead) : 'lane'
  }
  function weather(name, now) {
    if (airName !== name && desk.take('air-' + name)) {
      airName = name
      if (air) { desk.ramp(air.g.gain, 0, now, .5); air.src.stop(now + 3) }
      air = desk.start(desk.take('air-' + name), buses.street, now, {level: 0, loop: true, offset: Math.random() * 5})
      desk.ramp(air.g.gain, level(name), now, .7)
      nextPass = now + 1.5
    }
    if (!crowdAir && desk.take('air-crowd')) crowdAir = desk.start(desk.take('air-crowd'), buses.street, now, {level: 0, loop: true})
  }
  // Windy places are louder than sheltered ones, and music pushes both back.
  const level = name => ({moon: .3, glass: .3, rail: .26, ferry: .34, salt: .4, rain: .42, rope: .3}[name] ?? .3) * (1 - tier * .14)

  function crossing(b, now) {
    const state = b?.state ?? 'safe'
    if (state !== bridge.state) {
      bridge = {state, hit: 0, creak: now, level: 0}
      if (state === 'down') one('drop', .1, {pan: .3, rate: .6, delay: .4})
      if (state === 'safe' && b?.load === 0) one('plank', .3, {pan: -.2})
    }
    const spot = {x: b?.x ?? -235, y: 675}, near = Math.sqrt(place(spot).near)
    if (state === 'strain') {
      const load = clamp(b.load ?? .6)
      if (now >= bridge.creak) {
        one('groan', (.16 + .3 * load) * near, {pan: Math.random() * .7 - .35, rate: .72 + .55 * load + Math.random() * .12})
        bridge.creak = now + .95 - .6 * load
      }
      const level = load > .95 ? 3 : load > .82 ? 2 : load > .65 ? 1 : 0
      if (level > bridge.level) { one('snap', .12 * level * near, {pan: level & 1 ? .35 : -.35, rate: 1.7 - .2 * level}); bridge.level = level }
    } else if (state === 'breaking') {
      while (bridge.hit < fall.length && fall[bridge.hit][0] <= b.age + .05) {
        const [age, name, level, pan, rate, least = 0] = fall[bridge.hit++]
        if (people < least) continue
        const late = b.age - age
        if (late < .25) one(name, level * Math.max(.35, near), {pan, rate, delay: Math.max(0, -late)})
      }
    }
  }

  return {
    place, at, one, sing,
    get hush() { return hush },
    update(state, s, yaw) {
      const now = ctx.currentTime, lead = state.lead
      tier = s.tier; people = s.people
      if (!lead) return
      ear = {x: lead.x, y: lead.y, yaw: yaw || 0}
      moving = lead.speed > 8
      const district = state.district?.id ?? 'moon'
      weather(district, now)
      settle(now)
      crossing(state.bridge, now)
      const step = Math.floor((lead.stride || 0) * 2)
      if (foot === null || Math.abs(step - foot) > 6) foot = step
      if (step !== foot && moving) {
        foot = step
        const on = lead.wet || lead.mood === 'wet' ? .2 : 0
        one('step-' + ground(lead, district), (.1 + Math.min(.14, lead.speed / 1500)), {pan: step & 1 ? .12 : -.12, rate: .96 + Math.random() * .08})
        if (on) one('drop', .05, {rate: .6 + Math.random() * .3, pan: step & 1 ? .2 : -.2})
      }
      if (now >= nextPass && passing[district] && state.bridge?.state !== 'breaking') {
        const [wait, spread, kinds] = passing[district], kind = kinds[Math.random() * kinds.length | 0], side = Math.random() < .5 ? -1 : 1
        for (const [name, level, rate, delay = 0] of kind) one(name, level * (1 - tier * .18), {rate: rate * (.96 + Math.random() * .08), delay, pan: side * (.45 + Math.random() * .4), distant: true})
        nextPass = now + wait + Math.random() * spread
      }
      for (const scene of state.scenes ?? []) {
        const w = place(scene), kind = corner[scene.type]
        if (!kind) continue
        const known = heard.get(scene.id) ?? {}
        if (!known.arrived && w.d < 440 && !s.set && scene.phase !== 'after') {
          known.arrived = true
          sing(kind.arrive.map(n => [...n.slice(0, 5), n[5] * .8]), {pan: w.pan * .7})
        } else if (known.arrived && w.d > 1300) known.arrived = false
        for (const p of scene.props ?? []) {
          if (known[p.id] !== undefined && known[p.id] !== p.state) {
            const [name, level, rate = 1] = changes[p.type + ':' + p.state] ?? []
            if (name) at(p, name, level, {rate})
          }
          known[p.id] = p.state
        }
        // A statue does not scrape unless it thinks you are looking away.
        const moving = !!scene.data?.moving && scene.type === 'statue'
        if (moving && !known.moving) at(scene.cast?.[0] ?? scene, 'stone', .3, {rate: 1.3})
        known.moving = moving
        heard.set(scene.id, known)
      }
      hush = (state.scenes ?? []).some(q => corner[q.type]?.quiet?.test(q.phase) && place(q).d < 380)
    },
    // Called once a second or so: slow faders that need no precision.
    slow(now) {
      if (air) desk.ramp(air.g.gain, level(airName), now, .6)
      if (crowdAir) desk.ramp(crowdAir.g.gain, people ? .05 + .13 * Math.min(1, people / 40) * (moving ? .7 : 1) : 0, now, .8)
    },
    // Corners play in time, sixteenth by sixteenth.
    write(scenes, time, bar, i) {
      for (const scene of scenes ?? []) {
        const kind = corner[scene.type], w = place(scene)
        if (!kind || w.d > 900 || scene.phase === 'after') continue
        kind.loop((name, level, rate = 1, side = 0) => desk.start(desk.take(name), w.d > 420 ? buses.far : buses.street, time, {
          level: level * Math.sqrt(w.near), rate, pan: clamp(w.pan + side, -1, 1)
        }), bar, i)
      }
    },
    wake(e) {
      const h = houses?.[e.house] ?? (typeof e.house === 'object' ? e.house : null) ?? (Number.isFinite(e.x) ? e : null)
      const w = place(h)
      if (w.near < .04) return
      const seed = ((h?.seed ?? Math.random() * 1e6) * .618034) % 1
      queue.push({x: h?.x, y: h?.y, d: w.d, roll: seed, rate: .9 + ((seed * 7) % 1) * .22, voice: ((seed * 31) % 1) < (e.first === false ? .16 : .34)})
    },
    lamp(e, key) {
      const l = lamps?.[e.lamp] ?? (typeof e.lamp === 'object' ? e.lamp : null) ?? (Number.isFinite(e.x) ? e : null)
      const w = place(l)
      if (w.near < .04) return
      queue.push({lamp: true, x: l?.x, y: l?.y, d: w.d, rate: .92 + Math.random() * .16, key})
    },
    // → how the moment should sound, and from where.
    scene(e, scenes) {
      const q = scenes?.find(q => q.id === e.id), pan = q ? place(q).pan * .6 : 0
      if (e.phase === 'race') { at(q, 'gang-hey', .4); at(q, 'wash', .2, {rate: 1.5, delay: .1}) }
      if (e.phase === 'dance') return {mood: 'quiet', pan}
      if (e.phase !== 'end') return {mood: null, pan}
      const ending = e.id + ':' + e.outcome
      if (e.id === 'laundry') at(q, 'cloth', .5, {rate: .8})
      if (e.id === 'statue') at(q, 'stone', .4)
      if (e.id === 'fisher') { at(q, 'reel', .4); at(q, 'wash', .3, {rate: 1.3, delay: .6}) }
      if (ending === 'lamplighter:crash') { at(q, 'plank', .7, {rate: .8}); at(q, 'gasp', .5, {delay: .1}); at(q, 'plank', .4, {rate: 1.1, delay: .21}) }
      return {mood: endings.wry.includes(ending) ? 'wry' : endings.quiet.includes(ending) ? 'quiet' : 'glad', pan}
    },
    speak(e) {
      const now = ctx.currentTime
      if (now < nextSpeech) return
      nextSpeech = now + .5
      const p = Number.isFinite(e.x) ? e : null, who = String(e.who)
      const low = /bass|kai|clerk|regist|ferry|amos/.test(who), name = low ? 'ferryman-a' : /keys|sol|town/.test(who) ? 'ferryman-b' : 'talk'
      const rate = {brass: 1.14, drum: 1.06, bass: .92, keys: .94, clerk: 1.22}[who] ?? (.94 + Math.random() * .16)
      if (who === 'town') return
      if (p) at(p, name, .26, {rate}); else one(name, .17, {rate, pan: who === 'drum' ? 0 : .16})
    },
    fan(e) {
      const now = ctx.currentTime
      if (now < nextFan) return
      nextFan = now + .3 + Math.random() * .4
      at(e, Math.random() < .4 ? 'ooh' : Math.random() < .5 ? 'laugh' : 'clap', .26, {rate: .95 + Math.random() * .12})
    },
    reward(e) {
      const now = ctx.currentTime
      if (e.seal) one('wax', .42, {delay: .12, pan: .12})
      if (e.marks > 0 && now >= nextThanks) { one('marks', .16 + Math.min(.16, e.marks / 90), {pan: -.14, rate: .94 + Math.random() * .12}); nextThanks = now + .35 }
      if (e.item) one('cloth', .28, {delay: .05})
    },
    reset() { queue = []; heard.clear(); foot = null; air = null; crowdAir = null; airName = null; bridge = {state: 'safe', hit: 0, creak: 0, level: 0}; nextPass = nextStir = nextVoice = nextSpeech = nextThanks = nextFan = 0 }
  }
}
