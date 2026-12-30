/* Shared behaviour for the concept pages: top bar, arrivals, the preview-only sign-up, reduce motion. */
(() => {
  const html = document.documentElement;
  const nav = document.querySelector('.nav');
  const solid = () => nav && nav.classList.toggle('is-solid', scrollY > 24);
  addEventListener('scroll', solid, { passive: true }); solid();

  // Arrivals
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px' });
  document.querySelectorAll('.rise, .mask').forEach((el) => io.observe(el));
  if (!html.classList.contains('mo')) document.querySelectorAll('.rise, .mask').forEach((el) => el.classList.add('in'));

  // Sign-up form: preview only, sends nothing
  document.querySelectorAll('form[data-notify]').forEach((f) => {
    const note = f.parentElement.querySelector('.note');
    f.addEventListener('submit', (ev) => {
      ev.preventDefault();
      const v = f.querySelector('input').value.trim();
      note.textContent = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)
        ? 'Preview only: sign-ups aren’t connected yet, so nothing was sent.'
        : 'Please enter an email address, like name@example.com.';
    });
  });

  // Reduce motion switch in the footer
  const t = document.querySelector('[data-motion-toggle]');
  if (t) {
    const on = () => !html.classList.contains('mo');
    t.setAttribute('aria-pressed', String(on()));
    t.addEventListener('click', () => {
      try { localStorage.setItem('prova-motion', on() ? 'full' : 'reduce'); } catch (e) {}
      location.reload();
    });
  }
})();
