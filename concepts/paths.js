/* Concept B · Your path: the path tabs, the floating close-ups and the step reveals. */
(() => {
  const html = document.documentElement, mo = html.classList.contains('mo');
  const tabs = [...document.querySelectorAll('[role="tab"]')];
  const ink = document.querySelector('.tab-ink');
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -15% 0px' });
  const watch = (panel) => panel.querySelectorAll('.step').forEach((s) => { if (mo) { s.classList.remove('in'); io.observe(s); } else s.classList.add('in'); });

  const place = () => {
    const t = tabs.find((b) => b.getAttribute('aria-selected') === 'true');
    ink.style.setProperty('--ix', t.offsetLeft + 'px'); ink.style.setProperty('--iw', t.offsetWidth + 'px');
  };
  const select = (b, focus) => {
    tabs.forEach((x) => { const on = x === b; x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1;
      document.getElementById(x.getAttribute('aria-controls')).hidden = !on; });
    const panel = document.getElementById(b.getAttribute('aria-controls'));
    watch(panel); place(); if (focus) b.focus();
    const v = panel.querySelector('.value'); if (v) { v.style.animation = 'none'; v.offsetWidth; v.style.animation = ''; }
  };
  tabs.forEach((b, i) => {
    b.addEventListener('click', () => select(b));
    b.addEventListener('keydown', (e) => {
      const k = { ArrowRight: 1, ArrowLeft: -1, Home: -i, End: tabs.length - 1 - i }[e.key];
      if (k !== undefined) { e.preventDefault(); select(tabs[(i + k + tabs.length) % tabs.length], true); }
    });
  });
  watch(document.querySelector('[role="tabpanel"]:not([hidden])'));
  addEventListener('resize', place); document.fonts && document.fonts.ready.then(place); place();

  // Close-ups drift at their own depth as you scroll and move the pointer.
  const col = document.querySelector('.collage');
  if (mo && col) {
    let pend = false, mx = 0, my = 0;
    const set = () => { pend = false; col.style.setProperty('--sy', (Math.min(scrollY, innerHeight) / innerHeight).toFixed(3) * -3);
      col.style.setProperty('--mx', mx.toFixed(3)); col.style.setProperty('--my', my.toFixed(3)); };
    const q = () => { if (!pend) { pend = true; requestAnimationFrame(set); } };
    addEventListener('scroll', q, { passive: true });
    if (matchMedia('(pointer: fine)').matches) addEventListener('pointermove', (e) => { mx = (e.clientX / innerWidth - .5) * 2; my = (e.clientY / innerHeight - .5) * 2; q(); }, { passive: true });
  }
})();
