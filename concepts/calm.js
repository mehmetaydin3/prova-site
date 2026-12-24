(function () {
  'use strict';
  const mo = document.documentElement.classList.contains('mo');
  // Pictures play once when they come into view. Text is never hidden.
  const arts = document.querySelectorAll('.art');
  if (!mo || !('IntersectionObserver' in window)) arts.forEach((a) => a.classList.add('in'));
  else {
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px', threshold: .2 });
    arts.forEach((a) => io.observe(a));
  }
  const nav = document.querySelector('.nav');
  const onScroll = () => nav && nav.classList.toggle('is-solid', scrollY > 8);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  const cmp = document.querySelector('.art-cmp');
  let ac = null, bus = null, playing = null, voices = [], endT = 0;
  const NOTE = { G3: 196, A3: 220, B3: 246.94, C4: 261.63, D4: 293.66, E4: 329.63, 'F#4': 369.99, G4: 392, A4: 440, B4: 493.88, C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, 'F#5': 739.99, G5: 783.99 };
  // [note, beats] for bars 1 to 4; bass under each bar.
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
      if (!steady && i === 8) t += .7;                     // loses the place after bar 2
      if (!steady && n === 'F#5') { tone(NOTE.F5, t, .25, .5); t += .32; } // wrong note, then the right one
      const jitter = steady ? 1 : .75 + r() * .6;
      tone(NOTE[n], t, b * beat, steady ? (b === 1 ? .95 : .78) : .45 + r() * .5);
      t += b * beat * jitter;
    });
    BASS.forEach(([ns, b]) => { ns.forEach((n) => tone(NOTE[n], bt, b * beat, steady ? .42 : .32)); bt += b * beat * (steady ? 1 : 1.12); });
    return Math.max(t, bt) - ac.currentTime;
  };
  const stopSound = () => {
    voices.forEach((o) => { try { o.stop(); } catch (e) {} }); voices = []; clearTimeout(endT);
    if (cmp) { cmp.classList.remove('sounding'); delete cmp.dataset.playing; cmp.querySelectorAll('[data-show]').forEach((x) => x.setAttribute('aria-pressed', 'false')); }
    const st = cmp && cmp.querySelector('[data-cmp-status]'); if (st) st.textContent = '';
    playing = null;
  };
  const playTake = (w) => {
    if (!ensure()) return;
    if (ac.state === 'suspended') ac.resume();
    stopSound();
    const secs = perform(w); playing = w;
    cmp.classList.add('sounding'); cmp.dataset.playing = w; cmp.style.setProperty('--sweep', secs.toFixed(2) + 's');
    const t = cmp.querySelector(`.take[data-take="${w}"] .ph`); if (t) { t.style.animation = 'none'; void t.offsetWidth; t.style.animation = ''; }
    cmp.querySelectorAll('[data-show]').forEach((x) => x.setAttribute('aria-pressed', x.dataset.show === w ? 'true' : 'false'));
    const st = cmp.querySelector('[data-cmp-status]'); if (st) st.textContent = w === 'first' ? 'Playing last month’s recording, an illustration. Press Last month again to stop.' : 'Playing tonight’s recording, an illustration. Press Tonight again to stop.';
    endT = setTimeout(stopSound, secs * 1000 + 600);
  };
  if (cmp) cmp.querySelectorAll('[data-show]').forEach((b) => b.addEventListener('click', () => {
    const w = b.dataset.show;
    if (playing === w) { stopSound(); return; }
    playTake(w);
  }));
  document.addEventListener('visibilitychange', () => { if (document.hidden && playing) stopSound(); });
})();
