// Live sounds only. The recording has its own player and never enters this graph.
(() => {
  let ctx, bus, master, noise, level = 1;
  const settings = {guitar:'nylon', piano:'grand', lowDrums:1};
  const voices = new Set();
  const clamp = value => Math.max(0, Math.min(1, Number(value) || 0));
  const random = (lo, hi) => lo + (hi - lo) * Math.random();

  function init() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    ctx = new Audio({latencyHint: "interactive"});
    master = ctx.createGain();
    master.gain.value = level;
    master.connect(ctx.destination);

    // A soft ceiling for chords and fast sweeps, with no look-ahead latency.
    bus = ctx.createWaveShaper();
    bus.curve = Float32Array.from({length: 1025}, (_, i) => .79 * Math.tanh((i - 512) / 370));
    bus.connect(master);
    noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }

  function volume(value) {
    level = clamp(value);
    if (master) master.gain.setTargetAtTime(level, ctx.currentTime, .006);
  }

  // Pre-recorded notes are embedded as mono PCM. Decode each one once,
  // on first use, so a local HTML file works even without fetch().
  const sounds = new Map();
  const vibrating = new Map();
  const take = {};
  function recorded(id, encoded) {
    if (!sounds.has(id)) {
      const bytes = atob(encoded);
      const buf = ctx.createBuffer(1, bytes.length/2, window.instrumentSamples.rate);
      const data = buf.getChannelData(0);
      for(let i=0;i<data.length;i++) {
        const word = bytes.charCodeAt(i*2) | bytes.charCodeAt(i*2+1)<<8;
        data[i] = (word<<16>>16)/32768;
      }
      sounds.set(id,buf);
    }
    const source = ctx.createBufferSource();
    source.buffer = sounds.get(id);
    return source;
  }

  function sample(kind, pitch, string, soft) {
    const style=settings[kind];
    const layer=soft && style==='nylon' ? 'guitarSoft' : 'guitar';
    const bank = kind==='piano'
      ? (style==='grand' ? window.instrumentSamples.piano : window.keysSamples[style])
      : (style==='nylon' ? window.instrumentSamples[layer] : window.electricSamples[style])[string];
    const base = Object.keys(bank).map(Number).reduce((a,b)=>
      Math.abs(a-pitch)<=Math.abs(b-pitch) ? a : b);
    const source = recorded([kind,style,layer,string,base].join('-'),bank[base]);
    source.playbackRate.value = 2**((pitch-base)/12);
    return source;
  }

  // A short noisy, voiced groove for the turntable. The two directions have
  // independent buffers, so scratching never seeks or pauses the AAC player.
  const groove = [];
  function cut(direction) {
    if(!groove.length) {
      const rate = 24000;
      const buf = ctx.createBuffer(1,rate*.78,rate);
      const pcm = buf.getChannelData(0);
      let phase = 0, prev = 0;
      for(let i=0;i<pcm.length;i++) {
        const t = i/rate;
        phase += 2*Math.PI*(156+5*Math.sin(t*22))/rate;
        const rough = random(-1,1);
        const voice = Math.sin(phase*4)+.6*Math.sin(phase*5)+.7*Math.sin(phase*9)+.28*Math.sin(phase*15);
        pcm[i] = .122*voice+.24*rough+.075*prev;
        prev = rough;
      }
      const reverse = ctx.createBuffer(1,pcm.length,rate);
      reverse.getChannelData(0).set(pcm);
      reverse.getChannelData(0).reverse();
      groove.push(buf,reverse);
    }
    const src=ctx.createBufferSource();
    src.buffer=groove[direction<0?1:0];
    return src;
  }

  let lastScratch;

  function unlock() {
    if (!ctx) init();
    if (ctx && ctx.state !== "running") ctx.resume().catch(() => {});
  }

  function play(kind, midi = 60, velocity = 1, string = 0, delay = 0, soft = false) {
    unlock();
    if (!ctx || !level || !clamp(velocity)) return;
    const t = ctx.currentTime+delay;
    const pitch = Number.isFinite(midi) ? Math.max(21, Math.min(108, midi)) : 60;
    const f = 440 * 2 ** ((pitch - 69) / 12);
    const voice = ctx.createGain();
    voice.gain.value = clamp(velocity);
    voice.connect(bus);
    const sources = [];
    let resonator;

    function envelope(source, node, peak, duration, attack, at, offset = 0) {
      const env = ctx.createGain();
      env.gain.setValueAtTime(0, at);
      env.gain.linearRampToValueAtTime(peak, at + attack);
      env.gain.exponentialRampToValueAtTime(.0001, at + duration);
      node.connect(env).connect(voice);
      if (offset) source.start(at, offset);
      else source.start(at);
      source.stop(at + duration);
      sources.push(source);
    }

    function tone(hz, peak, duration, attack = .004, startHz = hz, glide = .055, delay = 0) {
      if (hz >= ctx.sampleRate * .45) return;
      const at = t + delay;
      const osc = ctx.createOscillator();
      osc.frequency.setValueAtTime(startHz, at);
      if (startHz !== hz) osc.frequency.exponentialRampToValueAtTime(hz, at + glide);
      envelope(osc, osc, peak, duration, attack, at);
    }

    function strike(delay, hz, peak, duration, attack = .002) {
      tone(hz, peak, duration, attack, hz, 0, delay);
    }

    // Follow a pitch and amplitude contour together. Schedule the entire gesture
    // on the audio clock so even the short calls survive a busy animation frame.
    function sing(hz, pitches, peak, levels, duration, delay = 0, waveform = "sine") {
      const at = t + delay;
      const osc = ctx.createOscillator(), env = ctx.createGain();
      osc.type = waveform;
      osc.frequency.setValueCurveAtTime(pitches.map(p => p * hz), at, duration);
      env.gain.setValueCurveAtTime(levels.map(v => v * peak), at, duration);
      osc.connect(env).connect(voice);
      osc.start(at);
      osc.stop(at + duration);
      sources.push(osc);
    }

    function brush(hz, peak, duration, delay = 0, attack = .002, endHz = hz, q = 1.1) {
      const hiss = ctx.createBufferSource();
      hiss.buffer = noise;
      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(hz, t + delay);
      if (hz !== endHz) filter.frequency.exponentialRampToValueAtTime(endHz, t + delay + duration);
      filter.Q.value = q;
      hiss.connect(filter);
      envelope(hiss, filter, peak, duration, attack, t + delay, Math.random() * .3);
    }

    // Fold the current chord tone into a fixed octave for small tuned objects.
    const root = 261.6256 * 2 ** ((pitch % 12) / 12);

    switch (kind) {
      case "rustle":
        // The first leaf brushes its neighbours. The last few flicks die away.
        brush(740, .51, .49, 0, .078, 1550);
        brush(1560, .42, .44, .091, .079, 680);
        for (let i = 0; i < 9; i++) {
          brush(random(1580, 4320), .23 - i * .017, random(.079, .173), i * .041 + random(0, .025), .019);
        }
        break;
      case "meow":
      case "purr":
      case "cup":
      case "santa":
      case "fire":
      case "kick":
      case "floorTom":
      case "block":
      case "clap":
      case "snap":
      case "shaker": {
        const choices=window.rhythmSamples[kind] || window.cozySamples[kind];
        const index=take[kind]??0;
        take[kind]=(index+1)%choices.length;
        const src=recorded(kind+index,choices[index]);
        const trim={block:.72,clap:1.58,snap:1.56,shaker:.78,
          meow:.67,purr:1.07,cup:.64,santa:.85,fire:.57,kick:.94,floorTom:1.04};
        voice.gain.value*=trim[kind];
        if(kind==='kick' || kind==='floorTom') {
          voice.gain.value*=settings.lowDrums;
          // Keep a little sub-bass under the recorded beater and stick.
          if(kind==='kick')tone(54,.24,.39,.004,122,.052);
        } else if(window.cozySamples[kind]) {
          // Avoid stacking repeated laughs, purrs or crackles on top of each other.
          resonator={meow:'cat',purr:'cat',santa:'hat',cup:'tea',fire:'lamp'}[kind];
          vibrating.get(resonator)?.(t);
          vibrating.set(resonator,release);
        }
        src.playbackRate.value=random(.987,1.013);
        if(kind==='kick') {
          // Bring out the beater on speakers that roll off the fundamental.
          const attack=ctx.createBiquadFilter();
          attack.type='highshelf';
          attack.frequency.value=520;
          attack.gain.value=3.5;
          src.connect(attack).connect(voice);
        } else src.connect(voice);
        src.start(t);
        sources.push(src);
        break;
      }
      case "twinkle": {
        const tempo = random(.94,1.06);
        for (const [i,step] of [0,7,12,19,24].entries()) {
          const hz=root*2*2**(step/12);
          const at=[0,.07,.137,.197,.253][i]*tempo;
          strike(at,hz,.122-i*.012,.82);
          strike(at,hz*2.72,.031,.43);
        }
        break;
      }
      case "sleigh":
        for (const delay of [0, .076, .256, .322]) {
          brush(6380, .226, .218, delay);
          for (const bell of [1570, 2412, 3130, 3665, 4280]) {
            const hz = bell * random(.985, 1.015);
            strike(delay + random(0, .018), hz, random(.033, .062), .56);
          }
        }
        break;
      case "wind":
        brush(470, .72, 1.29, 0, .255, 1330, 1.9);
        brush(random(920, 1210), .51, .98, .18, .225, 410, 3.1);
        brush(3400, .136, .84, .04, .165, 1760);
        break;
      case "aurora":
        for (const ratio of [1, 1.006, 1.5, 2, 3.002]) {
          const hz = root * ratio;
          sing(hz, [.983, .998, 1, 1.004, 1], .065, [0, .85, 1, .7, .31, .12, .03, 0], 1.4, random(0, .09));
        }
        brush(1660, .16, 1.35, 0, .34, 2940);
        break;
      case "firework":
        sing(random(1460, 1810), [.22, .34, .53, .82, 1], .103, [0, .9, 1, .86, .59, 0], .35);
        brush(1430, .254, .38, 0, .042, 4410);
        tone(95, .263, .53, .004, 205, .082, .34);
        brush(636, .67, .47, .34, .006);
        for (let i = 0; i < 14; i++) {
          brush(random(2240, 5900), .4 - i * .018, random(.044, .104), .357 + i * .033 + random(0, .026));
        }
        break;
      case "piano":
      case "guitar": {
        const source = sample(kind,pitch,string,soft);
        if(kind==='guitar') {
          // A fresh pick damps only the string being struck, leaving the others ringing.
          vibrating.get(string)?.(t);
          vibrating.set(string,release);
          resonator=string;
        }
        // Keep the recorded hammer and pick transients. Hold the pitch
        // steady and let each room recording ring out to its own release.
        const gain = ctx.createGain();
        gain.gain.value = (kind==="piano" ? .89 : .88)*random(.93,1);
        source.connect(gain).connect(voice);
        source.start(t);
        sources.push(source);
        break;
      }
      case "scratch": {
        lastScratch?.();
        lastScratch=release;
        const swipe = (sign, offset, length, speed) => {
          const src = cut(sign), at = t+offset;
          const filter = ctx.createBiquadFilter();
          filter.type = 'bandpass';
          filter.Q.value = .77;
          const low = sign>0 ? .44 : .26;
          const rate = src.playbackRate;
          rate.setValueAtTime(low,at);
          rate.linearRampToValueAtTime(speed,at+length*(sign>0 ? .34 : .54));
          rate.linearRampToValueAtTime(.17,at+length);
          filter.frequency.setValueAtTime(480,at);
          filter.frequency.exponentialRampToValueAtTime(1400*speed,at+length*.44);
          filter.frequency.exponentialRampToValueAtTime(350,at+length);
          const amp=ctx.createGain();
          amp.gain.setValueAtTime(0,at);
          amp.gain.linearRampToValueAtTime(1.02,at+.009);
          amp.gain.setValueAtTime(.94,at+length*.67);
          amp.gain.linearRampToValueAtTime(0,at+length);
          src.connect(filter).connect(amp).connect(voice);
          src.start(at,.09);
          src.stop(at+length+.004);
          sources.push(src);
        };
        if (midi===0) {
          const speed=random(1.18,1.46);
          swipe(1,0,.134,speed);
          swipe(-1,.127,.185,speed*.81);
        } else {
          const speed=Math.min(2.3,Math.abs(midi));
          swipe(Math.sign(midi),0,.09+.054*speed,speed);
        }
        break;
      }
      case "bass":
        tone(f, .37, 1.28, .009, f * 1.06, .038);
        tone(f * 2, .21, .96, .006, f * 2.09);
        tone(f * 3, .108, .61);
        tone(f * 4.01, .064, .35);
        brush(610, .31, .112);
        break;
      case "tom":
        tone(f * 1.1, .36, .68, .003, f * 1.58, .083);
        tone(f * 1.75, .125, .45, .002, f * 2.15);
        brush(1200, .22, .079);
        break;
      case "snare":
        tone(175, .225, .32, .002, 247, .04);
        tone(322, .102, .16);
        brush(1750, .565, .37);
        brush(5200, .34, .42, .009);
        break;
      case "tambourine":
        for (const hz of [3650, 4133, 6810, 6960]) tone(hz, .027, .25);
        brush(7700, .27, .34, .004);
        brush(8400, .235, .23, .05);
        brush(6300, .164, .22, .09);
        break;
      case "hat":
        brush(9000, .32, .158);
        brush(6100, .22, .125);
        tone(5790, .023, .097);
        break;
      case "cymbal":
        brush(8250, .218, 1.57, 0, .009);
        brush(5600, .145, 1.05);
        for (const hz of [2189, 3498, 4693, 5750, 6960]) tone(hz, .022, .82);
        break;
      case "bell":
        tone(f, .134, 1.74);
        tone(f * 2.006, .046, 1.21);
        tone(f * 2.76, .036, .84);
        tone(f * 4.08, .02, .45);
        break;
      case "switch":
        brush(2020, .33, .064);
        brush(975, .45, .088, .042);
        break;
      default:
        voice.disconnect();
        return;
    }

    // Fade the oldest note before stopping its sources. Short drum hits leave
    // the set as soon as they finish, without stealing longer melody notes.
    if (voices.size >= 14) voices.values().next().value();
    function release(at=ctx.currentTime) {
      if (!voices.delete(release)) return;
      voice.gain.setTargetAtTime(0, at, .004);
      for (const source of sources) source.stop(at + .024);
    }
    voices.add(release);
    let active = sources.length;
    for (const source of sources) source.onended = () => {
      if (--active === 0) {
        voice.disconnect();
        if (lastScratch===release) lastScratch=undefined;
        if (vibrating.get(resonator)===release) vibrating.delete(resonator);
        voices.delete(release);
      }
    };
  }

  window.jam = {play, volume, settings, unlock};
})();
