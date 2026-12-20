"""Exercise the actual Web Audio graph in headless Chrome. No server or audio device."""
import base64
from pathlib import Path
from playwright.sync_api import sync_playwright

module = Path(__file__).resolve().parents[1] / "src" / "foley.mjs"
url = "data:text/javascript;base64," + base64.b64encode(module.read_bytes()).decode()
run = r"""
async ([url, rate]) => {
  const {createFoley} = await import(url)
  const beat = 60 / 112
  const zones = ['lane', 'market', 'copper', 'quay', 'stage']
  const render = async (listeners) => {
    const ctx = new OfflineAudioContext(2, rate * 19, rate)
    const f = createFoley(ctx, ctx.destination)
    const cues = {0:'go', 48:'join', 96:'split', 136:'miss', 149:'finale'}
    const tick = i => {
      const t = ctx.currentTime
      if (i === 351) {
        f.stop()
        f.stop()
        f.cue('join')
        return
      }
      if (i === 359) {
        const again = createFoley(ctx, ctx.destination)
        again.cue('join')
        again.cue('join')
        again.cue('split')
        again.cue('miss')
        again.cue('go')
        again.stop()
        return
      }
      f.update({
        zone:zones[Math.min(4, Math.floor(i/36))], beat:t/beat,
        speed:i<144 ? 125 : 0, stride:Math.max(0,t-.2)*125/67,
        crowd:Math.min(listeners,Math.floor(t*6)), queue:i>=72&&i<138 ? Math.min(listeners,16) : 0
      })
      if (cues[i]) f.cue(cues[i], listeners ? 33 : undefined)
    }
    tick(0)
    const jobs = []
    for (let i=1;i<=359;i++) {
      jobs.push(ctx.suspend(i/20).then(() => { tick(i); return ctx.resume() }))
    }
    const buf = await ctx.startRendering()
    await Promise.all(jobs)
    const l=buf.getChannelData(0), r=buf.getChannelData(1)
    function meters(from, to) {
      let peak=0, power=0, side=0, n=0
      for (let i=Math.floor(from*rate);i<to*rate;i++) {
        peak=Math.max(peak,Math.abs(l[i]),Math.abs(r[i]))
        power+=l[i]**2+r[i]**2
        side+=(l[i]-r[i])**2
        n++
      }
      return {peak, rms:Math.sqrt(power/(2*n)), side:Math.sqrt(side/n)}
    }
    return {
      all:meters(0,19), before:meters(.36,.43), foot:meters(.44,.53),
      quiet:meters(17.65,17.9), restart:meters(17.95,18), tail:meters(18.1,19),
      clap:meters(19*beat,19*beat+.2),
      final:meters(31*beat,31*beat+.83)
    }
  }
  // With everyone behind the bridge gate, no hands should answer beat two.
  const gate = async queue => {
    const ctx = new OfflineAudioContext(2, rate, rate)
    const f = createFoley(ctx, ctx.destination)
    const tick = () => f.update({zone:'copper', speed:0, beat:ctx.currentTime/beat, crowd:24, queue})
    tick()
    const answer = ctx.suspend(beat+.01).then(() => {tick(); return ctx.resume()})
    const buf = await ctx.startRendering()
    await answer
    let power = 0
    for (let ch=0;ch<2;ch++) {
      const samples=buf.getChannelData(ch)
      for (let i=Math.floor(.55*rate);i<.7*rate;i++) power+=samples[i]**2
    }
    return power
  }
  return [await render(0),await render(36),await gate(24),await gate(0)]
}
"""

if __name__ == "__main__":
    with sync_playwright() as p:
        browser = p.chromium.launch(channel="chrome")
        page = browser.new_page()
        for rate in (44100, 48000):
            solo, full, waiting, crossed = page.evaluate(run, [url, rate])
            for take in (solo, full):
                print(rate, "solo" if take is solo else "full",
                      "peak %.5f rms %.5f finale rms %.5f" %
                      (take["all"]["peak"], take["all"]["rms"], take["final"]["rms"]))
                assert 0 < take["all"]["peak"] < .22
                assert take["all"]["side"] > .001
                assert take["quiet"]["peak"] == take["tail"]["peak"] == 0
                assert take["restart"]["peak"] > .02
            assert solo["foot"]["peak"] > solo["before"]["peak"] * 1.7
            assert full["clap"]["rms"] > 1.5 * solo["clap"]["rms"]
            assert full["final"]["rms"] > 2 * solo["final"]["rms"]
            assert crossed > 1.2 * waiting
        browser.close()
