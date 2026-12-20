// Bellwater · close shoes, distant harbor and the moving audience.
// Only the supplied AudioContext clock and music beat drive playback.
const TAU = Math.PI * 2
const rate = 24000
const cache = new WeakMap()
function randomStream(seed) {
  return () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296)
}

// Heel resonance, sole scrape cutoff, ringing overtone, reflection send,
// low air and high air. Surface changes leave existing impacts free to decay.
const streets = {
  lane:   [174, 1900,  680, .14, .026, .006],
  market: [210, 3200, 1030, .09, .040, .012],
  copper: [269, 2400, 1560, .19, .048, .010],
  quay:   [133, 1200,  390, .05, .056, .018],
  stage:  [109, 1600,  298, .26, .024, .004],
  glass:  [194, 1580,  464, .29, .018, .007],
  rail:   [237, 3100, 1320, .24, .038, .012],
  ferry:  [119,  960,  354, .08, .064, .019],
  salt:   [161, 4600,  748, .04, .037, .013],
  rain:   [222, 2800,  891, .05, .028, .015],
  rope:   [149,  810,  513, .17, .047, .008]
}

// Stick/slip excites a timber resonance. A frayed joint releases in bursts.
function bridgeSounds(draw) {
  let bow = 0, age = 0, tooth = 1, bass = 0, grit = 0, squeal = 0
  draw('creak', .61, (t, noise) => {
    const stress = Math.sin(Math.PI * Math.pow(t / .61,.67))
    const drag = .64 + .23*Math.sin(37*t) + .17*Math.cos(19*t)
    bow += (18 + 65 * stress) * drag * tooth / rate
    if (bow >= 1) {
      bow -= 1
      tooth = 1 + .54 * noise
      age = 0
    }
    age += 1/rate
    grit += .36 * (noise - grit)
    squeal += TAU * (674 + 205*t + 23*Math.sin(46*t) + 125*noise) / rate
    const ring = age * TAU * (1 + .09*stress + .026*tooth)
    return stress * (.85 + .15 * Math.cos(45*t)) * (
      Math.exp(-155*age) * (.68*Math.sin(434*ring) + .71*Math.sin(953*ring) + .39*Math.sin(179*ring)) +
      Math.exp(-400*age) * (3.4*grit + .62*Math.sin(1769*ring)) +
      stress * drag * (.48 + .24*Math.sin(89*t))*Math.sin(squeal))
  })
  draw('snap', .37, (t, noise) => {
    grit += .54 * (noise - grit)
    const shard = Math.exp(-126 * t) + .61 * Math.exp(-365 * Math.abs(t-.023)) +
      .42 * Math.exp(-240 * Math.abs(t-.058))
    return shard * (noise*1.8 + .82 * Math.sin(TAU * 1751 * t)) +
      1.4 * grit * Math.exp(-18 * t) + .74 * Math.sin(TAU * 178 * t) * Math.exp(-33 * t)
  })
  draw('beam', .81, (t, noise) => {
    bass += .058 * (noise - bass)
    const phase = TAU * 58 * t + 26 * (1 - Math.exp(-15*t))
    return Math.exp(-5.6*t) * (.65 * Math.sin(phase) + .4 * Math.sin(phase*2.42) +
      3.6 * bass + noise * Math.exp(-69*t))
  })
  draw('plank', .31, (t, noise) => Math.exp(-21*t) * (
    Math.sin(TAU * 216 * t) + .57 * Math.sin(TAU * 513 * t) +
    1.64 * noise * Math.exp(-64*t)))
  // Entry displaces a low column. Spray opens later, then falls back in ripples.
  draw('wash', 1.63, (t, noise) => {
    bass += .044 * (noise - bass)
    grit += .33 * (noise - grit)
    const foam = .79 + .14 * Math.sin(41*t) + .1 * Math.cos(63*t)
    const spray = Math.min(1, t*7) * Math.exp(-2.96*t)
    const entry = Math.sin(TAU * 49*t + 13 * (1 - Math.exp(-26*t))) * Math.exp(-11*t)
    return .53 * entry + 3 * bass * Math.exp(-3.7*t) + 1.24 * foam * grit * spray
  })
  let start = 0, size = 0
  draw('bubbles', .76, (t, noise) => {
    if (t >= start) {
      size = (1.25 + noise)
      age = 0
      start = t + .013 + size*.016
    }
    age += 1/rate
    return Math.sin(TAU * (1203 - size*412) * age * (1 + 6*age)) *
      Math.exp(-87*age) * Math.min(1,age*1200) * Math.exp(-1.8*t)
  })
}

