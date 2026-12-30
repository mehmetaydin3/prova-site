/* Version 1: the page arrives as paper, comes up clean, and changes for whoever is looking. */
(() => {
  const html = document.documentElement, mo = html.classList.contains('mo');
  const single = document.body.classList.contains('ver-b');
  const stage = document.querySelector('.stage'); if (!stage) return;
  const cards = [...stage.querySelectorAll('.cd')];
  const stories = [...document.querySelectorAll('.story')];
  const PEOPLE = ['all', 'solo', 'audition', 'student', 'teacher', 'parent'];
  const TONE = { all: '#A890FA', solo: '#6377FB', audition: '#F8AFD3', student: '#FDAA46', teacher: '#FD7267', parent: '#35AEA0' };
  let person = 'all', state = '', scanT = [];

  // ---------- Arrival: paper, scanned, clean ----------
  const scan = () => {
    if (!mo) return;
    scanT.forEach(clearTimeout); scanT = [];
    stage.classList.add('paper'); stage.classList.remove('scanning');
    scanT.push(setTimeout(() => stage.classList.add('scanning'), 650));
    scanT.push(setTimeout(() => { stage.classList.remove('paper'); }, 1700));
    scanT.push(setTimeout(() => stage.classList.remove('scanning'), 2000));
  };

  // ---------- Stage states ----------
  let clockT;
  const setState = (s) => {
    if (s === state) return;
    const wasParent = state.startsWith('parent'), isParent = s.startsWith('parent');
    const apply = () => {
      stage.dataset.state = s; state = s;
      let n = 0;
      cards.forEach((c) => { const on = c.dataset.on.split(' ').includes(s); if (on) c.style.setProperty('--ci', n++); c.classList.toggle('on', on); });
      let lifted = false;
      cards.forEach((c) => { const l = c.classList.contains('on') && (c.dataset.lift || '').split(' ').includes(s); c.classList.toggle('lift', l); if (l) lifted = true; });
      stage.classList.toggle('lifted', lifted);
      stage.querySelectorAll('.wk .d').forEach((d) => [...d.children].forEach((i, k) => i.style.setProperty('--k', k)));
      if (s === 'solo-1' || s === 'b-1') scan();
      stopSound();
    };
    if (wasParent !== isParent && state) { stage.classList.add('morph'); setTimeout(() => { apply(); setTimeout(() => stage.classList.remove('morph'), 80); }, mo ? 220 : 0); }
    else apply();
  };

  const clk = stage.querySelector('[data-clock]');
  if (clk && mo) { let sec = 14; clockT = setInterval(() => { sec++; clk.textContent = `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`; }, 1000); }

  // ---------- Choosing who you are ----------
  const heroZone = () => (person === 'all' ? 'all-0' : `${person}-1`);
  const setPerson = (p, opts = {}) => {
    if (!PEOPLE.includes(p)) p = 'all';
    const swap = () => {
      person = p;
      html.dataset.for = p;
      document.querySelectorAll('[data-choose]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.choose === p)));
      if (!single) {
        stories.forEach((st) => { st.hidden = st.dataset.for !== p; });
        document.querySelectorAll('.cl-h').forEach((el) => { el.hidden = el.dataset.for !== p; });
        const tn = document.querySelector('.teacher-note'); if (tn) tn.hidden = p !== 'parent';
        stage.style.setProperty('--tone', TONE[p]);
        document.querySelector('.stories').style.setProperty('--tone', TONE[p]);
      }
      const sel = document.querySelector('[data-forbar]'); if (sel) sel.value = p;
      if (window.provaFilter) { window.provaFilter.quiet = true; window.provaFilter(p, false); window.provaFilter.quiet = false; }
      const u = new URL(location.href); if (p === 'all') u.searchParams.delete('for'); else u.searchParams.set('for', p);
      history.replaceState(null, '', u);
      observeSteps();
      setState(inHero ? heroZone() : (curStep() || heroZone()));
    };
    if (opts.animate && mo) { stage.classList.remove('chosen'); void stage.offsetWidth; stage.classList.add('chosen'); setTimeout(() => stage.classList.remove('chosen'), 1100); }
    const say = document.getElementById('ch-say'), btn = document.querySelector(`.ch[data-choose="${p}"]`);
    if (say && btn) say.textContent = p === 'all' ? 'Pick one, and the page shows what Prova does for you.' : btn.dataset.say;
    if (mo && document.startViewTransition && opts.animate) document.startViewTransition(swap); else swap();
  };
  document.querySelectorAll('[data-choose]').forEach((b) => b.addEventListener('click', () => {
    setPerson(b.dataset.choose, { animate: true });
    if (b.closest('.also')) document.querySelector('.stories').scrollIntoView({ behavior: mo ? 'smooth' : 'auto', block: 'start' });
  }));
  document.querySelectorAll('.ch[data-say]').forEach((b) => {
    const say = document.getElementById('ch-say');
    const show = () => { if (say) say.textContent = b.dataset.say; };
    const back = () => { const cur = document.querySelector('.ch[aria-pressed="true"]'); if (say) say.textContent = cur && cur.dataset.choose !== 'all' ? cur.dataset.say : 'Pick one, and the page shows what Prova does for you.'; };
    b.addEventListener('pointerenter', show); b.addEventListener('focus', show); b.addEventListener('pointerleave', back); b.addEventListener('blur', back);
  });
  document.addEventListener('prova:for', (e) => { if (e.detail !== person) setPerson(e.detail, { animate: false }); });
  const sel = document.querySelector('[data-forbar]');
  if (sel) sel.addEventListener('change', () => setPerson(sel.value, { animate: true }));

  document.querySelectorAll('[data-jump]').forEach((b) => b.addEventListener('click', () => {
    if (window.provaFilter) { window.provaFilter.quiet = true; window.provaFilter(b.dataset.person, false); window.provaFilter.quiet = false; }
    document.querySelectorAll('[data-jump]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    const t = document.getElementById('s-' + b.dataset.jump);
    if (t) { t.scrollIntoView({ behavior: mo ? 'smooth' : 'auto', block: 'center' }); t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: true }); }
  }));

  // ---------- Steps drive the page ----------
  let stepIO, inHero = true;
  const curStep = () => { const c = document.querySelector('.story:not([hidden]) .step.cur'); return c && c.dataset.state; };
  const observeSteps = () => {
    if (stepIO) stepIO.disconnect();
    document.querySelectorAll('.step.cur').forEach((s) => s.classList.remove('cur'));
    stepIO = new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting) return;
      document.querySelectorAll('.step.cur').forEach((s) => s.classList.remove('cur'));
      e.target.classList.add('cur'); inHero = false; setState(e.target.dataset.state);
    }), { rootMargin: '-42% 0px -42% 0px' });
    document.querySelectorAll('.story:not([hidden]) .step').forEach((s) => stepIO.observe(s));
  };
  const top = document.querySelector('.hero1'), chooser = document.querySelector('.chooser') || document.querySelector('.bring');
  const heroIO = new IntersectionObserver((es) => {
    const vis = es.some((e) => e.isIntersecting);
    if (vis) { inHero = true; document.querySelectorAll('.step.cur').forEach((s) => s.classList.remove('cur')); setState(heroZone()); }
  }, { rootMargin: '-30% 0px -30% 0px' });
  [top, chooser].forEach((el) => el && heroIO.observe(el));
  // The choice stays with them as they scroll
  const fb = document.querySelector('.forbar');
  if (fb && chooser) new IntersectionObserver(([e]) => { fb.hidden = e.isIntersecting || e.boundingClientRect.top > 0; }, { threshold: 0 }).observe(chooser);

  const line = () => {
    const st = document.querySelector('.story:not([hidden]) .steps'); if (!st) return;
    const r = st.getBoundingClientRect(), mid = innerHeight * .5;
    st.style.setProperty('--sp', Math.max(0, Math.min(1, (mid - r.top) / r.height)).toFixed(3));
  };
  addEventListener('scroll', line, { passive: true }); addEventListener('resize', line); line();

  // ---------- Takes: hear the first, then tonight's (an illustration, made in the page) ----------
  let ac, bus, voices = [], endT, playing = null, playingBtn = null;
  const NOTE = {}; ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'].forEach((n, i) => { for (let o = 2; o < 7; o++) NOTE[n + o] = 440 * Math.pow(2, ((o - 4) * 12 + i - 9) / 12); });
  const MEL = [['D5',1],['G4',.5],['A4',.5],['B4',.5],['C5',.5],['D5',1],['G4',1],['G4',1],['E5',1],['C5',.5],['D5',.5],['E5',.5],['F#5',.5],['G5',1],['G4',1],['G4',1]];
  const BASS = [[['G3','B3','D4'],2],[['A3'],1],[['B3'],3],[['C4'],3],[['B3'],3]];
  const MOZ = [['G5',1],['D5',.5],['G5',1],['D5',.5],['G5',.5],['D5',.5],['G5',.5],['B5',.5],['D6',1]];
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
  const perform = (kind, piece) => {
    const r = (() => { let x = 7; return () => (x = (x * 16807) % 2147483647) / 2147483647; })();
    const steady = kind === 'tonight', beat = steady ? .46 : .66, mel = piece === 'moz' ? MOZ : MEL;
    let t = ac.currentTime + .08, bt = t;
    mel.forEach(([n, b], i) => {
      if (!steady && i === 8 && piece !== 'moz') t += .7;
      if (!steady && n === 'F#5') { tone(NOTE.F5, t, .25, .5); t += .32; }
      const jitter = steady ? 1 : .75 + r() * .6;
      tone(NOTE[n], t, b * beat, steady ? (b === 1 ? .95 : .78) : .45 + r() * .5);
      t += b * beat * jitter;
    });
    if (piece !== 'moz') BASS.forEach(([ns, b]) => { ns.forEach((n) => tone(NOTE[n], bt, b * beat, steady ? .42 : .32)); bt += b * beat * (steady ? 1 : 1.12); });
    return Math.max(t, bt) - ac.currentTime;
  };
  function stopSound() {
    voices.forEach((o) => { try { o.stop(); } catch (e) {} }); voices = []; clearTimeout(endT);
    if (playingBtn) playingBtn.classList.remove('playing'); playingBtn = null; playing = null;
  }
  stage.querySelectorAll('[data-play]').forEach((b) => b.addEventListener('click', () => {
    const st = b.closest('.cd').querySelector('[data-cmp-status]');
    if (playingBtn === b) { stopSound(); if (st) st.textContent = 'Stopped.'; return; }
    if (!ensure()) return; if (ac.state === 'suspended') ac.resume();
    stopSound();
    const piece = state.startsWith('audition') ? 'moz' : 'minuet';
    const secs = perform(b.dataset.play, piece); playingBtn = b; b.classList.add('playing');
    if (st) st.textContent = b.dataset.play === 'first' ? 'Playing the older take. An illustration, made in the page. Tap again to stop.' : 'Playing the newest take. An illustration, made in the page. Tap again to stop.';
    endT = setTimeout(() => { stopSound(); if (st) st.textContent = 'One after the other, in order.'; }, secs * 1000 + 500);
  }));
  document.addEventListener('visibilitychange', () => { if (document.hidden) stopSound(); });

  // ---------- Parents: a note for their teacher ----------
  const cp = document.querySelector('[data-copy-note]');
  if (cp) cp.addEventListener('click', async () => {
    const txt = document.querySelector('[data-note-text]').textContent, out = document.querySelector('[data-copy-status]');
    try { await navigator.clipboard.writeText(txt); out.textContent = 'Copied. Paste it into a message to their teacher.'; } catch (e) { out.textContent = 'Select the note below and copy it.'; }
  });

  // ---------- Start ----------
  const q = new URLSearchParams(location.search).get('for');
  setPerson(single ? 'all' : (q || 'all'));
  scan();
})();
