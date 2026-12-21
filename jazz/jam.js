// Live sounds only. The recording has its own player and never enters this graph.
(() => {
  let ctx, bus, master, noise, level = 1;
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

  function play(kind, midi = 60, velocity = 1) {
    if (!ctx) init();
    if (!ctx) return;
    if (ctx.state !== "running") ctx.resume().catch(() => {});
    if (!level || !clamp(velocity)) return;
    const t = ctx.currentTime;
    const pitch = Number.isFinite(midi) ? Math.max(21, Math.min(108, midi)) : 60;
    const f = 440 * 2 ** ((pitch - 69) / 12);
    const voice = ctx.createGain();
    voice.gain.value = clamp(velocity);
    voice.connect(bus);
    const sources = [];
    let flutterDepth;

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
      if (kind === "guitar") {
        // A slight upward bend followed by the fretting hand's vibrato.
        osc.detune.setValueCurveAtTime([-49, -15, 0, 4, 11, 3, -6, 2, 10, 1, -7, 2, 9, 2, -5, 0], t, .64);
      }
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
      case "meow": {
        // The upper harmonics brighten as the kitten opens its mouth, then
        // fade back to a nasal hum as the pitch tumbles down.
        const hz = random(497, 590), length = random(.54, .74);
        const call = [.69, .76, .77, .8, .88, .99, 1.07, 1.06, 1.11, 1.094, 1.1, 1.06, 1.07, 1.02, .99, .86, .79, .71, .64, .59, .55];
        sing(hz, call, .129, [0, .51, .43, .8, .91, 1, .89, .93, .84, .63, .3, 0], length);
        sing(hz * 2, call, .123, [0, .07, .09, .42, 1, .85, .82, .6, .32, .14, 0], length);
        sing(hz * 3, call, .071, [0, .12, .57, 1, .78, .35, .09, 0, 0], length);
        sing(hz * 4, call, .044, [0, .18, .85, 1, .3, .11, 0, 0, 0], length);
        sing(hz, call, .085, [0, .12, .47, .83, 1, .91, .68, .37, .09, 0], length, 0, "sawtooth");
        brush(1650, .19, length, 0, .137, 880);
        break;
      }
      case "rustle":
        // The first leaf brushes its neighbours. The last few flicks die away.
        brush(740, .51, .49, 0, .078, 1550);
        brush(1560, .42, .44, .091, .079, 680);
        for (let i = 0; i < 9; i++) {
          brush(random(1580, 4320), .23 - i * .017, random(.079, .173), i * .041 + random(0, .025), .019);
        }
        break;
      case "wood":
        tone(f, .24, .37, .002, f * 1.08, .017);
        tone(f * 2.76, .144, .235, .001);
        tone(f * 5.41, .065, .092, .001);
        brush(random(820, 1530), .48, .06);
        break;
      case "pour":
        // A little stream, bubbling higher as the cup fills, then the rim rings.
        brush(1480, .34, .72, 0, .17, 2690);
        brush(840, .39, .52, .17, .12, 1260);
        for (let i = 0; i < 13; i++) {
          const hz = random(530, 980) + i * 61;
          tone(hz, random(.055, .126), .124, .003, hz * .57, .028, i * .043 + random(0, .024));
        }
        strike(.56, 1372, .088, .49, .001);
        strike(.56, 3190, .033, .26, .001);
        break;
      case "twinkle":
      case "chime": {
        const star = kind === "twinkle";
        const intervals = star ? [0, 7, 12, 19, 24] : [12, 7, 9, 0, 12];
        const times = star ? [0, .07, .137, .197, .253] : [0, .16, .24, .40, .49];
        const tempo = random(.94, 1.06);
        for (const [i, step] of intervals.entries()) {
          const hz = root * 2 * 2 ** (step / 12);
          const at = times[i] * tempo;
          strike(at, hz, star ? .122 - i * .012 : .121, star ? .82 : 1.2);
          strike(at, hz * (star ? 2.72 : 2.01), star ? .031 : .057, .43);
          if (!star) {
            strike(at, hz * 4.07, .031, .21);
            brush(2680, .18, .053, at);
          }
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
      case "paper":
        brush(2940, .44, .286, 0, .037, 1050);
        for (let i = 0; i < 9; i++) {
          brush(random(1740, 5210), random(.22, .51), random(.035, .08), i * .028 + random(0, .011));
        }
        tone(930, .232, .207, .002, 310, .032, .29);
        brush(983, .59, .085, .29);
        break;
      case "boing": {
        const hz = random(285, 355);
        const spring = [.55, 1.97, 1.2, .74, 1.46, .81, 1.19, .9, 1.09, .96, 1.03, 1];
        const ring = [0, 1, .69, .55, .4, .26, .19, .117, .07, .02, 0];
        sing(hz, spring, .257, ring, .55);
        sing(hz * 2.28, spring, .093, ring, .55);
        brush(1140, .37, .086);
        break;
      }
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
        // Two nearly unison strings, a warm octave and a brief tine at the attack.
        tone(f, .19, 1.93);
        tone(f * 1.003, .094, 1.35, .008);
        tone(f * 2.002, .106, .92);
        tone(f * 3.006, .043, .6);
        tone(f * 5.015, .044, .26);
        tone(f * 7.041, .021, .14);
        brush(1600, .085, .066);
        break;
      case "bass":
        tone(f, .37, 1.28, .009, f * 1.06, .038);
        tone(f * 2, .21, .96, .006, f * 2.09);
        tone(f * 3, .108, .61);
        tone(f * 4.01, .064, .35);
        brush(610, .31, .112);
        break;
      case "guitar":
        tone(f, .209, 1.46, .009);
        tone(f * 2, .115, 1.17, .004);
        tone(f * 3, .113, .92);
        tone(f * 5, .042, .52);
        tone(f * 6.005, .021, .27);
        brush(2100, .195, .072);
        break;
      case "kick":
        tone(54, .52, .58, .003, 153, .07);
        tone(103, .135, .225, .002, 260, .029);
        brush(980, .2, .054);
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
      case "cup":
        tone(1372, .099, .52, .001);
        tone(1381, .044, .46, .001);
        tone(3190, .035, .25, .001);
        brush(1220, .21, .036);
        break;
      case "switch":
        brush(2020, .33, .064);
        brush(975, .45, .088, .042);
        break;
      case "purr":
        // A breath with a throaty, fluttering trill.
        tone(131, .113, 1.25, .18, 115, .29);
        tone(255, .049, 1.07, .137, 232, .29);
        brush(410, .54, 1.34, 0, .172);
        brush(1180, .17, 1.32, 0, .237);
        const flutter = ctx.createOscillator();
        flutter.frequency.setValueAtTime(24, t);
        flutter.frequency.linearRampToValueAtTime(29, t + .5);
        flutterDepth = ctx.createGain();
        flutterDepth.gain.value = voice.gain.value * .62;
        flutter.connect(flutterDepth).connect(voice.gain);
        flutter.start(t);
        flutter.stop(t + 1.35);
        sources.push(flutter);
        break;
      default:
        voice.disconnect();
        return;
    }

    // Fade the oldest note before stopping its sources. Short drum hits leave
    // the set as soon as they finish, without stealing longer melody notes.
    if (voices.size >= 14) voices.values().next().value();
    function release() {
      voices.delete(release);
      voice.gain.setTargetAtTime(0, ctx.currentTime, .004);
      flutterDepth?.gain.setTargetAtTime(0, ctx.currentTime, .004);
      for (const source of sources) source.stop(ctx.currentTime + .024);
    }
    voices.add(release);
    let active = sources.length;
    for (const source of sources) source.onended = () => {
      if (--active === 0) {
        voice.disconnect();
        voices.delete(release);
      }
    };
  }

  window.jam = {play, volume};
})();
