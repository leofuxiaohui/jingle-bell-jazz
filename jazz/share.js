// Share a jam (the owner, 2026-12-20: "add similar share function for jam"). Record plays the song from the start and
// keeps everything you play, with its time on the song's clock; the link carries it after #jam=, with the view you
// started on, the guitar and piano tones you chose and an optional message. A friend opens it at /for-you, presses
// Play the jam and hears it over the song, each note played again at its time: its pitch comes from the song's chord
// at that moment, so it sounds as yours did. Nothing is sent to the site but the link, when it's made short (/api/link).
//
// The room's own scripts come in as the owner makes them (scripts/jazz_port.py), so this file listens from outside:
// it wraps the room's play functions (perform, strum, a pick across the strings, scratch, the shaker held, the
// scenery button) and keeps only the outermost call, since a strum or a tap calls the others itself.
(() => {
  // Each thing a jam can hold, by its place in this list (one byte in the link). Never reorder: old links name these.
  const NAMES = ['window','tree','piano','bass','poster','room','cat','lamp','cup','paper','boing','chime','plant',
    'stool','bulbs','star','kick','tom','snare','floorTom','cymbal','crash','hat','tambourine','roomGuitar','ring',
    'guitar','view','santaHat','strum','pick','scratch','hold','free','sounds'];
  const GUITARS = ['nylon','electric','jazz'], PIANOS = ['grand','upright','electric'];
  const MAX = 900, WORDS = 60, KEY = 'jazz:jam';
  const sheet = $('jamSheet'), card = $('forYou'), pill = $('recording'), status = $('jamStatus');
  let recording = null, replay = null, mine = null;

  // ---- the link ----------------------------------------------------------------------------------------------------
  const clean = words => String(words || '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, WORDS);
  // Version 2: [2, view, message length, message, then per note: the gap since the last one in 1/100 s (7 bits a
  // byte), what it is, its key or string, and its strength in 1/100]. Version 1 had no strength byte.
  function encode({view, words, notes}) {
    const text = new TextEncoder().encode(clean(words)), out = [2, view, text.length, ...text];
    let at = 0;
    for (const [t, name, index, strength] of [...notes].sort((a, b) => a[0] - b[0])) {
      let d = Math.max(0, Math.round(t * 100) - at); at += d;
      while (d > 127) { out.push((d & 127) | 128); d >>= 7; }
      out.push(d, name, index, strength);
    }
    return btoa(String.fromCharCode(...out)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function decode(code) {
    try {
      const b = Uint8Array.from(atob(code.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
      const v = b[0];
      if ((v !== 1 && v !== 2) || b[1] > 2) return null;
      const n = b[2], words = clean(new TextDecoder().decode(b.slice(3, 3 + n))), notes = [];
      let i = 3 + n, at = 0;
      while (i < b.length && notes.length < MAX) {
        let d = 0, shift = 0;
        while (b[i] & 128) { d |= (b[i++] & 127) << shift; shift += 7; }
        d |= b[i++] << shift; at += d;
        const name = b[i++], index = b[i++], strength = v === 1 ? 100 : b[i++];
        if (name === undefined || index === undefined || strength === undefined || !NAMES[name]) return null;
        notes.push([at / 100, name, index, strength]);
      }
      return notes.length ? {view: b[1], words, notes} : null;
    } catch { return null; }
  }
  const forYou = () => new URL('for-you.html', location.href).href;
  const link = jam => forYou() + '#jam=' + encode(jam);

  // Short, as the tree's and the card's links are (workshop/links.py): /s/ and 8 letters. The repo blanks SHORT.
  const SHORT = '';
  const made = new Map(), ready = new Map();
  function shorten(url) {
    if (!SHORT || !/^https?:$/.test(location.protocol)) return Promise.resolve(url);
    if (!made.has(url)) {
      const u = new URL(url);
      made.set(url, fetch(SHORT, {method: 'POST', headers: {'content-type': 'application/json'},
        body: JSON.stringify({url: u.pathname + u.search + u.hash})})
        .then(r => r.ok ? r.json() : Promise.reject(Error(r.status)))
        .then(j => { const s = location.origin + j.url; ready.set(url, s); return s; })
        .catch(() => url));
    }
    return made.get(url);
  }

  // ---- recording -----------------------------------------------------------------------------------------------------
  const byte = x => Math.max(0, Math.min(255, Math.round(x)));
  const sounds = () => Math.max(0, GUITARS.indexOf(jam.settings.guitar)) * 4 + Math.max(0, PIANOS.indexOf(jam.settings.piano));
  function keep(name, index = 0, strength = 100, later = 0) {  // strength: 0 to 255, in 1/100
    if (!recording || replay) return;
    const now = sounds();
    if (now !== recording.sounds) { recording.sounds = now; keep('sounds', now); }  // a tone chosen mid-jam
    recording.notes.push([music.currentTime + later, NAMES.indexOf(name), byte(index), byte(strength)]);
    if (recording.notes.length >= MAX) stop();
  }
  // Only the outermost call is kept: a strum picks six strings and a tap on the record scratches it.
  let depth = 0;
  function listen(fn, note) {
    const inner = window[fn];
    window[fn] = function (...a) {
      if (!depth) note(...a);
      depth++;
      try { return inner.apply(this, a); } finally { depth--; }
    };
  }
  listen('perform', (name, index = 0, pos, velocity = 1) => NAMES.includes(name) && keep(name, index, velocity * 100));
  listen('strum', (direction = 1) => keep('strum', direction < 0 ? 1 : 0));
  listen('pickGuitarString', (frets, i, velocity, delay = 0, soft = false) => keep('pick', i + (soft ? 8 : 0), velocity * 100, delay));
  listen('scratch', (amount = 0, angle = 0) => keep('scratch', (amount + 2.5) * 40, Math.max(-127, Math.min(127, angle)) + 128));
  listen('changeView', () => keep('view'));
  listen('holdShaker', id => { if (!shakerHolds.has(id)) keep('hold'); });
  // The green present shakes while it's held: keep when it's let go too.
  const JAM = 'jam';  // the shaker a jam holds as it plays back
  const drop = shakerHolds.delete.bind(shakerHolds), clear = shakerHolds.clear.bind(shakerHolds);
  shakerHolds.delete = id => {
    const held = shakerHolds.has(id) && id !== JAM;
    const gone = drop(id);
    if (held && !shakerHolds.size) keep('free');
    return gone;
  };
  shakerHolds.clear = () => { if ([...shakerHolds].some(id => id !== JAM)) keep('free'); clear(); };

  function setView(v) { while (viewIndex !== v) changeView(); }
  // Each present and toy steps through the chord on every tap: start both counts from nothing, so a jam played back
  // rings the same notes as when it was made.
  function fresh() { counts.clear(); tapCount = 0; pets = 0; }
  // A jam is one pass of the song: Repeat goes off while one records or plays, so it ends.
  function once() { music.loop = false; $('repeat').setAttribute('aria-pressed', 'false'); }
  async function record() {
    stopReplay();
    sheet.close();
    card.hidden = true;
    recording = {view: viewIndex, words: $('jamWords').value, notes: [], sounds: -1};
    fresh();
    once();
    music.currentTime = 0;
    try { await music.play(); } catch {}
    pill.hidden = false;
    hideInvite();
    tick();
  }
  function tick() {
    if (!recording) return;
    pill.querySelector('span').textContent = 'Recording ' + clock(music.currentTime);
    setTimeout(tick, 250);
  }
  function stop() {
    if (!recording) return;
    const jam = recording;
    recording = null;
    pill.hidden = true;
    music.pause();
    jam.notes = jam.notes.filter(n => NAMES[n[1]] !== 'sounds' || jam.notes.some(m => NAMES[m[1]] !== 'sounds'));
    if (!jam.notes.length) { invite('Nothing played yet. Record again and tap an instrument', 4500); return; }
    mine = jam;
    try { localStorage.setItem(KEY, encode(mine)); } catch {}
    open();
  }
  pill.onclick = stop;
  music.addEventListener('ended', () => { if (recording) stop(); });
  // How many notes a jam holds, for its summary: not the tone it chose, the scenery or holding the shaker.
  const played = jam => jam.notes.filter(n => !['sounds', 'hold', 'free', 'view'].includes(NAMES[n[1]]));

  // ---- playing a jam back ----------------------------------------------------------------------------------------------
  let theirs = null;  // the listener's own tones, put back when a jam ends
  async function play(jam, done) {
    stopReplay();
    setView(jam.view);
    theirs = {guitar: window.jam.settings.guitar, piano: window.jam.settings.piano};
    replay = {jam, k: 0, done};
    fresh();
    once();
    music.currentTime = 0;
    try { await music.play(); } catch { stopReplay(); return; }
    step();
  }
  function sound([, id, index, strength]) {
    const name = NAMES[id], v = strength / 100;
    if (name === 'view') changeView();
    else if (name === 'strum') strum(index ? -1 : 1);
    else if (name === 'pick') pickGuitarString(fingering(), index & 7, v, 0, index > 7);
    else if (name === 'scratch') scratch(index / 40 - 2.5, strength - 128);
    else if (name === 'hold') holdShaker(JAM);
    else if (name === 'free') shakerHolds.delete(JAM);
    else if (name === 'sounds') {
      window.jam.settings.guitar = GUITARS[index >> 2] || 'nylon';
      window.jam.settings.piano = PIANOS[index & 3] || 'grand';
    } else if (name !== 'room' && name !== 'ring' && name !== 'guitar') perform(name, index, undefined, v || 1);
  }
  function step() {
    if (!replay) return;
    const {jam} = replay, t = music.currentTime;
    if (t < (jam.notes[replay.k - 1]?.[0] ?? 0) - .3) replay.k = jam.notes.findIndex(n => n[0] >= t);  // sought back
    if (replay.k < 0) replay.k = jam.notes.length;
    while (replay.k < jam.notes.length && jam.notes[replay.k][0] <= t) sound(jam.notes[replay.k++]);
    if (music.ended) { const {done} = replay; stopReplay(); done?.(); return; }
    // A timer aimed at the next note, at most 40 ms away, keeps each note within a few ms of its time (an animation
    // frame is only every 16 ms, and slows to one a second where the page is hidden).
    const next = jam.notes[replay.k]?.[0], wait = next === undefined || music.paused ? 40 : (next - t) * 1000 / music.playbackRate;
    clearTimeout(replay.timer);
    replay.timer = setTimeout(step, Math.max(0, Math.min(40, wait)));
  }
  function stopReplay() {
    if (replay) clearTimeout(replay.timer);
    replay = null;
    shakerHolds.delete(JAM);
    if (theirs) { Object.assign(window.jam.settings, {guitar: theirs.guitar, piano: theirs.piano}); theirs = null; }
  }
  music.addEventListener('ended', () => { if (replay) step(); });

  // ---- the Share sheet ----------------------------------------------------------------------------------------------
  function open() {
    hideTip();
    const has = !!mine;
    $('jamNone').hidden = has;
    $('jamReady').hidden = !has;
    status.textContent = '';
    if (has) {
      const notes = played(mine), last = notes.reduce((m, n) => Math.max(m, n[0]), 0);
      $('jamSummary').textContent = `Your jam: ${notes.length} note${notes.length === 1 ? '' : 's'}, the last at ${clock(last)}.`;
      shorten(link({...mine, words: $('jamWords').value}));
    }
    if (!sheet.open) sheet.showModal();
  }
  $('shareJam').onclick = open;
  $('recordJam').onclick = $('recordAgain').onclick = record;
  $('hearJam').onclick = () => { sheet.close(); play(mine, open); };
  $('jamClose').onclick = () => sheet.close();
  sheet.addEventListener('click', e => {
    const r = sheet.getBoundingClientRect();
    if (e.target === sheet && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)) sheet.close();
  });
  // The phone's share sheet needs the press itself, so it takes the short link only if it's back: make it as soon as
  // the typing stops, and again when the box loses focus (pressing Share does that first).
  let typing;
  const early = () => mine && shorten(link({...mine, words: $('jamWords').value}));
  $('jamWords').addEventListener('input', () => {
    try { localStorage.setItem(KEY + ':words', $('jamWords').value); } catch {}
    clearTimeout(typing);
    typing = setTimeout(early, 250);
  });
  $('jamWords').addEventListener('change', early);
  $('sendJam').onclick = async () => {
    const long = link({...mine, words: $('jamWords').value});
    let url = ready.get(long) || long;
    const data = {url, title: 'A jam for you 🎷', text: clean($('jamWords').value) || 'Press play to hear it.'};
    if (matchMedia('(pointer: coarse)').matches && navigator.share && (!navigator.canShare || navigator.canShare(data))) {
      try { await navigator.share(data); }
      catch (e) { if (e?.name !== 'AbortError') status.textContent = 'Sharing didn’t open. Try Share jam link again.'; }
      return;
    }
    try {
      url = await Promise.race([shorten(long), new Promise(go => setTimeout(() => go(ready.get(long) || long), 1500))]);
      await navigator.clipboard.writeText(url);
      status.textContent = 'Link copied. Paste it in a message to a friend.';
    } catch {
      status.textContent = 'Copy this link: ' + url;
    }
  };

  // ---- a jam someone sent ---------------------------------------------------------------------------------------------
  try {
    mine = decode(localStorage.getItem(KEY) || '');
    $('jamWords').value = localStorage.getItem(KEY + ':words') || '';
  } catch {}
  const sent = decode((location.hash.match(/[#&]jam=([\w-]+)/) || [])[1] || '');
  if (sent) {
    $('forWords').textContent = sent.words;
    $('forWords').hidden = !sent.words;
    card.hidden = false;
    hideInvite();
    $('playJam').onclick = () => {
      card.hidden = true;
      play(sent, () => {
        $('playJam').hidden = true;
        $('makeOwn').hidden = false;
        card.hidden = false;
        $('makeOwn').focus({preventScroll: true});
      });
    };
    $('makeOwn').onclick = () => location.assign('./');
    $('playJam').focus({preventScroll: true});
  }
  window.jamShare = {encode, decode, NAMES};  // for the tests and the UAT
})();