// Source times in seconds since the first joint breaks in the simulation.
// [age, sound, level, stereo position, rate, minimum audience]
const fall = [
  [0, 'snap', .28, -.18, 1], [0, 'beam', .123, -.12, 1.17],
  [.032, 'snap', .135, .47, 1.51],
  [.081, 'plank', .113, .41, 1.33], [.14, 'gasp', .074, -.43, 1],
  [.195, 'snap', .097, .57, 1.42], [.238, 'gasp', .072, .61, 1.31, 2],
  [.35, 'snap', .226, .22, .62], [.35, 'beam', .169, .2, .91],
  [.422, 'stud', .059, .64, .43], [.48, 'plank', .089, -.63, .92],
  [.51, 'sigh', .061, -.34, .79, 6], [.626, 'plank', .094, -.44, .67],
  [.72, 'plank', .068, .56, 1.23], [.885, 'plank', .066, .28, .93],
  [.95, 'wash', .243, -.48, 1], [.983, 'wash', .147, .29, 1.28],
  [1.06, 'bubbles', .047, -.3, .87],
  [1.3, 'wash', .196, .58, .91], [1.394, 'wash', .108, -.27, 1.37],
  [1.48, 'bubbles', .044, .41, 1.18],
  [1.55, 'plank', .051, -.53, .73], [1.652, 'drop', .044, -.28, .55],
  [1.883, 'drop', .028, .46, .75], [2.12, 'wash', .046, -.51, 1.57],
  [2.28, 'drop', .026, .27, .42], [2.6, 'drop', .019, -.46, .91],
  [2.85, 'drop', .012, -.43, .61]
]

