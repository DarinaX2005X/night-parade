"""Isolated browser DSP checks. Run python tests/music.py with Playwright, Chrome, numpy.
Optional --listen writes evidence/music-route.wav for local listening. No server."""
import argparse
import base64
import wave
from pathlib import Path

import numpy as np
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser()
parser.add_argument('--listen', action='store_true')
parser.add_argument('--mix', action='store_true', help='Also test with adjacent Foley module')
parser.add_argument('--letters', action='store_true', help='Run only the two Night Letters tests')
args = parser.parse_args()
js = """
async ({musicSrc,fxSrc,mode,rate,save}) => {
  const load = code=>import(URL.createObjectURL(new Blob([code],{type:'text/javascript'})));
  const {createMusic}=await load(musicSrc);
  const withFx = mode==='mix';
  const {createFoley}=withFx ? await load(fxSrc) : {};
  const B=60/112;
  if(mode==='pause') {
    const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
    const ctx=new AudioContext();
    const g=ctx.createGain(); g.gain.value=0; g.connect(ctx.destination);
    const m=createMusic(ctx,g);
    await ctx.resume(); m.start(); for(let i=0;i<30 && m.beat()<.23;i++) await wait(80); await ctx.suspend();
    const before=m.beat(); await wait(200); const paused=m.beat();
    await ctx.resume(); await wait(155); const after=m.beat();
    m.stop(); await ctx.close();
    return {before,paused,after};
  }
  // Drive the normal lookahead callback with offline clock steps, independent
  // of CPU speed. Suspend is quantized to Web Audio render blocks.
  const ctx = new OfflineAudioContext(2,Math.ceil(rate*B*50),rate);
  const jobs = new Set();
  const interval=window.setInterval, clear=window.clearInterval;
  window.setInterval = fn => { jobs.add(fn); return fn; };
  window.clearInterval = fn => { jobs.delete(fn); };
  const bus=level=>{
    const g=ctx.createGain(); g.gain.value=level; g.connect(ctx.destination); return g;
  };
  let m=createMusic(ctx,bus(withFx ? .7395 : 1));
  const fx=withFx?createFoley(ctx,bus(1.5)):null;
  let finish, joined=0, reset=false, muted=false;
  function tick() {
    const beat = m.beat();
    const full=mode==='full'||mode==='restart', alone=mode==='drum', reed=mode==='reed';
    const s={
      bass:full||(!alone && !reed && beat>=4),
      brass:full||(!alone && !reed && beat>=9 && (beat<17 || beat>=20)),
      keys:reed||full||(!alone && beat>=13),
      zone:beat<6?'lane':beat<15?'market':beat<20||reed?'copper':beat<28?'quay':'stage',
      previews:reed?{}:{bass:!alone?beat/5:0,brass:!alone&&beat<9?(beat-5)/5:0,keys:!alone?(beat-10)/4:0},
      crowd:alone?0:full?40:Math.floor(Math.min(24,beat)),
      beat,speed:beat<31?123:0,queue:beat>=16&&beat<20?11:0,stride:beat*2
    };
    if(mode==='brass' || mode==='keys') {
      s.letter=mode;
      if(beat<4) Object.assign(s,{bass:false,brass:mode==='brass',keys:mode==='keys',crowd:0,previews:{}});
      if(beat>=6) Object.assign(s,{bass:true,brass:true,keys:true,crowd:30,previews:{}});
    }
    m.update(s);
    fx?.update(s);
    if(withFx) {
      const n=+s.bass + +s.brass + +s.keys;
      if(joined!==n) fx.cue(n>joined?'join':'split');
      joined=n;
    }
    if(mode==='restart') {
      if(!reset && beat>=8.35) {
        m.stop(); m.stop();
        m=createMusic(ctx,ctx.destination); m.update(s); m.start(); reset=true;
      }
      else if(reset && !muted && beat>=6) {m.stop(); muted=true;}
    }
    if(finish===undefined && beat>=(full?31.91:30.38) && !muted) {
      finish=m.finale(); fx?.cue('finale',finish);
      if(finish!==m.finale()) throw Error('curtain moved');
    }
    for(const job of jobs) job();
  }
  tick(); m.start(); fx?.cue('go');
  let pause=ctx.suspend(.037);
  const rendered=ctx.startRendering();
  for(let step=2;step*.037<B*50;step++) {
    await pause; tick(); pause=ctx.suspend(step*.037); await ctx.resume();
  }
  await pause; tick(); await ctx.resume();
  const buf=await rendered;
  window.setInterval=interval; window.clearInterval=clear;
  const channels=[buf.getChannelData(0),buf.getChannelData(1)];
  const stats=[];
  let binary='';
  for(let i=0;i<buf.length;i++) {
    const j=Math.floor(i/rate/B);
    const out=(stats[j]??={peak:0,sum:0,n:0});
    for(const c of channels) {
      const a=c[i];
      if(!Number.isFinite(a)) throw Error('Non-finite PCM');
      out.peak=Math.max(out.peak,Math.abs(a)); out.sum+=a*a; out.n++;
      if(save){
        const w=Math.round(a*32767);
        binary+=String.fromCharCode(w&255,(w>>8)&255);
      }
    }
  }
  return {finish,jobs:jobs.size,stats,audio:btoa(binary)};
}
"""
def check_letter(mode,rate,audio):
    # Match pitched attacks in the solo clue, the full-band arrangement,
    # and both reprises on stage. Frequency projection ignores the drum pulse.
    samples=np.frombuffer(audio,dtype='<i2').reshape(-1,2).mean(axis=1)/32768
    phrase={'brass':[(0,69),(2,69),(3,81),(9,77),(11,74)],
            'keys':[(0,74),(2,72),(3,69),(4,65),(6,62),(10,65),(11,69),(12,74)]}[mode]
    for bar in [0,2,4,6,8,10]:
        levels=[]
        for step,key in phrase:
            start=(4*bar+(step+.18*(step%2))/4)*60/112+.043
            block=samples[round(start*rate):round((start+.060)*rate)]
            window=np.hanning(len(block))
            phase=2j*np.pi*440*2**((key-69)/12)*np.arange(len(block))/rate
            levels.append(2*abs(np.sum(window*block*np.exp(phase)))/sum(window))
        print(mode,'bar',bar+1,np.round(levels,3))
        assert min(levels)>.008

