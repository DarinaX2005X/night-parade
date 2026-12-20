"""Isolated Web Audio checks. Run with Playwright, Chrome and numpy.
--listen writes ignored WAVs beside the test for local audition. No server."""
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
parser.add_argument('--tour', action='store_true', help='Test districts, commitments, rehearsal and collapse')
parser.add_argument('--street', action='store_true', help='Test calls, delayed taps, verdicts and re-entry')
args = parser.parse_args()
js = """
async ({musicSrc,fxSrc,mode,rate,save}) => {
  const load = code=>import(URL.createObjectURL(new Blob([code],{type:'text/javascript'})));
  const {createMusic,exchangeBeats}=await load(musicSrc);
  const withFx = mode==='mix';
  const {createFoley}=withFx ? await load(fxSrc) : {};
  const B=60/112;
  if(mode==='pause') {
    const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
    const ctx=new AudioContext();
    const g=ctx.createGain(); g.gain.value=0; g.connect(ctx.destination);
    const m=createMusic(ctx,g);
    await ctx.resume();
    // A headless Chrome audio sink may not tick on its first cold resume.
    // Start the test interval only after the hardware clock advances.
    for(let i=0;i<50 && !ctx.currentTime;i++){
      await wait(80);
      if(i===15 && !ctx.currentTime){await ctx.suspend(); await ctx.resume();}
    }
    if(!ctx.currentTime) throw Error('Chrome audio clock did not start');
    m.start();
    for(let i=0;i<30 && m.beat()<.23;i++) await wait(80);
    await ctx.suspend();
    const before=m.beat(); await wait(200); const paused=m.beat();
    await ctx.resume();
    for(let i=0;i<30 && m.beat()<=paused;i++) await wait(80);
    const after=m.beat();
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
    const tour=mode.startsWith('tour-');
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
    if(tour) {
      const part=mode.split('-')[1];
      const east=['rail','ferry','salt','moon'], west=['glass','rain','rope','moon'];
      const route=part==='keys'||part==='bass' ? west : east;
      const opener=part==='missing'||part==='rehearsal'||part==='broken'?'brass':part;
      // Return to Low Moon before the show. Freeze the commitment even
      // when the external promise is cleared on entering the stage.
      Object.assign(s,{opener:beat<31?opener:undefined,rehearsal:part==='rehearsal',
        district:route[Math.min(3,Math.floor(beat/8))],bass:true,keys:true,
        brass:part!=='missing'||beat<30,crowd:22,previews:{},zone:'lane'});
      if(part==='broken') {
        s.danger=beat>6?1:0;
        s.broken=beat>10.45;
        muted=s.broken;
      }
    }
    if(mode.startsWith('street-')) {
      const kind=mode.slice(7);
      const pattern=exchangeBeats[kind];
      // First a musician who has not joined, then a call in the full band.
      Object.assign(s,{brass:beat>=16,keys:beat>=16,bass:beat>=16,crowd:beat>=16?22:0,previews:{}});
      s.strike=pattern.filter(n=>beat>=6+n+.13).length;
      if(beat>=1.54 && beat<10.06) s.exchange={id:6,kind,start:2,phase:'call'};
      if(beat>=10.06 && beat<10.24) s.exchange={id:6,kind,start:11,phase:'answer'};
      if(beat>=17.52 && beat<26.08) s.exchange={id:7,kind,start:18,phase:'call'};
      if(beat>=26.08 && beat<26.26) s.exchange={id:7,kind,start:27,phase:'decline'};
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
  const trace=[];
  if(mode.startsWith('tour-')) {
    // Sparse samples from the same clock positions in each take. Equal
    // loudness can hide different notes, so compare the waveforms too.
    for(let i=0;i<50*256;i++) trace.push(Math.round(channels[0][Math.floor(i*rate*B/256)]*32767));
  }
  return {finish,jobs:jobs.size,stats,trace,audio:btoa(binary)};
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

def check_street(mode,rate,audio):
    pcm=np.frombuffer(audio,dtype='<i2').reshape(-1,2).mean(axis=1)/32768
    beat=rate*60/112
    # Fixture offsets and concert pitches independent of the exported chart.
    times,call,answer={
      'street-bass': ([0,1,2,3],[38,45,50,43],[38,43,49,43]),
      'street-brass':([0,.5,1,3],[69,74,77,74],[69,74,79,73]),
      'street-keys': ([0,1.5,2.5,3],[77,74,67,62],[77,73,67,61])
    }[mode]
    def clip(t,start,end):
        return pcm[round(t*beat+start*rate):round(t*beat+end*rate)]
    def power(t,midi):
        # The split tuning of Sol's held F produces a beat minimum near
        # 90 ms. Measure the sustained portion after that initial swell.
        x=clip(t,.127,.215) if mode=='street-keys' and midi==77 else clip(t,.046,.134)
        w=np.hanning(len(x))
        phase=2j*np.pi*440*2**((midi-69)/12)*np.arange(len(x))/rate
        return 2*abs(sum(x*w*np.exp(phase)))/sum(w)
    for base,notes in ((2,call),(11,answer)):
        energies=[power(base+t,n) for t,n in zip(times,notes)]
        print(mode,base,'note strengths',np.round(energies,3))
        assert min(energies)>.009
    taps=[max(abs(clip(6+t,.069,.145))) for t in times]
    guides=[max(abs(clip(22+t,0,.05))) for t in times]
    print('late taps',np.round(taps,3),'guide only',np.round(guides,3))
    assert min(taps)>.095 and min(guides)>.018 and max(guides)<.15

with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome',args=['--autoplay-policy=no-user-gesture-required','--disable-background-networking'])
    print('Chrome',b.version)
    page=b.new_page()
    modes=['pause','route','full','drum','reed','restart']+(['mix'] if args.mix else [])
    if args.letters:
        modes=['brass','keys']
    if args.tour:
        modes=['tour-'+s for s in ('brass','keys','bass','drum','missing','rehearsal','broken')]
    if args.street:
        modes=['street-'+s for s in ('bass','brass','keys')]
    levels={}
    trace={}
    for mode in modes:
        save=args.letters or args.street or (args.listen and (args.tour or mode in ['route','mix','reed']))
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
        levels[mode]=rms
        if args.tour:
            trace[mode]=np.array(data['trace']).reshape(50,256)/32767
        if args.street:
            assert data['finish']==49 and min(peaks[30:46])>.055 and peaks[-1]<.001
            assert np.mean(rms[22:26])<np.mean(rms[29:32])*.3
            check_street(mode,rate,base64.b64decode(data['audio']))
        elif mode=='tour-broken':
            assert peaks[10]>.02 and max(peaks[11:])<.0001
        elif mode=='restart':
            assert max(peaks[16:])<1e-6 and peaks[13]>.06
        else:
            assert data['finish']==49 and min(peaks[:46])>.055
            if mode!='mix':
                assert peaks[-1]<.001
        if mode in ('brass','keys'):
            check_letter(mode,rate,base64.b64decode(data['audio']))
        if save and args.listen:
            with wave.open(str(root/f'tests/music-{mode}.wav'),'wb') as out:
                out.setparams((2,2,rate,0,'NONE',''))
                out.writeframes(base64.b64decode(data['audio']))
    if args.tour:
        # Check four contrasting opening bars and an absent player falling
        # back to the drum, plus the rehearsed response and danger attenuation.
        diff=lambda a,b:np.mean((a-b)**2)**.5
        solos=[trace['tour-'+n][33:36] for n in ('brass','keys','drum','bass')]
        for i,a in enumerate(solos):
            for b2 in solos[:i]:
                assert diff(a,b2)>.02
        assert diff(trace['tour-missing'][34:36],solos[2][1:])<.0001
        east,west=trace['tour-brass'],trace['tour-keys']
        for start in (5,13,21):
            assert diff(east[start:start+3],west[start:start+3])>.02
        assert diff(east[28:31],west[28:31])<.0001
        assert diff(east[37:40],trace['tour-rehearsal'][37:40])>.01
        assert np.allclose(levels['tour-broken'][7:10]/levels['tour-brass'][7:10],.4,atol=.001)
    b.close()
