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
  stage:  [109, 1600,  298, .26, .024, .004]
}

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
    const metal = zone === 'copper'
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
  draw('ferry', 1.42, (t, noise) => {
    const swell = Math.sin(Math.PI * t / 1.42)
    const a = TAU * 110 * t + .2 * Math.sin(6 * t)
    return swell * (.68 * Math.sin(a) + Math.sin(a * 2.006) +
      .52 * Math.sin(3 * a) + .14 * Math.sin(5 * a) + noise * .03)
  })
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
    src.start(ctx.currentTime + delay, band ? random() : 0)
    return volume.gain
  }

  const harbor = play('air', 0, -.43, .83, 0, 351)
  const breeze = play('air', 0, .56, 1, 0, 1540)
  let district, lastBeat = 0, count = 0, nextArrival = 0, nextStreet = 0
  let lastPulse = -1, lastGate = -1, finale = Infinity
  let step = 0, lastTime = ctx.currentTime, gateSide = -1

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
  function street(zone, now) {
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
      play('ferry', .037, .56)
      nextStreet += 3.5
    }
  }

  function update({zone, beat, crowd, speed, queue, stride}) {
    if (stopped) return
    const now = ctx.currentTime
    const dt = Math.min(.1, now - lastTime)
    lastTime = now
    lastBeat = beat
    const pulse = Math.floor(beat)
    const moved = zone !== district
    if (moved) {
      district = zone
      nextStreet = now + .18
      wet.gain.setTargetAtTime(streets[zone][3], now, .08)
    }
    if (moved || pulse !== lastPulse) {
      harbor.setTargetAtTime(streets[zone][4] * (.77 + .24 * Math.sin(.97 * beat)), now, .32)
      breeze.setTargetAtTime(streets[zone][5] * (.78 + .21 * Math.cos(1.37 * beat)), now, .27)
    }
    if (beat < finale) {
      street(zone, now)
      const old = Math.floor(step)
      step = stride == null ? step + speed * dt / 33.5 : 2 * stride
      if (speed > 5 && Math.floor(step) !== old) {
        const side = old % 2 ? 1 : -1
        play(zone, .024 + .026 * speed / 125, side * .13, 1 + .036 * side + random() * .03)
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
    if (stopped) return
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
