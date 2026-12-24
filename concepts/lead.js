/* Concept A · One take: the film. One device, real screens, a camera that lights and lifts what matters. */
(() => {
  const html = document.documentElement;
  const story = document.querySelector('.story');
  const stage = story.querySelector('.stage');
  const chs = [...story.querySelectorAll('.ch')];
  const rig = story.querySelector('.rig');
  const cam = story.querySelector('.cam');
  const rail = [...story.querySelectorAll('.rail button')];
  const hero = document.querySelector('.hero');
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

  // Build the one device the story is told on.
  const morph = document.createElement('div');
  morph.className = 'device morph';
  morph.innerHTML = '<div class="body"><div class="screen"><i class="spot"></i><i class="rec-pulse"></i><i class="beat"></i><i class="playhead"></i><i class="glare"></i></div><div class="layer"></div></div>';
  const screen = morph.querySelector('.screen'), layer = morph.querySelector('.layer'), spot = morph.querySelector('.spot');
  const imgs = chs.map((c) => {
    const im = document.createElement('img');
    im.src = `screens/${c.dataset.screen}.webp`; im.alt = ''; im.decoding = 'async';
    screen.insertBefore(im, spot); return im;
  });
  const lifts = chs.map((c) => { const l = c.querySelector('.lift').cloneNode(true); l.querySelector('img').loading = 'eager'; layer.appendChild(l); return l; });
  rig.appendChild(morph);

  let film = false, cur = -1;
  const decide = () => {
    const want = html.classList.contains('mo') && innerWidth >= 1000 && innerHeight >= 620;
    if (want !== film) { film = want; html.classList.toggle('film-on', film); cur = -1; }
    if (film) size();
    fit();
    tick();
  };
  let dims = {};
  // Each headline fits its column: the widest line sets the size.
  const fit = () => {
    chs.forEach((c) => {
      const h = c.querySelector('.big'); h.style.fontSize = '';
      if (!film) return;
      const col = c.querySelector('.copy').clientWidth, base = parseFloat(getComputedStyle(h).fontSize);
      const widest = Math.max(...[...h.querySelectorAll('.ln > span')].map((s) => s.scrollWidth));
      if (widest > col) h.style.fontSize = Math.floor(base * col / widest * .98) + 'px';
    });
  };
  const size = () => {
    const W = cam.clientWidth, H = cam.clientHeight * .86;
    const ipW = Math.min(W, H * 4 / 3), phH = Math.min(H, (W * .7) * 1652 / 760);
    dims = { 'ipad-l': [ipW, ipW * .75, ipW * .024, ipW * .042], iphone: [phH * 760 / 1652, phH, phH * 760 / 1652 * .034, phH * 760 / 1652 * .15] };
  };
  const setDev = (d) => {
    const [w, h, b, r] = dims[d];
    morph.style.setProperty('--mw', w + 'px'); morph.style.setProperty('--mh', h + 'px');
    morph.style.setProperty('--mb', b + 'px'); morph.style.setProperty('--mr', r + 'px');
    morph.dataset.dev = d;
  };

  const tick = () => {
    // hero hand-off
    const hr = hero.getBoundingClientRect();
    hero.style.setProperty('--out', clamp(-hr.top / (hr.height * .8)).toFixed(3));
    if (!film) return;
    const r = story.getBoundingClientRect();
    const total = story.offsetHeight - innerHeight;
    const f = clamp(-r.top / total) * chs.length;
    const i = Math.min(chs.length - 1, Math.floor(f)), p = clamp(f - i);
    if (i !== cur) {
      chs.forEach((c, j) => { c.classList.toggle('is-on', j === i); c.classList.toggle('is-past', j < i); });
      imgs.forEach((im, j) => im.classList.toggle('on', j === i));
      rail.forEach((b, j) => b.toggleAttribute('aria-current', false) || (j === i && b.setAttribute('aria-current', 'step')));
      const c = chs[i];
      stage.style.setProperty('--tone', getComputedStyle(c).getPropertyValue('--tone'));
      morph.style.setProperty('--tone', getComputedStyle(c).getPropertyValue('--tone'));
      setDev(c.dataset.dev); morph.dataset.key = c.dataset.key;
      const [x, y, w, h] = c.dataset.spot.split(',');
      Object.entries({ '--x': x, '--y': y, '--w': w, '--h': h }).forEach(([k, v]) => spot.style.setProperty(k, v));
      cur = i;
    }
    rail.forEach((b, j) => b.style.setProperty('--k', j < i ? 1 : j === i ? p.toFixed(3) : 0));
    const lit = p > .16, lifted = p > .36;
    spot.style.setProperty('--dim', lit ? .55 : 0); spot.style.setProperty('--ring', lit ? 1 : 0);
    lifts.forEach((l, j) => l.classList.toggle('on', j === i && lifted && (chs[j].dataset.key !== 'answered' || p > .5)));
    morph.style.setProperty('--p', p.toFixed(3));
    morph.style.setProperty('--ph', clamp((p - .1) / .36).toFixed(3));
  };

  rail.forEach((b) => b.addEventListener('click', () => {
    const total = story.offsetHeight - innerHeight;
    scrollTo({ top: story.offsetTop + (+b.dataset.go + .55) / chs.length * total, behavior: html.classList.contains('mo') ? 'smooth' : 'auto' });
  }));

  // Pointer depth, eased
  let mx = 0, my = 0, tx = 0, ty = 0, raf = 0;
  const lean = () => {
    mx = lerp(mx, tx, .08); my = lerp(my, ty, .08);
    [hero, morph].forEach((el) => { el.style.setProperty('--mx', mx.toFixed(3)); el.style.setProperty('--my', my.toFixed(3)); });
    raf = Math.abs(mx - tx) + Math.abs(my - ty) > .001 ? requestAnimationFrame(lean) : 0;
  };
  if (html.classList.contains('mo') && matchMedia('(pointer: fine)').matches) {
    addEventListener('pointermove', (e) => { tx = e.clientX / innerWidth - .5; ty = e.clientY / innerHeight - .5; if (!raf) raf = requestAnimationFrame(lean); }, { passive: true });
  }

  let pend = false;
  addEventListener('scroll', () => { if (!pend) { pend = true; requestAnimationFrame(() => { pend = false; tick(); }); } }, { passive: true });
  addEventListener('resize', () => { decide(); cur = -1; tick(); });
  decide();
  document.fonts && document.fonts.ready.then(fit);
})();
