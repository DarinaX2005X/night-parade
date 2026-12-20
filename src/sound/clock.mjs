// One clock for the song, the eyes and the judge. beat() is the beat the
// player is hearing now, which is later than the one being computed.
import {TEMPO} from './score.mjs'

export function createClock({offline = false} = {}) {
  let ctx = null, running = false, frozen = null
  // Each entry: from this beat at this time, so many seconds per beat.
  let map = [{beat: 0, time: 0, spb: 60 / TEMPO}]
  // Before there is sound, a wall clock keeps the title screen alive.
  let wall = {beat: 0, at: performance.now() / 1000}
  let offset = null, top = -Infinity
  const entry = test => { for (let i = map.length - 1; i > 0; i--) if (test(map[i])) return map[i]; return map[0] }
  const beatAt = time => { const m = entry(m => m.time <= time + 1e-9); return m.beat + (time - m.time) / m.spb }
  const timeAt = beat => { const m = entry(m => m.beat <= beat + 1e-9); return m.time + (beat - m.beat) * m.spb }
  const wallBeat = () => wall.beat + (performance.now() / 1000 - wall.at) * TEMPO / 60

  function outputDelay() {
    if (!ctx || offline) return 0
    const d = ctx.outputLatency || ctx.baseLatency || 0
    return d > 0 && d < 1 ? d : .02
  }
  // currentTime moves in blocks. Tie it to the page's own clock and let the
  // difference settle slowly, so motion driven by beat() does not stutter.
  function sync(now) {
    const raw = ctx.currentTime - outputDelay()
    let heard = raw
    const stamp = ctx.getOutputTimestamp?.()
    if (stamp?.contextTime > 0) {
      const seen = stamp.contextTime + now - stamp.performanceTime / 1000
      if (Math.abs(seen - raw) < .08) heard = seen
    }
    const want = heard - now
    offset = offset === null || Math.abs(want - offset) > .06 ? want : offset + (want - offset) * .04
    return now + offset
  }
  const self = {
    beatAt, timeAt, outputDelay,
    attach(context) { ctx = context },
    get spb() { return ctx && running ? entry(m => m.time <= ctx.currentTime).spb : 60 / TEMPO },
    start() {
      map = [{beat: offline ? 0 : wallBeat(), time: ctx.currentTime, spb: 60 / TEMPO}]
      running = true
      frozen = offset = null
      top = -Infinity
    },
    stop() {
      if (running) wall = {beat: self.beat(), at: performance.now() / 1000}
      running = false
      frozen = null
      top = -Infinity
    },
    freeze() { if (frozen === null) frozen = self.beat() },
    thaw() { frozen = offset = null },
    // New tempo from a future beat on. The beat count itself never jumps.
    tempo(bpm, beat) {
      const time = timeAt(beat)
      map = map.filter((m, i) => i === 0 || m.beat < beat - 1e-9)
      map.push({beat, time, spb: 60 / bpm})
      if (map.length > 6) map.splice(0, map.length - 6)
    },
    beat() {
      if (frozen !== null) return frozen
      if (!running) return wallBeat()
      if (offline) return beatAt(ctx.currentTime)
      if (ctx.state !== 'running') return top > -Infinity ? top : map[0].beat
      const b = beatAt(sync(performance.now() / 1000))
      // Never backwards: a small correction waits for the music to catch up.
      if (b > top || top - b > .25) top = b
      return top
    },
    // The beat in the player's ears at a DOM event's timeStamp.
    heardAt(stamp) {
      const now = self.beat()
      if (!running || offline || frozen !== null || offset === null || !Number.isFinite(stamp)) return now
      const age = performance.now() - stamp
      return age < 0 || age > 250 ? now : beatAt(stamp / 1000 + offset)
    }
  }
  return self
}
