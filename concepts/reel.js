/* Concept C · Reel: the rising phone, the film strip, word-first arrivals, the sound-wave ribbon,
   tap tempo and the scrub to 0:42. */
(() => {
  const html = document.documentElement, mo = html.classList.contains('mo');
  const hero = document.querySelector('.hero'), reel = document.querySelector('.reel'), pin = reel.querySelector('.pin');
  const track = reel.querySelector('.track'), posters = [...reel.querySelectorAll('.poster')];
  const marks = [...reel.querySelectorAll('.mark')], barsEl = reel.querySelector('.bars');
  const n = posters.length;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const tones = posters.map((p) => getComputedStyle(p).getPropertyValue('--tone').trim());
  let film = false, cur = -1;

  // Words fit their column, and never take more than about a third of the screen's height.
  const fitWords = () => posters.forEach((p) => {
    const w = p.querySelector('.word'), t = p.querySelector('.text');
    // On phones the text box is laid open around the device, so the word measures against the page instead.
    const col = t.clientWidth || (p.clientWidth - parseFloat(getComputedStyle(p).paddingLeft) - parseFloat(getComputedStyle(p).paddingRight));
    w.style.setProperty('--wfs', '100px');
    const width = w.scrollWidth || 1;
    const fs = Math.min(col / width * 100 * .98, innerHeight * (film ? .3 : .16) / .86, 260);
    w.style.setProperty('--wfs', Math.floor(fs) + 'px');
  });

  // The ribbon: one bar per step, a sound wave drawn once.
  const BARS = 132, bars = [];
  if (barsEl) for (let i = 0; i < BARS; i++) {
    const b = document.createElement('i');
    const h = .25 + .55 * Math.abs(Math.sin(i * .37) * Math.cos(i * .11)) + .2 * Math.abs(Math.sin(i * 1.7));
    b.style.setProperty('--h', Math.min(1, h).toFixed(3));
    b.style.setProperty('--c', tones[Math.min(n - 1, Math.floor(i / BARS * n))]);
    barsEl.appendChild(b); bars.push(b);
  }

  const activate = (i) => {
    if (i === cur) return;
    posters.forEach((p, j) => p.classList.toggle('on', j === i));
    marks.forEach((m, j) => (j === i ? m.setAttribute('aria-current', 'step') : m.removeAttribute('aria-current')));
    pin.style.setProperty('--tone', tones[i]);
    pin.style.setProperty('--wx', posters[i].classList.contains('flip') ? '30%' : '70%');
    cur = i;
    const k = posters[i].dataset.key;
    if (k === 'answered') autoScrub(); else stopScrub();
    if (k === 'further') autoCompare();
    if (k === 'tempo') startBeat(); else stopBeat();
  };

  const decide = () => {
    film = mo && innerWidth >= 900 && innerHeight >= 600;
    html.classList.toggle('film-on', film);
    hero.style.setProperty('--rh', Math.round(innerHeight * .74) + 'px');
    fitWords(); cur = -1; tick();
  };

  const tick = () => {
    if (!film) return;
    const h = hero.getBoundingClientRect();
    hero.style.setProperty('--hp', clamp(-h.top / (hero.offsetHeight - innerHeight)).toFixed(3));
    const r = reel.getBoundingClientRect();
    const p = clamp(-r.top / (reel.offsetHeight - innerHeight));
    // Hold on each poster, then glide to the next.
    const seg = p * (n - 1), i = Math.floor(seg), t = clamp((seg - i - .45) / .55);
    const pos = Math.min(n - 1, i + t * t * (3 - 2 * t));
    track.style.setProperty('--rp', pos.toFixed(4));
    posters.forEach((el, j) => el.style.setProperty('--o', clamp(j - pos, -1.2, 1.2).toFixed(3)));
    const near = Math.round(pos);
    if (Math.abs(pos - near) < .22) activate(near); else if (cur !== -1) { posters[cur].classList.remove('on'); cur = -1; }
    const done = Math.round(p * BARS);
    bars.forEach((b, j) => b.classList.toggle('done', j < done));
  };

  // Phones and reduced motion: each chapter plays its arrival as it comes into view.
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (!film && e.isIntersecting) { const j = posters.indexOf(e.target); e.target.classList.add('on'); if (posters[j].dataset.key === 'tempo') startBeat(); if (posters[j].dataset.key === 'answered') autoScrub(); if (posters[j].dataset.key === 'further') autoCompare(); } }), { threshold: .45 });
  posters.forEach((p) => io.observe(p));

  // Ribbon: rises under the pointer; marks jump to a chapter.
  if (barsEl) {
    const rb = reel.querySelector('.ribbon');
    rb.addEventListener('pointermove', (e) => {
      const r = barsEl.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * BARS;
      bars.forEach((b, j) => b.style.setProperty('--lift', Math.exp(-((j - x) ** 2) / 30).toFixed(3)));
    });
    rb.addEventListener('pointerleave', () => bars.forEach((b) => b.style.setProperty('--lift', 0)));
  }
  marks.forEach((m) => m.addEventListener('click', () => {
    const i = +m.dataset.go, total = reel.offsetHeight - innerHeight;
    const p = i === n - 1 ? 1 : (i + .2) / (n - 1);
    if (film) scrollTo({ top: reel.offsetTop + p * total, behavior: 'smooth' });
    else posters[i].scrollIntoView({ behavior: mo ? 'smooth' : 'auto' });
  }));

  // Tap tempo: the beat on the phone follows the visitor's taps.
  const tempo = reel.querySelector('[data-key="tempo"]');
  const beat = tempo && tempo.querySelector('.beat'), out = tempo && tempo.querySelector('[data-bpm]');
  let bpm = 90, taps = [], beatTimer = 0, step = 0;
  const pulse = () => { if (!beat) return; beat.style.left = [17, 39, 61, 84][step % 4] + '%'; step++; beat.classList.remove('hit'); void beat.offsetWidth; beat.classList.add('hit'); };
  const startBeat = () => { stopBeat(); if (!mo) return; beatTimer = setInterval(pulse, 60000 / bpm); };
  const stopBeat = () => { clearInterval(beatTimer); beatTimer = 0; };
  const tapBtn = tempo && tempo.querySelector('[data-tap]');
  if (tapBtn) tapBtn.addEventListener('click', () => {
    const now = performance.now();
    taps = taps.filter((t) => now - t < 2500); taps.push(now);
    tapBtn.classList.remove('hit'); void tapBtn.offsetWidth; tapBtn.classList.add('hit');
    if (taps.length > 1) {
      const gaps = taps.slice(1).map((t, i) => t - taps[i]);
      bpm = Math.round(clamp(60000 / (gaps.reduce((a, b) => a + b) / gaps.length), 30, 240));
      out.textContent = bpm;
    }
    step = 0; pulse(); if (beatTimer) startBeat();
  });

  // Scrub the take: the playhead follows the slider, and the comment at 0:42 lifts out.
  const ans = reel.querySelector('[data-key="answered"]');
  const range = ans && ans.querySelector('[data-scrub]'), sout = ans && ans.querySelector('[data-scrub-out]');
  const dur = range ? +range.max : 60, wave = range ? +(range.dataset.wave || range.max) : 60;
  const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
  const setT = (v) => {
    range.value = v; const label = `${fmt(v)} of ${fmt(dur)}`;
    sout.textContent = label; range.setAttribute('aria-valuetext', label);
    ans.querySelectorAll('[data-rt]').forEach((el) => { el.textContent = fmt(v); });
    ans.style.setProperty('--ph', (v / wave).toFixed(4));
    ans.classList.toggle('hit042', Math.abs(v - 42) <= 2);
    ans.style.setProperty('--u', clamp(v / 42).toFixed(3));
  };
  let raf = 0, touched = false;
  const stopScrub = () => { cancelAnimationFrame(raf); raf = 0; };
  const autoScrub = () => {
    if (!range || touched) return;
    if (!mo) { setT(42); return; }
    stopScrub(); const t0 = performance.now();
    const go = (t) => { const k = clamp((t - t0 - 900) / 2200); setT(Math.round(42 * (1 - (1 - k) ** 3))); if (k < 1) raf = requestAnimationFrame(go); };
    raf = requestAnimationFrame(go);
  };
  if (range) range.addEventListener('input', () => { touched = true; stopScrub(); ans.classList.add('touched'); setT(+range.value); });

  // Further: the first recording, then tonight's. Tap to compare them yourself.
  const cmp = reel.querySelector('[data-key="further"] .compare');
  let cmpT = 0, cmpTouched = false;
  const showTake = (w) => { if (!cmp) return; cmp.dataset.cur = w;
    cmp.querySelectorAll('[data-show]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.show === w))); };
  function autoCompare() {
    if (!cmp || cmpTouched) return;
    clearTimeout(cmpT);
    if (!mo) { showTake('tonight'); return; }
    showTake('first'); cmpT = setTimeout(() => { if (!cmpTouched) showTake('tonight'); }, 3400);
  }
  // Sound, only on a tap: a few bars of Bach's Minuet in G (public domain), made in the page.
  // The first time is slow and uneven, with a stop and a wrong note; tonight's is steady.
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
    if (cmp) { cmp.classList.remove('sounding'); delete cmp.dataset.playing; }
    const st = cmp && cmp.querySelector('[data-cmp-status]'); if (st) st.textContent = '';
    playing = null;
  };
  const playTake = (w) => {
    if (!ensure()) return;
    if (ac.state === 'suspended') ac.resume();
    stopSound();
    const secs = perform(w); playing = w;
    cmp.classList.add('sounding'); cmp.dataset.playing = w; cmp.style.setProperty('--sweep', secs.toFixed(2) + 's');
    const t = cmp.querySelector(`.take[data-take="${w}"] .t-ph`); if (t) { t.style.animation = 'none'; void t.offsetWidth; t.style.animation = ''; }
    const st = cmp.querySelector('[data-cmp-status]'); if (st) st.textContent = w === 'first' ? 'Playing the first recording, an illustration. Tap First again to stop.' : 'Playing tonight’s recording, an illustration. Tap Tonight again to stop.';
    endT = setTimeout(stopSound, secs * 1000 + 600);
  };
  if (cmp) cmp.querySelectorAll('[data-show]').forEach((b) => b.addEventListener('click', () => {
    cmpTouched = true; clearTimeout(cmpT);
    const w = b.dataset.show;
    if (playing === w) { stopSound(); return; }
    showTake(w); playTake(w);
  }));
  document.addEventListener('visibilitychange', () => { if (document.hidden && playing) stopSound(); });

  // Devices lean toward the pointer.
  if (mo && matchMedia('(pointer: fine)').matches) {
    let mx = 0, my = 0, tx = 0, ty = 0, lr = 0;
    const lean = () => { mx += (tx - mx) * .08; my += (ty - my) * .08; pin.style.setProperty('--mx', mx.toFixed(3)); pin.style.setProperty('--my', my.toFixed(3));
      lr = Math.abs(tx - mx) + Math.abs(ty - my) > .001 ? requestAnimationFrame(lean) : 0; };
    addEventListener('pointermove', (e) => { tx = e.clientX / innerWidth - .5; ty = e.clientY / innerHeight - .5; if (!lr) lr = requestAnimationFrame(lean); }, { passive: true });
  }

  let pend = false;
  addEventListener('scroll', () => { if (!pend) { pend = true; requestAnimationFrame(() => { pend = false; tick(); }); } }, { passive: true });
  addEventListener('resize', decide);
  document.fonts && document.fonts.ready.then(fitWords);
  decide();
})();

// Who it's for: on phones each group folds to its line; the first stays open.
(() => {
  const gs = [...document.querySelectorAll('[data-groups] .group')];
  if (!gs.length) return;
  const small = matchMedia('(max-width: 699px)');
  const set = (g, open) => { g.classList.toggle('closed', !open); const b = g.querySelector('.g-toggle'); if (b) b.setAttribute('aria-expanded', String(open)); };
  const apply = () => gs.forEach((g, i) => set(g, !small.matches || i === 0));
  gs.forEach((g) => { const b = g.querySelector('.g-toggle'); if (b) b.addEventListener('click', () => set(g, g.classList.contains('closed'))); });
  apply(); small.addEventListener('change', apply);
})();
