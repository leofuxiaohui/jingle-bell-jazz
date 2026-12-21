// Share a jam (the owner, 2026-12-20: "add similar share function for jam"). Record plays the song from the start and
// keeps every note you play, with its time on the song's clock; the link carries them after #jam=, with the view you
// started on and an optional message. A friend opens it at /for-you, presses Play the jam and hears your notes over the
// song, each one played again at its time: its pitch comes from the song's chord at that moment, so it sounds as yours
// did. Nothing is sent to the site but the link, when it's made short (/api/link).
(() => {
  // Each thing a note can be, by its place in this list (one byte in the link). Never reorder: old links name these.
  const NAMES = ['window','tree','piano','bass','poster','room','cat','lamp','cup','paper','boing','chime','plant',
    'stool','bulbs','star','kick','tom','snare','floorTom','cymbal','crash','hat','tambourine','roomGuitar','ring',
    'guitar','view'];
  const MAX = 900, WORDS = 60, KEY = 'jazz:jam';
  const sheet = $('jamSheet'), card = $('forYou'), pill = $('recording'), status = $('jamStatus');
  let recording = null, replay = null, mine = null;

  // ---- the link ----------------------------------------------------------------------------------------------------
  const clean = words => String(words || '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, WORDS);
  function encode({view, words, notes}) {
    const text = new TextEncoder().encode(clean(words)), out = [1, view, text.length, ...text];
    let at = 0;
    for (const [t, name, index] of [...notes].sort((a, b) => a[0] - b[0])) {
      let d = Math.max(0, Math.round(t * 100) - at); at += d;
      while (d > 127) { out.push((d & 127) | 128); d >>= 7; }  // the gap since the last note, in 1/100 s
      out.push(d, name, index);
    }
    return btoa(String.fromCharCode(...out)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function decode(code) {
    try {
      const b = Uint8Array.from(atob(code.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
      if (b[0] !== 1 || b[1] > 2) return null;
      const n = b[2], words = clean(new TextDecoder().decode(b.slice(3, 3 + n))), notes = [];
      let i = 3 + n, at = 0;
      while (i < b.length && notes.length < MAX) {
        let d = 0, shift = 0;
        while (b[i] & 128) { d |= (b[i++] & 127) << shift; shift += 7; }
        d |= b[i++] << shift; at += d;
        const name = b[i++], index = b[i++];
        if (name === undefined || index === undefined || !NAMES[name]) return null;
        notes.push([at / 100, name, index]);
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
  // player.js and playroom.js call this for every note, the solo's record and Room, and the scenery button.
  window.jamNote = (name, index = 0) => {
    if (!recording || replay) return;
    const id = NAMES.indexOf(name);
    if (id < 0) return;
    recording.notes.push([music.currentTime, id, Math.max(0, Math.min(255, index | 0))]);
    if (recording.notes.length >= MAX) stop();
  };
  function setView(v) { while (viewIndex !== v) changeView(); }
  // A jam is one pass of the song: Repeat goes off while one records or plays, so it ends.
  function once() { music.loop = false; $('repeat').setAttribute('aria-pressed', 'false'); }
  async function record() {
    stopReplay();
    sheet.close();
    card.hidden = true;
    if (soloMode) leave();
    recording = {view: viewIndex, words: $('jamWords').value, notes: []};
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
    if (!jam.notes.length) { invite('Nothing played yet. Record again and tap an instrument', 4500); return; }
    mine = jam;
    try { localStorage.setItem(KEY, encode(mine)); } catch {}
    open();
  }
  pill.onclick = stop;
  music.addEventListener('ended', () => { if (recording) stop(); });

  // ---- playing a jam back ----------------------------------------------------------------------------------------------
  async function play(jam, done) {
    stopReplay();
    if (soloMode) leave();
    setView(jam.view);
    replay = {jam, k: 0, done};
    once();
    music.currentTime = 0;
    try { await music.play(); } catch { replay = null; return; }
    step();
  }
  function step() {
    if (!replay) return;
    const {jam} = replay, t = music.currentTime;
    if (t < (jam.notes[replay.k - 1]?.[0] ?? 0) - .3) replay.k = jam.notes.findIndex(n => n[0] >= t);  // sought back
    if (replay.k < 0) replay.k = jam.notes.length;
    while (replay.k < jam.notes.length && jam.notes[replay.k][0] <= t) {
      const [, id, index] = jam.notes[replay.k++], name = NAMES[id];
      if (name === 'poster') scene('user');
      else if (name === 'room') leave();
      else if (name === 'view') changeView();
      else perform(name, index);
    }
    if (music.ended) { const {done} = replay; replay = null; done?.(); return; }
    // A timer aimed at the next note, at most 40 ms away, keeps each note within a few ms of its time (an animation
    // frame is only every 16 ms, and slows to one a second where the page is hidden).
    const next = jam.notes[replay.k]?.[0], wait = next === undefined || music.paused ? 40 : (next - t) * 1000 / music.playbackRate;
    clearTimeout(replay.timer);
    replay.timer = setTimeout(step, Math.max(0, Math.min(40, wait)));
  }
  function stopReplay() { if (replay) clearTimeout(replay.timer); replay = null; }
  music.addEventListener('ended', () => { if (replay) step(); });

  // ---- the Share sheet ----------------------------------------------------------------------------------------------
  function open() {
    hideTip();
    const has = !!mine;
    $('jamNone').hidden = has;
    $('jamReady').hidden = !has;
    status.textContent = '';
    if (has) {
      const last = mine.notes.reduce((m, n) => Math.max(m, n[0]), 0);
      $('jamSummary').textContent = `Your jam: ${mine.notes.length} note${mine.notes.length === 1 ? '' : 's'}, the last at ${clock(last)}.`;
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
