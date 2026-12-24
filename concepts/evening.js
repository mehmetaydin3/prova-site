/* Evening versions: filter for "Everything Prova does", doors that jump to their moment, engraved notes that play in. */
(() => {
  const html = document.documentElement;
  // Engraved notes arrive in reading order.
  document.querySelectorAll('.hero-score, [data-notes-in]').forEach((sc) => {
    sc.querySelectorAll('.note, .beam').forEach((n) => {
      const r = n.getBoundingClientRect ? n.getBBox && n.getBBox() : null;
      n.style.setProperty('--k', r ? Math.round(r.x / 600) : 0);
    });
  });

  // Everything Prova does: one filter, shared by every version. The type's first eight come first; all of it is one tap away.
  const ev = document.querySelector('.everything');
  const NAMES = { all: 'for everyone', solo: 'for playing on your own', audition: 'for audition prep', student: 'for learning with a teacher', teacher: 'for teaching', parent: 'for parents' };
  const LAB = { all: 'First, for everyone', solo: 'First, for playing on your own', audition: 'First, for audition prep', student: 'First, for learning with a teacher', teacher: 'First, for teaching', parent: 'First, for parents' };
  const count = () => {
    const f = ev.dataset.f, tg = ev.querySelector('.ev-toggle'), c = ev.querySelector('[data-ev-count]');
    let n = 0;
    ev.querySelectorAll('.ev-group').forEach((g) => {
      let shown = 0;
      g.querySelectorAll('li').forEach((li) => { const on = f === 'all' || li.dataset.for.split(' ').includes(f); li.classList.toggle('off', !on); if (on) shown++; });
      g.classList.toggle('empty', !shown); n += shown;
      const gn = g.querySelector('[data-gn]'); if (gn) gn.textContent = shown;
    });
    const open = tg.getAttribute('aria-expanded') === 'true';
    c.textContent = f === 'all' ? (open ? `All ${n} features` : `See all ${n} features, in ${ev.querySelectorAll('.ev-group').length} groups`) : (open ? `${n} features ${NAMES[f]}` : `See all ${n} features ${NAMES[f]}`);
  };
  const setFilter = (f, push) => {
    if (!ev) return;
    ev.dataset.f = f;
    ev.querySelectorAll('.chips button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.f === f)));
    ev.querySelectorAll('.ev-first').forEach((ol) => { ol.hidden = ol.dataset.first !== f; });
    const tone = (ev.querySelector(`.chips button[data-f="${f}"]`) || {}).style;
    ev.style.setProperty('--ft', f === 'all' ? '#A890FA' : (tone && tone.getPropertyValue('--tone')) || '#A890FA');
    const lab = ev.querySelector('[data-ev-first-label]'); if (lab) lab.textContent = LAB[f];
    count();
    if (push) { const u = new URL(location.href); if (f === 'all') u.searchParams.delete('for'); else u.searchParams.set('for', f); history.replaceState(null, '', u); }
    document.dispatchEvent(new CustomEvent('prova:for', { detail: f }));
  };
  if (ev) {
    ev.querySelectorAll('.chips button').forEach((b) => b.addEventListener('click', () => setFilter(b.dataset.f, true)));
    const tg = ev.querySelector('.ev-toggle'), grid = ev.querySelector('.ev-grid');
    tg.addEventListener('click', () => { const o = tg.getAttribute('aria-expanded') !== 'true'; tg.setAttribute('aria-expanded', String(o)); grid.hidden = !o; count(); });
    const q = new URLSearchParams(location.search).get('for');
    setFilter(q && NAMES[q] ? q : 'all', false);
  }
  document.querySelectorAll('[data-filter]').forEach((a) => a.addEventListener('click', () => setFilter(a.dataset.filter, true)));
  window.provaFilter = setFilter;
})();
