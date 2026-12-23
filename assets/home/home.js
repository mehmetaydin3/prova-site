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
  const filmBar = film && film.querySelector('[data-film-progress]');
  const filmUi = film && film.querySelector('.film-ui');
  const moments = [...document.querySelectorAll('[data-moment]')];
  const toggle = document.querySelector('[data-motion-toggle]');
  let active = -1;
  let queued = false;

  // ---- A moment plays: restart its little scene, and run its counters ----
  const playing = (el) => el.closest('.moment')?.classList.contains('play');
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
    if (streak) count(streak, Number(streak.dataset.count), 1400, String);
  }

  // Index the waveform bars once, so they rise left to right.
  document.querySelectorAll('.wave').forEach((w) => [...w.children].forEach((bar, i) => bar.style.setProperty('--i', i)));

  // ---- Mine / Teacher / Both (as on the October site's score) ----
  document.querySelectorAll('.m-mark').forEach((card) => {
    const buttons = [...card.querySelectorAll('[data-layer]')];
    buttons.forEach((b) => b.addEventListener('click', () => {
      card.dataset.layer = b.dataset.layer;
      buttons.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    }));
  });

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
      if (filmBar) filmBar.style.setProperty('--fp', p.toFixed(4));
      setActive(Math.min(frames.length - 1, Math.floor(p * frames.length * 0.999)));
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

  sync();
})();