function makeBank(ctx) {
  if (cache.has(ctx)) return cache.get(ctx)
  const random = randomStream(0x1a9e)
  const bank = {}
  function draw(name, seconds, sample) {
    const n = Math.ceil(seconds * rate)
    const buffer = bank[name] = ctx.createBuffer(1, n, rate)
    const data = buffer.getChannelData(0)
    let peak = .0001
    for (let i = 0; i < n; i++) {
      data[i] = sample(i / rate, 2 * random() - 1) * Math.min(1, i / 18, (n - i - 1) / 400)
      peak = Math.max(peak, Math.abs(data[i]))
    }
    for (let i = 0; i < n; i++) data[i] /= peak
  }
  draw('air', 2.7, (_, noise) => noise)
  for (const [zone, [body, cutoff, ring]] of Object.entries(streets)) {
    let grit = 0
    const alpha = 1 - Math.exp(-TAU * cutoff / rate)
    const metal = zone === 'copper' || zone === 'rail'
    draw(zone, metal ? .32 : .19, (t, noise) => {
      grit += alpha * (noise - grit)
      const heel = Math.sin(TAU * body * t + 1 - Math.exp(-160 * t)) * Math.exp(-53 * t)
      const sole = grit * (.76 * Math.exp(-70 * t) + .39 * Math.exp(-61 * Math.abs(t - .048)))
      const edge = Math.sin(TAU * ring * t) * (metal ? .24 : .13) * Math.exp(-(metal ? 14 : 57) * t)
      return heel * .66 + edge + sole
    })
  }

  // Several brief pressure pulses per palm contact, plus the cupped-hand resonance.
  for (let j = 0; j < 3; j++) {
    let slow = 0, fast = 0
    draw('clap' + j, .18, (t, noise) => {
      fast += .68 * (noise - fast)
      slow += .24 * (noise - slow)
      const f = 835 + 132 * j
      const d = t % (.008 + .001 * j)
      return ((fast - slow) * (1 + 4 * Math.exp(-525 * d)) +
        .32 * Math.sin(TAU * f * d) * Math.exp(-580 * d)) * Math.exp(-29 * t)
    })
  }

  // A pulse train excites two vowel resonances. Different breath, pitch and
  // vowel contours keep distant syllables wordless, even at half speed.
  function voice(name, seconds, pitch, rise, formant) {
    let phase = 0, breath = 0
    draw(name, seconds, (t, noise) => {
      const u = t / seconds
      const arch = Math.sin(Math.PI * u)
      const f = pitch + rise * (.65 * arch + .35 * u) + 3 * Math.sin(33 * t)
      phase = (phase + f / rate) % 1
      const age = phase / f
      breath += .19 * (noise - breath)
      const vowel = Math.sin(TAU * age * (formant + 94 * arch)) +
        .37 * Math.sin(TAU * age * (formant + 645 - 110 * arch))
      return arch * (.54 * Math.sin(TAU * phase) + .6 * vowel * Math.exp(-750 * age) * Math.min(1, 5 - 5 * phase) +
        breath * (.27 + .6 * u))
    })
  }
  voice('call', .49, 248, 179, 432)
  voice('reply', .32, 185, 68, 618)
  voice('sigh', .54, 237, -96, 451)
  voice('gasp', .24, 326, -95, 743)

  // Struck brass fasteners and a hollow double catch on the bridge.
  draw('stud', .43, (t, noise) => (
    Math.sin(TAU * 880 * t) + .42 * Math.sin(TAU * 2079 * t) * Math.exp(-34 * t)
    + noise * Math.exp(-280 * t)) * Math.exp(-13 * t))
  draw('catch', .16, (t, noise) => (
    .79 * Math.sin(TAU * 332 * t) + .33 * Math.sin(TAU * 1430 * t) + noise
  ) * Math.exp(-52 * t))
  draw('drop', .21, (t, noise) => (
    Math.sin(TAU * (793 * t + 1940 * t * t)) + noise * .2
  ) * Math.exp(-26 * t))
  draw('horn', 1.42, (t, noise) => {
    const swell = Math.sin(Math.PI * t / 1.42)
    const a = TAU * 110 * t + .2 * Math.sin(6 * t)
    return swell * (.68 * Math.sin(a) + Math.sin(a * 2.006) +
      .52 * Math.sin(3 * a) + .14 * Math.sin(5 * a) + noise * .03)
  })
  draw('rim', 1.13, t => {
    const phase = TAU * 880*t + .4*Math.sin(21*t)
    return Math.min(1, t*7) * Math.exp(-3*t) * (
      Math.sin(phase) + .32*Math.sin(phase*1.004) + .14*Math.sin(phase*2.83))
  })
  draw('pipe', 1.45, (t, noise) => {
    const phase = TAU * 146.83*t + .22*Math.sin(19*t)
    return Math.sin(Math.PI*t/1.45) * (Math.sin(phase) + .5*Math.sin(phase*1.5) +
      .38*Math.sin(phase*3) + .13*noise)
  })
  draw('twine', .82, (t, noise) => {
    const a = TAU * 110*t + 1 - Math.exp(-37*t)
    return Math.exp(-6*t) * (Math.sin(a) + .74*Math.sin(2.012*a) +
      (.37*Math.sin(4.09*a) + noise)*Math.exp(-55*t))
  })
  bridgeSounds(draw)
  cache.set(ctx, bank)
  return bank
}

