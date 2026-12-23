// Prova Music marketing page. Two small enhancements; the page works fully without them.
(() => {
  const nav = document.querySelector('[data-nav]');
  const onScroll = () => nav && nav.classList.toggle('is-solid', window.scrollY > 8);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  // A quiet rise as each idea arrives. Skipped when the visitor prefers less motion.
  if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const items = document.querySelectorAll('main .big, main .mid, main .copy > p, main .lede, main .actions, main .stage, main .roles li, main .lineup figure, main .features, main .facts');
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
    }
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  items.forEach((el) => {
    // Anything already on screen at load stays put; only what is below the fold rises in.
    if (el.getBoundingClientRect().top < innerHeight) return;
    el.classList.add('r');
    io.observe(el);
  });
})();
