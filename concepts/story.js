(function () {
  'use strict';
  const root = document.documentElement, mo = root.classList.contains('mo');
  const nav = document.querySelector('.nav'), heroCta = document.getElementById('hero-cta');
  const onScroll = () => {
    if (!nav) return;
    nav.classList.toggle('is-solid', scrollY > 8);
    if (heroCta) nav.classList.toggle('show-cta', heroCta.getBoundingClientRect().bottom < 0);
  };

  // The story: progress through the section drives one picture.
  const story = document.querySelector('.s-story'), film = story && story.querySelector('.film');
  const pic = film && film.querySelector('.pic');
  const cl = (x) => Math.max(0, Math.min(1, x));
  const drive = () => {
    if (!mo || !film || getComputedStyle(film).display === 'none') return;
    const r = story.getBoundingClientRect(), span = r.height - innerHeight;
    const p = cl(-r.top / span);
    root.style.setProperty('--hp', cl(scrollY / (innerHeight * .55)).toFixed(3));
    pic.style.setProperty('--in', cl(1.15 - r.top / innerHeight).toFixed(3));
    pic.style.setProperty('--ring', cl(p / 0.1).toFixed(3));
    pic.style.setProperty('--rec', cl((p - 0.2) / 0.14).toFixed(3));
    pic.style.setProperty('--pin', cl((p - 0.4) / 0.08).toFixed(3));
    pic.style.setProperty('--cmp', cl((p - 0.6) / 0.1).toFixed(3));
    film.style.setProperty('--app', cl((p - 0.8) / 0.12).toFixed(3));
    const s = Math.min(5, Math.floor(p * 5) + 1);
    if (film.dataset.s !== String(s)) film.dataset.s = s;
  };
  let raf = 0;
  const tick = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; onScroll(); drive(); }); };
  addEventListener('scroll', tick, { passive: true }); addEventListener('resize', tick); onScroll(); drive();
  // Keyboard: tabbing to a play button brings its scene into view.
  if (film) film.querySelectorAll('.pls.live .pl').forEach((b) => b.addEventListener('focus', () => {
    if (!mo || film.dataset.s === '4') return;
    const top = story.getBoundingClientRect().top + scrollY, span = story.offsetHeight - innerHeight;
    scrollTo({ top: top + span * 0.7, behavior: 'instant' });
  }));

  // Who it's for: a tap lights that person's tools.
  const who = document.querySelector('.s-who');
  if (who) {
    const line = who.querySelector('.who-line'), lock = document.querySelector('.lock');
    who.querySelectorAll('.who').forEach((b) => b.addEventListener('click', () => {
      const on = b.getAttribute('aria-pressed') !== 'true', k = b.dataset.who;
      who.querySelectorAll('.who').forEach((x) => x.setAttribute('aria-pressed', x === b && on ? 'true' : 'false'));
      if (on) who.dataset.who = k; else delete who.dataset.who;
      who.querySelectorAll('.tools li').forEach((li) => li.classList.toggle('hi', on && li.dataset.for.split(' ').includes(k)));
      if (lock) lock.classList.toggle('lit', on && k === 'parent');
      line.textContent = on ? b.dataset.line : '';
    }));
  }

  // Sound, only on a tap.
  const hosts = [...document.querySelectorAll('.pic')];
  const btns = [...document.querySelectorAll('[data-show]')];
  const status = document.querySelector('[data-cmp-status]');
  const cmp = hosts[0];
  let ac = null, bus = null, playing = null, voices = [], endT = 0;
  const NOTE = { G3: 196, A3: 220, B3: 246.94, C4: 261.63, D4: 293.66, E4: 329.63, 'F#4': 369.99, G4: 392, A4: 440, B4: 493.88, C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, 'F#5': 739.99, G5: 783.99 };
  // [note, beats] for bars 1 to 4; bass under each bar.
  // [note, beats] for bars 1 to 5; bar 5 is the ringed bar ("Quieter here.").
  const MEL = [['D5',1],['G4',.5],['A4',.5],['B4',.5],['C5',.5],['D5',1],['G4',1],['G4',1],['E5',1],['C5',.5],['D5',.5],['E5',.5],['F#5',.5],['G5',1],['G4',1],['G4',1],
               ['C5',1],['D5',.5],['C5',.5],['B4',.5],['A4',.5]];
  const RING = 16;
  const BASS = [[['G3','B3','D4'],2],[['A3'],1],[['B3'],3],[['C4'],3],[['B3'],3],[['A3'],3]];
  const ensure = () => {
    if (ac) return true;
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
    ac = new AC(); bus = ac.createGain(); bus.gain.value = .5;
    const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3600;
    const rv = ac.createConvolver(), len = ac.sampleRate * 1.6, ir = ac.createBuffer(2, len, ac.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3); }
    rv.buffer = ir; const wet = ac.createGain(); wet.gain.value = .22;
    bus.connect(lp); lp.connect(ac.destination); lp.connect(rv); rv.connect(wet); wet.connect(ac.destination);
    return true;
  };
  const tone = (f, t, dur, vel) => {
    const g = ac.createGain(); g.connect(bus);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.32 * vel, t + .006); g.gain.exponentialRampToValueAtTime(.0008, t + Math.max(.5, dur * 1.8));
    [[1, 'sine', 1], [2, 'triangle', .28], [3, 'sine', .08]].forEach(([h, type, a]) => {
      const o = ac.createOscillator(), og = ac.createGain(); o.type = type; o.frequency.value = f * h; og.gain.value = a;
      o.connect(og); og.connect(g); o.start(t); o.stop(t + Math.max(.6, dur * 2)); voices.push(o);
    });
  };
  const perform = (kind) => {
    const r = (() => { let x = 7; return () => (x = (x * 16807) % 2147483647) / 2147483647; })();
    const steady = kind === 'tonight', beat = steady ? .46 : .66;
    let t = ac.currentTime + .08, bt = t;
    MEL.forEach(([n, b], i) => {
      if (!steady && i === 8) t += .7;                     // loses the place after bar 2
      if (!steady && n === 'F#5') { tone(NOTE.F5, t, .25, .5); t += .32; } // wrong note, then the right one
      const jitter = steady ? 1 : .75 + r() * .6;
      const hot = i >= RING;                                  // last month: loud there; tonight: brought down
      tone(NOTE[n], t, b * beat, steady ? (hot ? .34 : (b === 1 ? .95 : .78)) : (hot ? 1.15 : .36 + r() * .34));
      t += b * beat * jitter;
    });
    BASS.forEach(([ns, b], j) => { ns.forEach((n) => tone(NOTE[n], bt, b * beat, j === 5 ? (steady ? .2 : .5) : (steady ? .42 : .3))); bt += b * beat * (steady ? 1 : 1.12); });
    return Math.max(t, bt) - ac.currentTime;
  };
  const stopSound = () => {
    voices.forEach((o) => { try { o.stop(); } catch (e) {} }); voices = []; clearTimeout(endT);
    hosts.forEach((c) => { delete c.dataset.playing; }); btns.forEach((x) => x.setAttribute('aria-pressed', 'false'));
    if (status) status.textContent = '';
    playing = null;
  };
  const playTake = (w) => {
    if (!ensure()) return;
    if (ac.state === 'suspended') ac.resume();
    stopSound();
    const secs = perform(w); playing = w;
    hosts.forEach((c) => { c.dataset.playing = ''; void c.offsetWidth; c.dataset.playing = w; c.style.setProperty('--sweep', secs.toFixed(2) + 's'); });
    btns.forEach((x) => x.setAttribute('aria-pressed', x.dataset.show === w ? 'true' : 'false'));
    if (status) status.textContent = w === 'first' ? 'Playing last month’s recording, an illustration. Press Last month again to stop.' : 'Playing tonight’s recording, an illustration. Press Tonight again to stop.';
    endT = setTimeout(stopSound, secs * 1000 + 600);
  };
  btns.forEach((b) => b.addEventListener('click', () => {
    const w = b.dataset.show;
    if (playing === w) { stopSound(); return; }
    playTake(w);
  }));
  document.addEventListener('visibilitychange', () => { if (document.hidden && playing) stopSound(); });
})();
