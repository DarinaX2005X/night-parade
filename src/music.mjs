// "One Hour Borrowed" · Bellwater street chart, concert pitch.
// Each entry is [sixteenth, MIDI, length in sixteenths, accent, articulation].
// Odd sixteenths lean late. A rest in one line is usually a pickup in another.
const B = 60 / 112;
const offset = n => (n + ((n & 1) ? .18 : 0)) / 4;
const pitch = key => 440 * 2 ** ((key - 69) / 12);
const names = ['bass', 'brass', 'keys'];
const limit = x => Math.max(0, Math.min(1, x || 0));
// The input windows, light cues and music use the same quarter-note clock.
export const exchangeBeats = Object.freeze({
  bass:Object.freeze([0,1,2,3]),
  brass:Object.freeze([0,.5,1,3]),
  keys:Object.freeze([0,1.5,2.5,3])
});
// Pitch indices into the current chord and lengths in beats.
const calls = {
  bass: {notes:[0,2,4,2], lengths:[.72,.58,.84,.56]},
  brass:{notes:[2,4,6,4], lengths:[.32,.32,1.12,.58]},
  keys: {notes:[6,4,2,0], lengths:[1.2,.66,.34,.65]}
};
const tune = [
  [[2,69,1],[3,74,2,1.1],[6,77,3,1,'lift'],[10,76,1],[11,74,3]],
  [[1,70,2],[4,67,5,.95,'fall'],[11,62,1,.7],[12,65,1,.84],[14,67,1]],
  [[2,69,1],[3,74,2,1.1],[6,77,4,1,'lift'],[12,76,1,.9],[14,74,1]],
  [[0,73,6,1,'fall'],[8,69,1,.78],[10,67,1,.83],[11,64,2],[14,61,1,.85]],
  [[0,62,3],[5,65,1,.76],[6,69,3],[10,72,1],[11,74,4,1,'lift']],
  [[1,74,1,.76],[2,77,2],[6,79,4,1,'fall'],[11,77,1,.8],[12,74,2]],
  [[2,69,1],[3,74,2],[6,77,2,1,'lift'],[9,74,1,.75],[10,70,3]],
  [[0,69,1],[2,73,1],[3,76,3,1,'lift'],[8,79,1,.8],[10,76,1],[11,73,3]]
];
const bassLine = [
  [[0,38,4],[5,45,1,.71],[6,50,3],[10,48,2],[14,42,2,.84]],
  [[0,43,5],[6,38,2],[9,41,1,.7],[10,43,3],[14,45,1,.8]],
  [[0,46,4],[5,41,1,.72],[6,50,3],[10,46,1],[12,41,2],[15,46,1,.6]],
  [[0,45,5],[6,40,2],[8,33,3],[12,36,1,.7],[14,37,2]],
  [[0,38,5],[6,45,2],[9,50,1,.8],[10,48,3],[14,45,2]],
  [[0,43,3],[4,38,2],[6,41,3],[10,43,1],[12,45,2],[15,49,1,.6]],
  [[0,46,4],[6,41,2],[8,38,3],[12,41,1,.75],[14,46,1]],
  [[0,45,4],[5,40,1,.75],[6,45,2],[8,43,2],[10,40,2],[12,37,3]]
];
const chords = [
  [53,60,64,69], [53,58,62,69], [53,57,62,65], [55,61,64,69], [53,59,64,69]
];
// Upper reed weaves through the rests in the horn part.
const answer = [
  [[0,65,1],[1,69,1],[13,72,1],[14,69,2]], [[6,65,1],[7,69,2],[10,70,2]],
  [[0,65,1],[1,62,1],[10,69,1],[11,72,2]], [[5,64,1],[6,67,2],[13,69,2],[15,73,1]],
  [[2,64,1],[3,65,2],[8,69,1],[9,67,1]], [[0,70,1],[4,69,2],[14,65,2]],
  [[0,65,2],[8,62,1],[12,65,1],[14,69,2]], [[6,67,2],[12,64,1],[14,61,1],[15,64,1]]
];
const endTune = [
  tune[0], [[1,70,2],[4,67,3],[8,70,1],[10,74,1],[11,77,4,1,'lift']],
  [[0,81,5,1,'lift'],[6,77,2],[9,74,1],[10,70,2],[12,69,2]],
  [[0,73,2],[3,76,1],[4,79,2],[8,74,8,1.08,'bow']]
];
// Night Letters. The same concert pitches sit over Dm9 and Bbmaj7.
// An octave jump after two dry calls vs. a rolling, mirrored staircase.
const letters = {
  brass: [[0,69,1,.96],[2,69,1,.94],[3,81,5,1.09,'lift'],[9,77,2],[11,74,4,1,'fall']],
  keys: [[0,74,2,1.14],[2,72,1],[3,69,1],[4,65,2],[6,62,3,1.2],
         [10,65,1],[11,69,1],[12,74,4,1.16]]
};
const endBass = [
  bassLine[0], bassLine[5], [[0,46,4],[6,41,2],[8,46,2],[10,48,2],[12,50,2],[14,46,2]],
  [[0,45,2],[3,40,1],[4,37,2],[8,38,10,1.14]]
];
const comp = [
  [[0,2,.75],[3,2,1],[8,1,.65],[10,2,1],[14,1,.8]],
  [[2,2,1],[6,2,.78],[11,3,1]],
  [[0,2,.8],[3,2,1],[7,2,.7],[10,2,1],[14,1,.75]],
  [[2,3,.95],[6,2,.83],[10,1,.87],[12,2,1]]
];
const lastComp = [[0,2,.94],[3,1,.68],[4,2,1],[8,8,1.22]];
const roll = [.19,.26,.33,.42,.54,.65,.78,.91];
const room = {lane:.13,market:.24,copper:.32,quay:.10,stage:.39};

