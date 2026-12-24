(function () {
  'use strict';
  const root = document.documentElement, mo = root.classList.contains('mo');
  const nav = document.querySelector('.nav'), heroCta = document.getElementById('hero-cta');
  const lights = [...document.querySelectorAll('.lightsec')];
  const onScroll = () => {
    if (!nav) return;
    nav.classList.toggle('is-solid', scrollY > 8);
    if (heroCta) nav.classList.toggle('show-cta', heroCta.getBoundingClientRect().bottom < 0);
    const y = nav.offsetHeight / 2;
    nav.classList.toggle('on-light', lights.some((s) => { const r = s.getBoundingClientRect(); return r.top <= y && r.bottom > y; }));
  };
  // The answer: progress through the section brings in one real screen at a time.
  const story = document.querySelector('.s-story'), film = story && story.querySelector('.film');
  const scenes = film ? [...film.querySelectorAll('.sn')] : [];
  const cl = (x) => Math.max(0, Math.min(1, x));
  const drive = () => {
    if (!mo || !film || getComputedStyle(film).display === 'none') return;
    const r = story.getBoundingClientRect(), span = r.height - innerHeight;
    const p = cl(-r.top / span), n = scenes.length;
    scenes.forEach((el, i) => {
      const t = p * n - i;                       // 0..1 while this scene is current
      const a = i === 0 ? cl(1 + (innerHeight - Math.max(0, r.top)) / innerHeight * 0) : cl(t / .28);
      const appear = i === 0 ? cl((innerHeight - r.top) / innerHeight * 1.2) : a;
      const leave = i === n - 1 ? 0 : cl((t - .82) / .18);
      el.style.setProperty('--a', appear.toFixed(3));
      el.style.setProperty('--o', leave.toFixed(3));
      el.style.setProperty('--l', cl((t - (i === 0 ? -.1 : .2)) / .45).toFixed(3));
    });
    const s = Math.min(n, Math.floor(p * n) + 1);
    if (film.dataset.s !== String(s)) film.dataset.s = s;
  };
  let raf = 0;
  const tick = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; onScroll(); drive(); }); };
  addEventListener('scroll', tick, { passive: true }); addEventListener('resize', tick); onScroll(); drive();
})();
