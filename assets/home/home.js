// Prova Music marketing page. Every effect here is an enhancement: without this file the page
// is complete, each idea a plain section with its final picture.
(() => {
  const root = document.documentElement;
  const reducedQuery = matchMedia('(prefers-reduced-motion: reduce)');
  const wideQuery = matchMedia('(min-width: 900px) and (min-height: 600px)');
  let manualReduced = false;
  try { manualReduced = localStorage.getItem('prova-motion') === 'reduce'; } catch (e) {}
  const reduced = () => reducedQuery.matches || manualReduced;

  const nav = document.querySelector('[data-nav]');
  const pageBar = document.querySelector('[data-page-progress]');
  const film = document.querySelector('[data-film]');
  const frames = film ? [...film.querySelectorAll('.frame')] : [];
  const steps = film ? [...film.querySelectorAll('[data-step]')] : [];
  const stageEl = film && film.querySelector('.film-stage');
  const filmUi = film && film.querySelector('.film-ui');
  const moments = [...document.querySelectorAll('[data-moment]')];
  const toggle = document.querySelector('[data-motion-toggle]');
  let active = -1;
  let queued = false;

  // ---- A moment plays: restart its little scene, and run its counters ----
  const playing = (el) => el.closest('[data-moment]')?.classList.contains('play');
  function count(el, to, ms, fmt) {
    const start = performance.now();
    const tick = (now) => {
      const t = Math.min(1, Math.max(0, (now - start) / ms));
      el.textContent = fmt(Math.round(to * (1 - Math.pow(1 - t, 3))));
      if (t < 1 && playing(el)) requestAnimationFrame(tick);
      else el.textContent = fmt(to);
    };
    requestAnimationFrame(tick);
  }
  function play(moment) {
    if (!moment || reduced()) return;
    moment.classList.remove('play');
    void moment.offsetWidth; // restart the CSS animations
    moment.classList.add('play');
    const timer = moment.querySelector('[data-timer]');
    if (timer) count(timer, 754, 2400, (v) => `${String(Math.floor(v / 60)).padStart(2, '0')}:${String(v % 60).padStart(2, '0')}`);
    const streak = moment.querySelector('[data-count]');
    if (streak) count(streak, Number(streak.dataset.count), 1600, String);
    const clock = moment.querySelector('[data-clock]');
    if (clock) setTimeout(() => count(clock, Number(clock.dataset.clock), 2400, (v) => `${Math.floor(v / 60)}:${String(v % 60).padStart(2, '0')}`), 300);
  }

  // Index the waveform bars once, so they rise left to right.
  document.querySelectorAll('.wave').forEach((w) => [...w.children].forEach((bar, i) => bar.style.setProperty('--i', i)));

  // ---- Mine / Teacher / Both: the buttons sit with the words and steer the illustration ----
  document.querySelectorAll('.layers').forEach((group) => {
    const scene = group.closest('.frame');
    const buttons = [...group.querySelectorAll('[data-layer]')];
    buttons.forEach((b) => b.addEventListener('click', () => {
      scene.dataset.layer = b.dataset.layer;
      buttons.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    }));
  });

  // ---- Headlines fit their column: as big as the column and the screen allow, never under the device ----
  const wideOnly = matchMedia('(min-width: 900px)');
  function fit() {
    document.querySelectorAll('.frame.scene .big').forEach((big) => {
      big.style.removeProperty('--fit');
      if (!wideOnly.matches) return;
      const col = big.parentElement.clientWidth;
      const size = parseFloat(getComputedStyle(big).fontSize);
      const widest = Math.max(...[...big.querySelectorAll('.ln > span')].map((s) => s.getBoundingClientRect().width));
      if (!col || !widest) return;
      const target = Math.min(size * (col / widest) * 0.97, innerHeight * 0.15, 172);
      big.style.setProperty('--fit', `${target.toFixed(1)}px`);
    });
  }

  // ---- The pointer leans the device a little (fine pointers only) ----
  const fine = matchMedia('(pointer: fine)');
  const lean = { x: 0, y: 0, tx: 0, ty: 0, on: false };
  function leanStep() {
    lean.x += (lean.tx - lean.x) * 0.08; lean.y += (lean.ty - lean.y) * 0.08;
    if (stageEl) { stageEl.style.setProperty('--mx', lean.x.toFixed(4)); stageEl.style.setProperty('--my', lean.y.toFixed(4)); }
    if (Math.abs(lean.tx - lean.x) + Math.abs(lean.ty - lean.y) > 0.001) requestAnimationFrame(leanStep); else lean.on = false;
  }
  addEventListener('pointermove', (e) => {
    if (!fine.matches || !root.classList.contains('film-on')) return;
    lean.tx = e.clientX / innerWidth - 0.5; lean.ty = e.clientY / innerHeight - 0.5;
    if (!lean.on) { lean.on = true; requestAnimationFrame(leanStep); }
  }, { passive: true });

  // ---- Outside the film, a moment plays once when it comes into view ----
  const seen = 'IntersectionObserver' in window ? new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      if (root.classList.contains('film-on') && e.target.closest('[data-film]')) return;
      play(e.target);
      seen.unobserve(e.target);
    });
  }, { threshold: 0.5 }) : null;

  // ---- The film: scroll drives which of the six ideas is on stage ----
  function setActive(i) {
    if (i === active) return;
    frames.forEach((f, n) => {
      f.classList.toggle('is-active', n === i);
      f.classList.toggle('was-active', n < i);
    });
    steps.forEach((b, n) => b.setAttribute('aria-pressed', String(n === i)));
    active = i;
    play(frames[i] && frames[i].querySelector('[data-moment]'));
  }

  function filmProgress() {
    const rect = film.getBoundingClientRect();
    const travel = Math.max(1, rect.height - innerHeight);
    return Math.min(1, Math.max(0, -rect.top / travel));
  }

  function render() {
    queued = false;
    const doc = document.scrollingElement || root;
    const max = Math.max(1, doc.scrollHeight - innerHeight);
    if (pageBar) pageBar.style.setProperty('--p', (scrollY / max).toFixed(4));
    if (nav) nav.classList.toggle('is-solid', scrollY > 8);
    if (film && root.classList.contains('film-on')) {
      const p = filmProgress();
      const pos = p * frames.length * 0.9999;
      const i = Math.min(frames.length - 1, Math.floor(pos));
      if (stageEl) stageEl.style.setProperty('--cp', (pos - i).toFixed(4));
      steps.forEach((b, n) => { b.style.setProperty('--sp', n < i ? 1 : n === i ? (pos - i).toFixed(3) : 0); b.style.setProperty('--k', n); });
      setActive(i);
    }
  }
  const schedule = () => { if (!queued) { queued = true; requestAnimationFrame(render); } };

  // Keyboard and screen-reader users reach every idea: focus inside a resting chapter brings it on stage.
  const goTo = (i, smooth) => {
    const top = film.getBoundingClientRect().top + scrollY;
    const travel = film.offsetHeight - innerHeight;
    scrollTo({ top: top + travel * ((i + 0.5) / frames.length), behavior: smooth && !reduced() ? 'smooth' : 'auto' });
  };
  frames.forEach((f, i) => f.addEventListener('focusin', () => {
    if (root.classList.contains('film-on') && i !== active) goTo(i, false);
  }));

  steps.forEach((b) => b.addEventListener('click', () => {
    const i = Number(b.dataset.step);
    goTo(i, true);
  }));

  // ---- Which mode: motion on or off, film on or off ----
  function sync() {
    const still = reduced();
    root.classList.toggle('mo', !still);
    root.dataset.motion = still ? 'reduce' : 'full';
    const filmOn = !!film && !still && wideQuery.matches;
    root.classList.toggle('film-on', filmOn);
    if (filmUi) {
      filmUi.setAttribute('aria-hidden', String(!filmOn));
      steps.forEach((b) => { b.tabIndex = filmOn ? 0 : -1; });
    }
    if (!filmOn) frames.forEach((f) => f.classList.remove('is-active', 'was-active'));
    active = -1;
    if (toggle) {
      toggle.setAttribute('aria-pressed', String(manualReduced));
      toggle.textContent = manualReduced ? 'Motion off' : 'Reduce motion';
    }
    if (still) moments.forEach((m) => m.classList.remove('play'));
    else if (seen) moments.forEach((m) => seen.observe(m));
    schedule();
    requestAnimationFrame(fit);
  }

  if (toggle) toggle.addEventListener('click', () => {
    manualReduced = !manualReduced;
    try { localStorage.setItem('prova-motion', manualReduced ? 'reduce' : 'full'); } catch (e) {}
    sync();
  });
  reducedQuery.addEventListener('change', sync);
  wideQuery.addEventListener('change', sync);
  addEventListener('scroll', schedule, { passive: true });
  addEventListener('resize', schedule, { passive: true });

  // ---- A quiet rise for sections below the fold (outside the film) ----
  if ('IntersectionObserver' in window && !reduced()) {
    const items = document.querySelectorAll('main .everyone .big, main .everyone .copy > p, main .roles li, main .lineup figure, main .list .mid, main .list .lede, main .group, main .paper .mid, main .facts, main .close .big, main .close .lede');
    const rise = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-in'); rise.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    items.forEach((el) => {
      if (el.getBoundingClientRect().top < innerHeight) return;
      el.classList.add('r');
      rise.observe(el);
    });
  }

  // ---- Preview links only: switches between the looks and the call-to-action plans being compared ----
  if (/\.pages\.dev$/.test(location.hostname) || /[?&](look|plan)=/.test(location.search)) {
    const look = root.dataset.look || 'night';
    const plan = root.dataset.plan || 'story';
    const link = (l, p) => {
      const q = new URLSearchParams();
      if (l !== 'night') q.set('look', l);
      if (p !== 'story') q.set('plan', p);
      const s = q.toString();
      return s ? `?${s}` : location.pathname;
    };
    const group = (label, items, now, make) => `<span>${label}</span>` + items
      .map(([k, t]) => `<a href="${make(k)}"${k === now ? ' aria-current="true"' : ''}>${t}</a>`).join('');
    const bar = document.createElement('nav');
    bar.className = 'look-switch'; bar.setAttribute('aria-label', 'Preview options');
    bar.innerHTML = group('Look', [['night', 'A'], ['paper', 'B'], ['color', 'C']], look, (k) => link(k, plan))
      + group('Plan', [['story', '1 · Story'], ['waitlist', '2 · Waitlist'], ['launch', '3 · Launch']], plan, (k) => link(look, k));
    document.body.appendChild(bar);
  }

  // ---- Waitlist plan (preview only): the form shows what would happen and sends nothing ----
  document.querySelectorAll('[data-notify]').forEach((form) => form.addEventListener('submit', (e) => {
    e.preventDefault();
    const input = form.querySelector('input');
    const note = form.parentElement.querySelector('.notify-note');
    if (!input.value || !input.checkValidity()) {
      if (note) note.textContent = 'Please enter an email address, like name@example.com.';
      input.focus();
      return;
    }
    if (note) note.textContent = 'Preview only: sign-ups aren’t connected yet, so nothing was sent.';
  }));

  // ---- Phones: the primary action waits at the bottom once the opening has scrolled away ----
  const sticky = [...document.querySelectorAll('[data-sticky]')];
  const heroEl = document.querySelector('.hero');
  const closeEl = document.querySelector('.close');
  if (sticky.length && heroEl && 'IntersectionObserver' in window) {
    const seenNow = new Map();
    const watch = new IntersectionObserver((entries) => {
      entries.forEach((e) => seenNow.set(e.target, e.isIntersecting));
      const show = !seenNow.get(heroEl) && !seenNow.get(closeEl);
      sticky.forEach((b) => b.classList.toggle('is-shown', show));
    }, { threshold: 0.05 });
    watch.observe(heroEl); if (closeEl) watch.observe(closeEl);
  }

  sync();
  fit();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
  let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(fit, 120); }, { passive: true });
})();