// One unaccompanied bar for the player who was promised the opening.
// Sol's left hand joins at the octave turn. Kai plays a high double stop.
const openings = {
  bass: [[0,38,3],[3,45,2],[6,50,2],[8,48,1],[9,45,1],[10,41,1],[12,38,4],[12,50,3,.62]],
  brass: [[0,69,1],[2,74,1],[3,77,5,1,'lift'],[9,81,1],[10,79,1],[11,77,2,1,'fall']],
  keys: [[0,65,1],[1,69,1],[2,72,2],[4,76,2],[6,77,3],[10,76,1],[11,72,1],[12,69,4]]
};
const drumBreak = [
  [0,'foot',.30,1],[0,'skin',.18,.81],[2,'skin',.20,1.29],[3,'wire',.19,1],
  [5,'wire',.095,1.12],[6,'skin',.19,.84],[7,'skin',.13,.78],[8,'foot',.27,.94],
  [10,'skin',.18,.93],[11,'skin',.16,1.25],[12,'wire',.20,1.03],
  [13,'wire',.124,1.18],[14,'wire',.178,1.1],[15,'wire',.196,.98]
];
// An eight-note pitch palette per chord. Lower the line two octaves for Kai.
const colors = [
  [62,65,69,72,74,76,77,81], [62,65,67,70,74,77,79,81],
  [62,65,69,70,74,76,77,81], [61,64,67,69,73,76,79,81]
];
// Each district trades two beats of call for two beats of reply.
// [sixteenth, color, length]. Mara traces the rhythm on the drum shell.
const districts = {
  moon: {lead:'brass', line:[[0,2,2],[2,4,1],[3,6,4],[8,5,2],[10,4,3],[14,2,2]]},
  rail: {lead:'bass', line:[[0,0,1],[1,0,1],[4,2,1],[5,4,2],[8,2,1],[9,2,1],[12,4,1],[13,6,2]]},
  ferry:{lead:'keys', line:[[0,0,5],[5,1,1],[6,2,2],[8,4,4],[12,2,1],[14,1,2]]},
  salt: {lead:'bass', line:[[0,0,3],[3,2,4],[8,4,3],[11,2,2],[14,0,2]]},
  glass:{lead:'keys', line:[[0,1,1],[2,2,1],[4,4,1],[6,6,2],[8,7,4],[12,6,1],[13,4,3]]},
  rain: {lead:'brass', line:[[0,6,2],[2,5,1],[3,4,1],[4,2,2],[6,1,1],[8,4,2],[10,2,1],[11,1,1],[12,0,4]]},
  rope: {lead:'bass', line:[[0,0,2],[3,2,2],[6,0,2],[8,1,2],[11,4,2],[14,2,2]]}
};