with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome',args=['--autoplay-policy=no-user-gesture-required','--disable-background-networking'])
    print('Chrome',b.version)
    page=b.new_page()
    modes=['pause','route','full','drum','reed','restart']+(['mix'] if args.mix else [])
    for mode in ['brass','keys'] if args.letters else modes:
        save=args.letters or (args.listen and mode in ['route','mix','reed'])
        rate=44100 if mode=='full' else 48000
        data=page.evaluate(js, dict(musicSrc=(root/'src/music.mjs').read_text(encoding='utf-8-sig'),
            fxSrc=(root/'src/foley.mjs').read_text(encoding='utf-8-sig') if mode=='mix' else '',
            mode=mode,rate=rate,save=save))
        if mode=='pause':
            print(mode,data)
            assert 0<data['before']==data['paused']<data['after']
            continue
        stats=data['stats'][:50]
        peaks=np.array([s['peak'] for s in stats])
        rms=np.array([(s['sum']/s['n'])**.5 for s in stats])
        print(mode,rate,'peak %.4f'%max(peaks),'rms %.4f'%np.mean(rms[:46]),
            'bar RMS',np.round(np.sqrt(np.mean(rms[:48].reshape(12,4)**2,axis=1)),3),'tail %.6f'%peaks[-1])
        assert max(peaks)<(.99 if mode=='mix' else .76)
        assert data['jobs']==0
        if mode=='restart':
            assert max(peaks[16:])<1e-6 and peaks[13]>.06
        else:
            assert data['finish']==49 and min(peaks[:46])>.055
            if mode!='mix':
                assert peaks[-1]<.001
        if args.letters:
            check_letter(mode,rate,base64.b64decode(data['audio']))
        if save and args.listen:
            folder='tests' if args.letters else 'evidence'
            with wave.open(str(root/f'{folder}/music-{mode}.wav'),'wb') as out:
                out.setparams((2,2,rate,0,'NONE',''))
                out.writeframes(base64.b64decode(data['audio']))
    b.close()
