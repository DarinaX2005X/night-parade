"""Exercise the actual Web Audio graph in headless Chrome. No server or audio device."""
import base64
import io
import sys
import wave
from pathlib import Path
from playwright.sync_api import sync_playwright

module = Path(__file__).resolve().parents[1] / "src" / "foley.mjs"
url = "data:text/javascript;base64," + base64.b64encode(module.read_bytes()).decode()
bridge = "data:text/javascript;base64," + base64.b64encode(module.with_name("bridge.mjs").read_bytes()).decode()
crossing = r"""
async ([url, bridge, mode, listen]) => {
  const {createFoley} = await import(url)
  const {createBridge} = await import(bridge)
  const deck = createBridge()
  const districts = ['moon','glass','rail','ferry','salt','rain','rope']
  const tour = mode === 'tour'
  const rate = listen ? 16000 : 48000
  const ctx = new OfflineAudioContext(2, (tour ? 11.2 : 6) * rate, rate)
  const start = performance.now()
  const f = createFoley(ctx, ctx.destination)
  const startup = performance.now()-start
  let moment, lost
  const lead = {x:-235,y:645,kind:'drum',joined:true}
  const fans = Array.from({length:8},(_,i)=>({x:-232,y:634+i*8,kind:'fan',joined:true}))
  function tick(i) {
    const t = i/20
    const district = tour ? districts[Math.floor(i/32)] : 'moon'
    if (!tour) {
      const retreat = mode==='retreat' && t>=2
      lead.x = t<.5 || retreat ? 0 : -235
      const n = retreat || t<1.25 ? 0 : t<2 ? 3 : 8
      deck.step(.05,lead,fans.slice(0,n))
      if (deck.state==='breaking') moment ??= ctx.currentTime
      if (deck.state==='lost') lost ??= ctx.currentTime
    }
    const state={zone:tour?'lane':'copper',district,shift:tour?Math.floor(i/80):0,
      speed:tour?125:0,beat:t*112/60,crowd:tour||mode==='retreat'?0:12,queue:0,bridge:tour?null:deck}
    f.update(state)
    if (mode==='repeat') f.update(state)
    if (mode==='cancel' && moment!=null) f.stop()
  }
  tick(0)
  const jobs=[]
  for(let i=1;i<(tour ? 224 : 120);i++) {
    jobs.push(ctx.suspend(i/20).then(()=>{ tick(i); return ctx.resume() }))
  }
  const buf = await ctx.startRendering()
  await Promise.all(jobs)
  const left=buf.getChannelData(0), right=buf.getChannelData(1)
  function rms(at,duration) {
    let power=0, n=0
    for(let i=Math.round(at*rate); i<Math.round((at+duration)*rate); i++) {
      power+=left[i]**2+right[i]**2
      n++
    }
    return Math.sqrt(power/(2*n))
  }
  let peak=0, data=''
  for (let i=0;i<left.length;i++) {
    peak=Math.max(peak,Math.abs(left[i]),Math.abs(right[i]))
    if (listen) {
      const sample=Math.round((left[i]+right[i])*65534)
      data+=String.fromCharCode(sample&255,(sample>>8)&255)
    }
  }
  const startFall = moment ?? 2.25
  return {startup,moment,lost,peak,pcm:btoa(data),
    energy: tour ? districts.map((_,i)=>rms(i*1.6,1.6)) :
      [rms(.59,.44),rms(1.48,.42), ...[0,.35,.95,1.30,2.1,3.24].map(t=>rms(startFall+t,.18))]}
}
"""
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
        if "--listen" in sys.argv:
            # Pipe the audition to a WAV reader. No recording is loaded by the game.
            with wave.open(sys.stdout.buffer, "wb") as wav:
                wav.setparams((1, 2, 16000, 0, "NONE", ""))
                frames = [page.evaluate(crossing, [url, bridge, mode, True])["pcm"]
                          for mode in ("fall", "tour")]
                wav.writeframes(b"".join(map(base64.b64decode, frames)))
            browser.close()
            sys.exit()
        takes = {}
        for mode in ("fall", "repeat", "cancel", "retreat", "tour"):
            take = takes[mode] = page.evaluate(crossing, [url, bridge, mode, False])
            print(mode, "peak %.5f rms" % take["peak"], [round(x,5) for x in take["energy"]])
            assert 0 < take["peak"] < .205
        fall = takes["fall"]
        assert 3.19 < fall["lost"] - fall["moment"] < 3.21
        assert max(abs(a-b) for a,b in zip(takes["repeat"]["energy"],fall["energy"])) < 1e-5
        assert max(takes["cancel"]["energy"][3:]) == 0
        assert takes["retreat"].get("moment") is None
        light, heavy, crack, tear, splash, wave2, debris, end = fall["energy"]
        assert heavy > light and min(crack,tear,splash,wave2) > 2 * debris > end
        assert max(takes["retreat"]["energy"][3:]) < light
        assert min(takes["tour"]["energy"]) > .001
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