// All transients and the reflecting walls are synthesized once per context.
// Fixed noise makes identical takes reproducible, including offline renders.
const kits = new WeakMap();
function makeKit(ctx) {
  if (kits.has(ctx)) return kits.get(ctx);
  let seed = 12259;
  const noise = () => (seed = (Math.imul(seed,1664525) + 1013904223) >>> 0) / 2147483648 - 1;
  const sample = (duration, fn, channels=1) => {
    const buf = ctx.createBuffer(channels, Math.ceil(ctx.sampleRate * duration), ctx.sampleRate);
    for (let c=0;c<channels;c++) {
      const data = buf.getChannelData(c);
      let low = 0, high = 0;
      for (let i=0;i<data.length;i++) {
        const t = i / ctx.sampleRate, n = noise();
        low += .16 * (n-low);
        high += .74 * (n-high);
        data[i] = fn(t,n,low,high,c) * Math.min(1,(duration-t)*200);
      }
    }
    return buf;
  };
  const ring = (t,f,d,s=0) => Math.sin(6.2831853*(t*f + s*(1-Math.exp(-t*80))))*Math.exp(-t*d);
  const kit = {
    foot:sample(.48,(t,n,l,h) => .77*ring(t,71,10,1.02)+.25*ring(t,128,18,.46)+.18*h*Math.exp(-110*t)),
    skin:sample(.26,(t,n,l,h) => .58*ring(t,181,20,.48)+.26*ring(t,288,26,.17)+.24*(l+h)*Math.exp(-43*t)),
    wire:sample(.27,(t,n,l,h) => .32*ring(t,204,28,.29)+.13*ring(t,342,35)+
      (.56*h-.31*l+.2*n)*Math.exp(-19*t)*Math.min(1,t*860)),
    wood:sample(.103,(t,n,l,h) => .49*ring(t,713,53)+.27*ring(t,1258,65)+.21*h*Math.exp(-108*t)),
    sand:sample(.19,(t,n,l,h) => (n-h)*1.7*Math.min(1,t*154)*Math.exp(-34*t)),
    bell:sample(.52,t => .42*ring(t,841,15)+.25*ring(t,1278,11)+.13*ring(t,2411,24)+.11*ring(t,255,32)),
    air:sample(.43,(t,n,l,h) => (h-l)*Math.exp(-8*t)),
    hall:sample(.51,(t,n,l,h,c) => t<.021+c*.007?0:(l+.19*h)*Math.exp(-10*t),2)
  };
  for (const [name,partials] of Object.entries({
    bass:[1,.77,.46,.17,.23,.075,.1,.05,.033,.037],
    brass:[.85,1,.82,.62,.42,.29,.26,.19,.12,.075,.05,.03],
    keys:[1,.29,.38,.13,.16,.072,.11,.037,.058,.04],
    reed:[1,.36,.28,.23,.12,.11,.08,.07,.037]
  })) {
    kit[name] = ctx.createPeriodicWave(new Float32Array(partials.length+1),Float32Array.from([0,...partials]));
  }
  kits.set(ctx,kit);
  return kit;
}