export function createFoley(ctx, destination) {
  const bank = makeBank(ctx)
  const random = randomStream(0xb311)
  const active = new Set()
  const bus = ctx.createGain(), master = ctx.createGain()
  const bounce = ctx.createDelay(.2), shade = ctx.createBiquadFilter(), wet = ctx.createGain()
  bounce.delayTime.value = .073
  shade.frequency.value = 1950
  wet.gain.value = 0
  const limit = ctx.createWaveShaper()
  limit.curve = Float32Array.from({length: 1025}, (_, i) => .205 * Math.tanh((i / 512 - 1) / .205))
  bus.connect(bounce).connect(shade).connect(wet).connect(limit)
  bus.connect(limit).connect(master).connect(destination)
  let stopped = false

  function play(name, level, pan, pitch = 1, delay = 0, band = 0) {
    // During a delayed frame, resume a long effect at its physical age.
    // Already finished transients stay silent.
    const offset = Math.max(0, -delay) * pitch
    if (offset >= bank[name].duration) return
    const src = ctx.createBufferSource(), volume = ctx.createGain(), panner = ctx.createStereoPanner()
    src.buffer = bank[name]
    src.playbackRate.value = pitch
    volume.gain.value = level
    panner.pan.value = pan
    if (band) {
      const filter = ctx.createBiquadFilter()
      filter.type = 'bandpass'
      filter.frequency.value = band
      src.loop = true
      src.connect(filter).connect(volume)
    } else src.connect(volume)
    volume.connect(panner).connect(bus)
    active.add(src)
    src.onended = () => {
      active.delete(src)
      src.disconnect()
      panner.disconnect()
      if (stopped && !active.size) master.disconnect()
    }
    src.start(ctx.currentTime + Math.max(0, delay), band ? random() : offset)
    return volume.gain
  }

  const harbor = play('air', 0, -.43, .83, 0, 351)
  const breeze = play('air', 0, .56, 1, 0, 1540)
  let surface, watch, lastBeat = 0, count = 0, nextArrival = 0, nextStreet = 0
  let lastPulse = -1, lastGate = -1, finale = Infinity
  let step = 0, lastTime = ctx.currentTime, gateSide = -1
  let bridgeState = 'safe', nextCreak = 0, nextImpact = 0, stressLevel = 0
  let strainGain, lastLoad = 0

  function crossing(bridge, now, crowd) {
    const state = bridge?.state || 'safe'
    if (state !== bridgeState) {
      if (bridgeState === 'strain') strainGain?.setTargetAtTime(0, now, .055)
      bridgeState = state
      nextCreak = now
      nextImpact = stressLevel = 0
    }
    if (state === 'strain') {
      const load = Math.min(1, Math.max(0, bridge.load))
      if (now >= nextCreak) {
        strainGain = play('creak', .075 + .116*load, random()*.68-.34, .73 + .61*load + .11*random())
        lastLoad = load
        nextCreak = now + .94 - .59*load
      } else if (Math.abs(lastLoad-load) > .045) {
        strainGain.setTargetAtTime(.075 + .116*load, now, .038)
        lastLoad = load
      }
      // One short split at each new load threshold, even on a fast crossing.
      const level = load > .88 ? 2 : load > .55 ? 1 : 0
      if (level > stressLevel) {
        play('snap', .036*level, level === 1 ? .35 : -.35, 1.67 - .19*level)
        stressLevel = level
      }
    } else if (state === 'breaking') {
      while (nextImpact < fall.length && fall[nextImpact][0] <= bridge.age) {
        const [age, name, gain, pan, pitch, audience = 0] = fall[nextImpact++]
        if (crowd >= audience) play(name, gain, pan, pitch, age - bridge.age)
      }
    }
    return state === 'breaking' || state === 'lost'
  }

  function clap(level, delay = 0) {
    play('clap' + Math.floor(random() * 3), level, random() * 1.5 - .75, .86 + random() * .29, delay)
  }
  function cheer(size) {
    if (!size) return
    const hands = Math.min(9, Math.ceil(size / 3))
    for (let i = 0; i < hands; i++) {
      const gap = .19 + random() * .13
      for (let j = 0; j < 3; j++) clap(.049, random() * .14 + j * gap)
    }
    play('call', .039, -.48, .92, .045)
    if (size > 6) play('reply', .035, .61, 1.15, .22)
    if (size > 16) play('call', .027, .12, 1.19, .31)
  }
  function street(zone, now, shift) {
    if (now < nextStreet) return
    nextStreet = now + 2.1 + random() * 2.7
    if (zone === 'lane') {
      play('drop', .018, .62, .81)
      play('drop', .009, .53, 1.14, .23)
    } else if (zone === 'market') {
      play('reply', .016, -.65, .85)
      play('stud', .014, .51, 1.33, .14)
      play('stud', .009, .47, 1.5, .22)
    } else if (zone === 'copper') {
      play('stud', .022, -.62, .5)
    } else if (zone === 'quay') {
      play('horn', .037, .56)
      nextStreet += 3.5
    } else if (zone === 'glass') {
      play('rim', .028, -.58, shift === 2 ? 1.5 : 1)
      play('rim', .016, .5, .667, .32)
    } else if (zone === 'rail') {
      for (const side of [-1, 1]) {
        const t = side < 0 ? 0 : .122
        play('catch', .068, side*.28, .69, t)
        play('beam', .033, side*.31, 1.81, t)
      }
      play('stud', .023, .64, .5, .24)
      if (shift !== 2) nextStreet += 1.8
    } else if (zone === 'ferry') {
      play('catch', .053, -.5, 1.49)
      play('catch', .044, -.47, 1.21, .17)
      play('horn', .042, .68, .89, .33)
      nextStreet += shift === 0 ? 4 : 2
    } else if (zone === 'salt') {
      play('plank', .025, .58, 1.8)
      play('pipe', .039, -.42, shift === 0 ? 1 : .75, .23)
      nextStreet += 2
    } else if (zone === 'rain') {
      const drops = shift === 1 ? 9 : 3
      for (let i=0; i<drops; i++) {
        play('drop', .009 + .014*random(), .64-i/drops*1.28, .57+random()*.8, i*.085 + random()*.06)
      }
    } else if (zone === 'rope') {
      const gap = shift === 2 ? .146 : .235
      for (let i=0; i<4; i++) play('catch', .024, .39-i*.24, .68, i*gap)
      play('twine', .058, -.59, 1.33, gap*3)
    }
  }

  function update({zone, beat, crowd, speed, queue, stride, bridge, district = 'moon', shift = 0}) {
    if (stopped) return
    const now = ctx.currentTime
    const dt = Math.min(.1, now - lastTime)
    lastTime = now
    lastBeat = beat
    const pulse = Math.floor(beat)
    const floor = district === 'moon' ? zone : district
    const moved = floor !== surface || watch !== shift
    if (moved) {
      surface = floor
      watch = shift
      nextStreet = now + .18
      wet.gain.setTargetAtTime(streets[floor][3], now, .08)
    }
    if (moved || pulse !== lastPulse) {
      harbor.setTargetAtTime(streets[floor][4] * (.77 + .24 * Math.sin(.97 * beat)), now, .32)
      const rain = shift === 1 ? (floor === 'rain' ? .032 : .017) : 0
      breeze.setTargetAtTime((streets[floor][5] + rain) * (.78 + .21 * Math.cos(1.37 * beat)), now, .27)
    }
    if (crossing(bridge, now, crowd)) {
      lastPulse = pulse
      count = crowd
      return
    }
    if (beat < finale) {
      if (bridgeState === 'safe') street(floor, now, shift)
      const old = Math.floor(step)
      step = stride == null ? step + speed * dt / 33.5 : 2 * stride
      if (speed > 5 && Math.floor(step) !== old) {
        const side = old % 2 ? 1 : -1
        play(floor, .024 + .026 * speed / 125, side * .13, 1 + .036 * side + random() * .03)
      }
      if (crowd > count && now >= nextArrival) {
        clap(.033)
        if (count === 0 || crowd % 4 === 0) play('reply', .024, random() - .5, .9 + .35 * random(), .04)
        nextArrival = now + .38
      }
      if (zone === 'quay' || zone === 'copper') gateSide = zone === 'quay' ? 1 : -1
      if (queue && now - lastGate > (gateSide > 0 ? .29 : .71)) {
        const volume = gateSide > 0 ? .021 : .042
        play('catch', volume, gateSide * .48)
        play('catch', volume * .6, gateSide * .51, .76, .095)
        lastGate = now
      }
    }
    count = crowd
    const nearby = Math.max(0, crowd - queue)
    if (pulse !== lastPulse && pulse >= 0) {
      if (pulse === finale + 15) cheer(nearby)
      else if (nearby && pulse % 2 === 1 && pulse < finale + 15) {
        const hands = Math.min(6, Math.ceil(nearby / 5))
        for (let i = 0; i < hands; i++) clap(.042, .006 + random() * .066)
      }
      lastPulse = pulse
    }
  }

  function cue(name, endBeat) {
    if (stopped || bridgeState === 'breaking' || bridgeState === 'lost') return
    switch (name) {
      case 'go':
        play('catch', .067, -.14)
        play('catch', .054, .14, 1.31, .084)
        break
      case 'join':
        play('stud', .066, -.21, .75)
        play('stud', .057, .21, 1, .087)
        play('call', .033, .39, .99, .09)
        break
      case 'split':
        play('catch', .082, -.54)
        play('catch', .068, -.68, .65, .132)
        play('sigh', .036, -.72, .87, .11)
        break
      case 'miss':
        play('stage', .068, .04, .81)
        play('sigh', .044, -.15, .94, .06)
        break
      case 'finale':
        finale = Number.isFinite(endBeat) ? endBeat - 17 : 4 * (Math.floor(lastBeat / 4) + 1)
        play('stud', .04, .17, .5)
        break
    }
  }
  function stop() {
    if (stopped) return
    stopped = true
    master.gain.setValueAtTime(1, ctx.currentTime)
    master.gain.linearRampToValueAtTime(0, ctx.currentTime + .035)
    for (const src of active) src.stop(ctx.currentTime + .04)
  }
  return {update, cue, stop}
}
