/* Concept C · Reel: the rising phone in the opening, and the horizontal film strip. */
(() => {
  const html = document.documentElement;
  const hero = document.querySelector('.hero'), reel = document.querySelector('.reel');
  const track = reel.querySelector('.track'), posters = [...reel.querySelectorAll('.poster')], bar = reel.querySelector('.bar');
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  let film = false;
  const decide = () => {
    film = html.classList.contains('mo') && innerWidth >= 900 && innerHeight >= 600;
    html.classList.toggle('film-on', film);
    hero.style.setProperty('--rh', Math.round(innerHeight * .74) + 'px');
    tick();
  };
  const tick = () => {
    if (!film) return;
    const h = hero.getBoundingClientRect();
    hero.style.setProperty('--hp', clamp(-h.top / (hero.offsetHeight - innerHeight)).toFixed(3));
    const r = reel.getBoundingClientRect();
    const p = clamp(-r.top / (reel.offsetHeight - innerHeight));
    // Hold on each poster, then glide to the next.
    const seg = p * (posters.length - 1), i = Math.floor(seg), t = clamp((seg - i - .4) / .6);
    const pos = Math.min(posters.length - 1, i + t * t * (3 - 2 * t));
    track.style.setProperty('--rp', pos.toFixed(4));
    bar.style.setProperty('--bp', p.toFixed(4));
    posters.forEach((el, i) => { const o = clamp(i - pos, -1.2, 1.2); el.style.setProperty('--o', o.toFixed(3)); el.style.setProperty('--ao', Math.abs(o).toFixed(3)); });
  };
  let pend = false;
  addEventListener('scroll', () => { if (!pend) { pend = true; requestAnimationFrame(() => { pend = false; tick(); }); } }, { passive: true });
  addEventListener('resize', decide);
  decide();
})();