export function createMusic(ctx, destination) {
  const kit = makeKit(ctx);
  function gain(out,value=1) {
    const g = ctx.createGain();
    g.gain.value = value;
    g.connect(out);
    return g;
  }
  function lowpass(out,hz) {
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = hz;
    f.Q.value = -.7;
    f.connect(out);
    return f;
  }
  const master = gain(destination,.94);
  // The collapse must silence the reflections along with the stage.
  const safety = gain(master);
  const mix = gain(safety);
  const backing = gain(mix);
  const send = gain(safety,.13);
  const hall = ctx.createConvolver();
  hall.buffer = kit.hall;
  hall.connect(send);
  mix.connect(hall);
  function strip(position) {
    const p = ctx.createStereoPanner();
    p.pan.value = position;
    p.connect(backing);
    const f = lowpass(p,14000);
    return {input:gain(f,0),pan:p.pan,tone:f.frequency,last:-1,position};
  }
  const band = {bass:strip(-.09),brass:strip(-.22),keys:strip(.26)};
  const drums = gain(backing);
  const playing = new Set();
  let origin, timer, stopped = false, next = 0, curtain = Infinity;
  let zone = 'lane', lift = 0, crossing, letter;
  let district, lastVisit, opener, soloist, rehearsal = false, strain = 0, broken = false;
  let exchange, strikeCount = 0;
  const beat = () => origin == null ? 0 : (ctx.currentTime-origin)/B;
  function update(s) {
    if (stopped) return;
    if (s.broken && !broken) {
      broken = true;
      safety.gain.setTargetAtTime(0,ctx.currentTime,.022);
      clearInterval(timer);
    }
    if (broken) return;
    const danger = limit(s.danger);
    if (Math.abs(danger-strain)>.01 || (danger===0 && strain>0)) {
      safety.gain.setTargetAtTime(1-.6*danger,ctx.currentTime,danger>strain ? .042 : .18);
      strain = danger;
    }
    if (curtain===Infinity) {
      streetTurn(s.exchange,s.strike);
      district = Object.hasOwn(districts,s.district) ? s.district : undefined;
      if (district && district!=='moon') lastVisit = district;
      opener = s.opener==='drum' || names.includes(s.opener) ? s.opener : undefined;
      rehearsal = !!s.rehearsal;
    }
    letter = s.letter==='brass' || s.letter==='keys' ? s.letter : undefined;
    if (s.crowd!=null) lift = limit(s.crowd/22);
    const now = ctx.currentTime;
    const nextZone = Number.isFinite(curtain) ? 'stage' : s.zone || 'lane';
    if (zone !== nextZone) {
      zone = nextZone;
      if (zone==='copper' || zone==='quay') crossing = zone;
      send.gain.setTargetAtTime(room[zone] || .15,now,.21);
    }
    for (const name of names) {
      const strip = band[name], active = !!s[name];
      const near = Number.isFinite(curtain) ? 0 : limit(s.previews?.[name]);
      const level = active ? 1 : .46*near;
      if (Math.abs(level-strip.last)<.007 && (level || strip.last===0)) continue;
      strip.input.gain.setTargetAtTime(level,now,active ? .018 : .048);
      strip.tone.setTargetAtTime(active ? 12500 : 480+1650*near,now,.059);
      strip.pan.setTargetAtTime(strip.position*(active ? 1 : 2.4),now,.068);
      strip.last = level;
    }
  }
  // Remember only pending starts. At a bar boundary we may need to replace
  // a few already queued street notes with the downbeat of the show.
  function queue(src,time,end) {
    src.start(time);
    src.stop(end);
    playing.add({src,time});
  }
  function hit(out, sound, t, vol, rate=1) {
    const src = ctx.createBufferSource();
    src.buffer = kit[sound];
    src.playbackRate.value = rate;
    src.connect(gain(out,vol));
    queue(src,t,t+src.buffer.duration/rate);
  }
  function tone(out,wave,hz,t,end,bend=0,art) {
    const osc = ctx.createOscillator();
    osc.setPeriodicWave(kit[wave]);
    osc.frequency.value = hz;
    osc.detune.setValueAtTime(bend,t);
    osc.detune.linearRampToValueAtTime(0,t+(wave==='bass' ? .024 : .042));
    if (wave==='brass') {
      // Lip vibrato starts after the note has spoken.
      for (let i=t+.16;i<end-.09;i+=.028)
        osc.detune.linearRampToValueAtTime(14*Math.sin((i-t)*33),i);
      if (art==='fall') osc.detune.linearRampToValueAtTime(-270,end);
    }
    osc.connect(out);
    queue(osc,t,end);
  }
  function pluck(t,key,d,v,out=band.bass.input) {
    const g = gain(out,0), hz = pitch(key);
    const f = lowpass(g,1920);
    f.frequency.setValueAtTime(1920,t);
    f.frequency.exponentialRampToValueAtTime(335,t+.14);
    const a = .278*v;
    g.gain.setValueAtTime(0,t);
    g.gain.linearRampToValueAtTime(a,t+.006);
    g.gain.exponentialRampToValueAtTime(.48*a,t+d*.74);
    g.gain.exponentialRampToValueAtTime(.0001,t+d+.09);
    tone(f,'bass',hz,t,t+d+.094,34);
    hit(out,'wood',t,.036*v,.43+key*.003);
  }
  function trumpet(t,key,d,v,art,out=band.brass.input) {
    const g = gain(out,0), hz = pitch(key);
    const f = lowpass(g,560);
    const stop = t+d*.87;
    const end = stop+(art==='bow' ? .24 : .068);
    const a = .191*v;
    g.gain.setValueAtTime(0,t);
    g.gain.linearRampToValueAtTime(a,t+.026);
    g.gain.linearRampToValueAtTime(.77*a,t+.06);
    g.gain.linearRampToValueAtTime((art==='bow' ? .95 : .62)*a,stop);
    g.gain.exponentialRampToValueAtTime(.0001,end);
    f.frequency.setValueAtTime(620,t);
    f.frequency.exponentialRampToValueAtTime(v*3280,t+.028);
    f.frequency.exponentialRampToValueAtTime(art==='bow'?2870 : 1690,stop);
    f.frequency.exponentialRampToValueAtTime(790,end);
    tone(f,'brass',hz,t,end,art==='lift'?-147:-43,art);
    hit(f,'air',t,.105);
  }
  function squeeze(t,key,d,v,solo=false,out=band.keys.input) {
    const g = gain(out,0), hz = pitch(key);
    const a = (solo ? .096 : .045)*v;
    const stop = t+d*.91, end = stop+(d>.6 ? .25 : .078);
    g.gain.setValueAtTime(0,t);
    g.gain.linearRampToValueAtTime(a,t+.027);
    g.gain.linearRampToValueAtTime(a*.74,t+.062);
    g.gain.linearRampToValueAtTime(a*(d>.6?1.22 : .68),stop);
    g.gain.exponentialRampToValueAtTime(.0001,end);
    tone(g,'keys',hz*.997,t,end,-6);
    tone(g,'reed',hz*1.005,t+.003,end,9);
  }
  // Street duets have a separate channel. The musician can play a full
  // phrase at arm's length without joining the walking band or its finale.
  function drumReply(t,key,v,out=mix) {
    const rate = pitch(key-12)/181;
    hit(out,'skin',t,.245*v,rate);
    hit(out,'wood',t,.062*v,rate*.81);
    hit(out,'foot',t,.082*v,1.09);
  }
  function endTurn(restore=true) {
    if (!exchange) return;
    const now = ctx.currentTime;
    exchange.out.gain.setTargetAtTime(0,now,.019);
    backing.gain.cancelScheduledValues(now);
    if (restore) backing.gain.setTargetAtTime(1,now,.065);
    exchange = undefined;
  }
  function streetTurn(cue,strike) {
    if (origin==null) {
      exchange = cue ? {pending:cue} : undefined;
      strikeCount = strike || 0;
      return;
    }
    if (Number.isFinite(strike)) {
      if (exchange?.phase==='call' && strike>strikeCount) {
        // The game judges timing. Even a late or extra tap gets its own hit.
        const idx = Math.min(3,exchange.hits++);
        drumReply(ctx.currentTime,exchange.pitches[idx],1);
      }
      strikeCount = strike;
    }
    if (!cue) {
      // A verdict can be a one-frame signal. Let it finish on audio time.
      if (exchange?.phase==='call' || (exchange && beat()>=exchange.end)) endTurn();
      return;
    }
    const {id,kind,phase,start} = cue;
    if (exchange?.id===id && exchange?.phase===phase) return;
    if (!names.includes(kind) || !Number.isFinite(start) || !['call','answer','decline'].includes(phase)) return;
    endTurn(false);
    const now = ctx.currentTime, out = gain(mix);
    const at = n=>origin+(start+n)*B;
    const length = phase==='call' ? 8 : phase==='answer' ? 4 : 1.25;
    const pattern = exchangeBeats[kind], {notes,lengths} = calls[kind];
    const pitches = pattern.map((n,i)=>colors[Math.floor((start+n)/4)%4][notes[i]]);
    exchange = {id,kind,phase,out,pitches,hits:0,end:start+length};
    backing.gain.setTargetAtTime(phase==='answer' ? .22 : .105,Math.max(now,at(0)-.085),.023);
    // Leave time for the verdict on the next simulation tick without a
    // premature rush of backing instruments in the gap between turns.
    const release = at(length)+(phase==='call' ? .125 : -.04);
    backing.gain.setTargetAtTime(1,Math.max(now,release),.112);
    if (phase==='decline') {
      // Leave the beat open, with only a pair of retreating rim knocks.
      hit(out,'wood',Math.max(now,at(0)),.095,.84);
      hit(out,'wood',Math.max(now,at(.5)),.056,.61);
      return;
    }
    for (let i=0;i<4;i++) {
      const t = Math.max(now,at(pattern[i])), key = pitches[i];
      const d = B*Math.min(lengths[i],4-((start+pattern[i])%4));
      if (kind==='bass') pluck(t,key-24,d,.88,out);
      if (kind==='brass') trumpet(t,key,d,1.21,i===2 ? 'lift' : undefined,out);
      if (kind==='keys') {
        squeeze(t,key,d,1.14,true,out);
        if (i===0) squeeze(t+.007,key-12,d,.76,false,out);
      }
      if (phase==='answer') {
        drumReply(t+.009,key,.76,out);
        if (i===3) hit(out,'bell',t+.005,.098,.86);
      } else {
        // A light shell tap repeats each target during Mara's turn. Only
        // the player's own stroke supplies the body of the drum.
        const guide = Math.max(now,at(pattern[i]+4));
        hit(out,'wood',guide,.099,pitch(key-12)/202);
      }
    }
    if (phase==='call') {
      hit(out,'sand',Math.max(now,at(3.69)),.115,.53);
      hit(out,'sand',Math.max(now,at(3.84)),.16,.76);
    }
  }
  function parade(t,i,bar,show) {
    const play = (sample,v,rate=1,lag=0) => hit(drums,sample,t+lag,v,rate);
    const down = i===0 || i===8;
    if (show && bar===3) {
      // The empty half-beat before the last tutti is deliberate.
      if (i===0 || i===3 || i===4 || i===8) {
        play('foot',i===3 ? .11 : .25);
        play('wire',i===8 ? .20 : .13,1,.007);
      }
      if (i===8) {
        play('bell',.122, .86);
        play('sand',.19,.35);
        play('skin',.116,.77,.012);
      }
      return;
    }
    if (down) play('foot',i===0 ? .241 : .191);
    if (i===6 || (i===11 && !(bar&1))) play('foot',.127,1.14);
    if (i===4 || i===12) {
      play('wire',.167+lift*.031,1,.012);
      play('skin',.078,1.1,.008);
    }
    if (i===3 || i===10 || (i===14 && !(bar&1)))
      play('skin',i===3 ? .143 : .105,i===10 ? .89 : 1.1,.004);
    if (i===7 || i===13 || (i===1 && bar%2)) play('wire',.042,1.19,.01);
    const pickup = !show && Number.isFinite(curtain);
    if ((pickup || bar%4===3 || (show && bar===2)) && i>=12) {
      play('wire',roll[(i-12)*2]*.137,.98+.022*(i-12));
      play('wire',roll[(i-12)*2+1]*.13,1.14,(offset(i+1)-offset(i))*B*.49);
    }
    if (show && crossing!=='copper' && i===0) play('bell',.079,.86);
    // Bring the last crossing back on stage, even after the player leaves it.
    const rhythm = show && crossing ? crossing : zone;
    if (i%2===0 || lift>.55 || rhythm==='quay')
      play('sand',(i%4===2 ? .086 : (i%2 ? .042 : .048))*(1+lift*.31),i%4===2 ? .91 : 1.23,.003);
    if (rhythm==='copper' && [0,3,6,10,12].includes(i))
      play('bell',i===0 ? .091 : .078,i===10?1.14 : .86,.006);
    if (rhythm==='quay' && [2,6,9,14].includes(i)) play('skin',.120,i===9?1.29 : .73);
    if (zone==='market' && [2,5,8,11,14].includes(i)) play('wood',.089,i%2?1.08 : .84,.01);
    if ((lift>.25 || zone==='stage') && [2,7,11,14].includes(i)) play('wood',.065,1.17,.013);
  }
  function openShow(soloist,i,t,dur) {
    if (soloist==='drum') {
      for (const [step,sound,level,rate] of drumBreak) {
        if (step!==i) continue;
        hit(drums,sound,t,level,rate);
        if (i>=12) hit(drums,'wire',t+dur(1)*.51,level*.78,rate*1.12);
      }
      return;
    }
    for (const [step,key,n,v=1,art] of openings[soloist]) {
      if (step!==i) continue;
      if (soloist==='bass') pluck(t,key,dur(n),v*1.2);
      if (soloist==='brass') trumpet(t,key,dur(n),v*1.24,art);
      if (soloist==='keys') squeeze(t,key,dur(n),v*1.1,true);
    }
    if (soloist==='keys' && (i===6 || i===12))
      for (const key of [50,57,60]) squeeze(t+.009,key,dur(3),.91);
  }
  function trade(i,t,bar,dur,place,afterSolo) {
    const {lead,line} = districts[place];
    const present = name=>band[name].last>0;
    // The next player answers the solo. Rehearsing swaps the order on
    // the road and brings both higher voices together on the show answer.
    const available = [...names].sort((a,b)=>band[b].last-band[a].last).filter(present);
    const choose = (role,except) =>
      available.find(n=>n===role && n!==except && band[n].last>=.16) ||
      available.find(n=>n!==except) || available[0];
    let first = choose(afterSolo ? (soloist==='brass' ? 'keys' : 'brass') : lead);
    let second = choose(afterSolo ? soloist : first==='brass' ? 'keys' : 'brass',first);
    if (rehearsal && !afterSolo) [first,second] = [second,first];
    const voice = i<8 ? first : second;
    const chord = bar%4;
    if (voice!=='bass' && present('bass')) {
      for (const [step,key,n,v=1] of bassLine[bar])
        if (step===i) pluck(t+.004,key,dur(Math.min(n,8-i%8)),v*.86);
    }
    if (voice!=='keys' && present('keys') && (i===2 || i===10))
      for (const key of chords[chord].slice(0,3)) squeeze(t+.006,key,dur(2),.74);
    for (const [step,c,n] of line) {
      if (step!==i) continue;
      const key = colors[chord][c];
      hit(drums,'wood',t+.004,voice ? .06 : .148,.68+c*.085);
      if (!voice) {
        hit(drums,'skin',t,.132,.71+c*.093);
        continue;
      }
      if (voice==='bass') pluck(t+.004,key-24,dur(n),1.1);
      if (voice==='keys') squeeze(t+.007,key,dur(n),1.08,true);
      if (voice==='brass') trumpet(t+.012,key,dur(n),1,n>=3 ? 'lift' : undefined);
      if (afterSolo && rehearsal && i>=8) {
        const harmony = colors[chord][c>=2 ? c-2 : c+2];
        if (voice!=='keys' && present('keys')) squeeze(t+.014,harmony,dur(n),.72,true);
        else if (voice!=='brass' && present('brass')) trumpet(t+.009,harmony,dur(n),.74);
      }
    }
  }
  function writeStep(step,time) {
    const show = step>=curtain;
    const i = step%16;
    const bar = show ? Math.floor((step-curtain)/16) : Math.floor(step/16)%8;
    const last = show && bar===3;
    const dur = n => (offset(i+n)-offset(i))*B;
    const place = district || 'moon';
    if (show && soloist && bar===0) return openShow(soloist,i,time,dur);
    parade(time,i,bar,show);
    if (show && soloist && bar===1) return trade(i,time,bar,dur,lastVisit || place,true);
    if (!show && !letter) {
      if (rehearsal && opener && bar%4===0 && (opener==='drum' || band[opener].last===1)) {
        // Rehearse the actual D minor entrance, with Mara keeping time.
        return openShow(opener,i,time,dur);
      }
      if ((place!=='moon' || rehearsal) && bar%2===1) return trade(i,time,bar,dur,place,false);
    }
    // A distant part is on the same chart and clock as its close counterpart.
    for (const [s,key,n,v=1] of (show?endBass:bassLine)[bar])
      if (s===i && band.bass.last>0) pluck(time+.004,key,dur(n),v);
    // Only the addressee can answer. Keep the other soloist out of the
    // way of the clue, and let the usual call and response fill alternate bars.
    const reply = letter && bar%2===0 && band[letter].last>0;
    if (reply) {
      for (const [s,key,n,v=1,art] of letters[letter]) {
        if (s!==i) continue;
        if (letter==='brass') trumpet(time+.011,key,dur(n),v,art);
        else squeeze(time+.010,key,dur(n),v,true);
      }
      if (band[letter].last>=.12) {
        if (band.keys.last>0 && (i===3 || i===8 || i===14))
          chords[bar%4].slice(0,3).forEach((key,j)=>squeeze(time+.004*j,key,dur(2),.64));
        if (letter==='keys' && band.brass.last>0 && i===8)
          trumpet(time+.011,65,dur(2),.68);
        return;
      }
    }
    // With no horn nearby, Sol takes the melody in the right hand.
    const solo = band.brass.last<.16;
    for (const [s,key,n,v=1,art] of (show?endTune:tune)[bar]) {
      if (s!==i) continue;
      if (band.brass.last>0 && !(reply && letter==='brass')) trumpet(time+.011,key,dur(n),v,art);
      if (solo && band.keys.last>0 && !(reply && letter==='keys')) squeeze(time+.010,key,dur(n),v,true);
    }
    if (band.keys.last<=0 || (reply && letter==='keys')) return;
    for (const [s,n,v] of last ? lastComp : comp[bar%4]) {
      if (s!==i) continue;
      const notes = chords[last && i===8?4:bar%4];
      notes.forEach((key,j)=>squeeze(time+.004*j,key,dur(n),v));
    }
    if (!last && !solo) for (const [s,key,n] of answer[bar])
      if (s===i) squeeze(time+.012,key,dur(n),.93,true);
    if (last && !solo && i===8) squeeze(time+.014,74,dur(8),.87,true);
  }
  function pump() {
    if (stopped || broken || origin==null) return;
    const now = ctx.currentTime;
    for (const note of playing) if (note.time<=now) playing.delete(note);
    // Skip missed steps after a long stalled frame. Phase comes from audio time.
    next = Math.max(next,Math.floor((now-origin)/B*4)-1);
    while (next < curtain+64) {
      const time = origin+offset(next)*B;
      if (time>now+.145) return;
      if (time>=now-.036) writeStep(next,Math.max(now,time));
      next++;
    }
    clearInterval(timer);
  }
  function start() {
    if (origin!=null || stopped) return;
    origin = ctx.currentTime;
    if (exchange?.pending && !broken) {
      const cue = exchange.pending;
      exchange = undefined;
      streetTurn(cue,strikeCount);
    }
    if (!broken) timer = setInterval(pump,38);
    pump();
  }
  function finale() {
    if (curtain===Infinity && !stopped && !broken) {
      if (origin==null) start();
      endTurn();
      if (opener) soloist = opener==='drum' || band[opener].last===1 ? opener : 'drum';
      curtain = 16*(1+Math.floor(beat()/4));
      const at = origin+curtain*B/4;
      if (next>curtain) {
        for (const note of playing) if (note.time>=at) note.src.stop(ctx.currentTime);
        next = curtain;
      }
      update({letter,danger:strain,...Object.fromEntries(names.map(name=>[name,band[name].last===1]))});
      pump();
    }
    return curtain/4 + 17;
  }
  function stop() {
    if (stopped) return;
    stopped = true;
    clearInterval(timer);
    const now = ctx.currentTime;
    master.gain.setValueAtTime(master.gain.value,now);
    master.gain.linearRampToValueAtTime(0,now+.035);
    for (const note of playing) if (note.time>now) note.src.stop(now);
    playing.clear();
    // Let a suspended context complete its fade on resume as well.
    const tail = ctx.createBufferSource();
    tail.buffer = kit.wood;
    tail.connect(gain(master,0));
    tail.onended = () => master.disconnect();
    tail.start(now);
  }
  return {start,update,finale,stop,beat};
}
