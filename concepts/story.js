(function () {
  'use strict';
  const root = document.documentElement, mo = root.classList.contains('mo');
  const nav = document.querySelector('.nav'), heroCta = document.getElementById('hero-cta');
  const lights = [...document.querySelectorAll('.lightsec')];
  const cl = (x) => Math.max(0, Math.min(1, x));
  const ease = (x) => x < .5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
  const open = document.querySelector('.s-open'), stage = open && open.querySelector('.stage');
  const dev = open && open.querySelector('.dev'), phone = open && open.querySelector('.o-phone');
  let openP = 0;
  const onScroll = () => {
    if (!nav) return;
    nav.classList.toggle('is-solid', scrollY > 8);
    const ctaGone = heroCta && (heroCta.getBoundingClientRect().bottom < 0 || (mo && openP > .38));
    nav.classList.toggle('show-cta', !!ctaGone);
    const y = nav.offsetHeight / 2;
    nav.classList.toggle('on-light', lights.some((s) => { const r = s.getBoundingClientRect(); return r.top <= y && r.bottom > y; }));
  };
  // The opening: the whole app, then the camera pushes into 0:42 and the teacher's note comes out of it.
  const drive = () => {
    if (!mo || !open || getComputedStyle(stage).position !== 'sticky') return;
    const r = open.getBoundingClientRect(), span = r.height - innerHeight;
    const p = openP = cl(-r.top / span);
    stage.style.setProperty('--z', (1 + 1.05 * ease(cl((p - .06) / .34))).toFixed(4));
    stage.style.setProperty('--q', (1 - cl((p - .36) / .06)).toFixed(3));
    stage.style.setProperty('--a', cl((p - .44) / .06).toFixed(3));
    stage.style.setProperty('--n', ease(cl((p - .44) / .18)).toFixed(3));
    // place the note where the 0:42 mark sits on the screen
    const pr = phone.getBoundingClientRect(), dr = dev.getBoundingClientRect();
    const pad = parseFloat(getComputedStyle(dev).paddingTop) || 0;
    stage.style.setProperty('--ph-top', (dr.top - pr.top + pad) + 'px');
    stage.style.setProperty('--mk', ((dr.height - 2 * pad) * .27) + 'px');
  };
  // Scenes rise into place once; they are always readable.
  if (mo && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -15% 0px' });
    document.querySelectorAll('.s-scene').forEach((s) => io.observe(s));
  } else document.querySelectorAll('.s-scene').forEach((s) => s.classList.add('in'));

  // The ending: tap to hear the first take, then tonight's. An illustration made in the page,
  // from the Minuet in G (attributed to Christian Petzold, public domain). Nothing plays until a tap.
  const takes = document.querySelector('[data-takes]'), status = document.querySelector('[data-take-status]');
  let ac = null, bus = null, playing = null, voices = [], endT = 0;
  const NOTE = { G3: 196, A3: 220, B3: 246.94, C4: 261.63, D4: 293.66, G4: 392, A4: 440, B4: 493.88, C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, 'F#5': 739.99, G5: 783.99 };
  const MEL = [['D5',1],['G4',.5],['A4',.5],['B4',.5],['C5',.5],['D5',1],['G4',1],['G4',1],['E5',1],['C5',.5],['D5',.5],['E5',.5],['F#5',.5],['G5',1],['G4',1],['G4',1]];
  const BASS = [[['G3','B3','D4'],2],[['A3'],1],[['B3'],3],[['C4'],3],[['B3'],3]];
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
      if (!steady && i === 8) t += .7;
      if (!steady && n === 'F#5') { tone(NOTE.F5, t, .25, .5); t += .32; }
      const jitter = steady ? 1 : .75 + r() * .6;
      tone(NOTE[n], t, b * beat, steady ? (b === 1 ? .95 : .78) : .45 + r() * .5);
      t += b * beat * jitter;
    });
    BASS.forEach(([ns, b]) => { ns.forEach((n) => tone(NOTE[n], bt, b * beat, steady ? .42 : .32)); bt += b * beat * (steady ? 1 : 1.12); });
    return Math.max(t, bt) - ac.currentTime;
  };
  const stopSound = () => {
    voices.forEach((o) => { try { o.stop(); } catch (e) {} }); voices = []; clearTimeout(endT);
    if (takes) takes.querySelectorAll('.take').forEach((t) => t.classList.remove('playing'));
    if (takes) takes.querySelectorAll('.t-play').forEach((b) => b.setAttribute('aria-pressed', 'false'));
    if (status) status.textContent = '';
    playing = null;
  };
  if (takes) takes.querySelectorAll('.t-play').forEach((b) => b.addEventListener('click', () => {
    const w = b.dataset.take;
    if (playing === w) { stopSound(); return; }
    if (!ensure()) return;
    if (ac.state === 'suspended') ac.resume();
    stopSound();
    const secs = perform(w); playing = w;
    const li = b.closest('.take'); li.style.setProperty('--sweep', secs.toFixed(2) + 's');
    const ph = li.querySelector('.t-ph'); if (ph) { ph.style.animation = 'none'; void ph.offsetWidth; ph.style.animation = ''; }
    li.classList.add('playing'); b.setAttribute('aria-pressed', 'true');
    if (status) status.textContent = w === 'first' ? 'Playing the first take, an illustration. Tap again to stop.' : 'Playing tonight’s take, an illustration. Tap again to stop.';
    endT = setTimeout(stopSound, secs * 1000 + 600);
  }));
  document.addEventListener('visibilitychange', () => { if (document.hidden && playing) stopSound(); });

  let raf = 0;
  const tick = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; drive(); onScroll(); }); };
  addEventListener('scroll', tick, { passive: true }); addEventListener('resize', tick); drive(); onScroll();
})();
