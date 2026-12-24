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

  // Everything Prova does: one filter, shared by every version.
  const ev = document.querySelector('.everything');
  const NAMES = { all: 'Prova does', solo: 'for playing on your own', audition: 'for audition prep', student: 'for learning with a teacher', teacher: 'for teaching', parent: 'for parents' };
  const setFilter = (f, push) => {
    if (!ev) return;
    ev.dataset.f = f;
    ev.querySelectorAll('.chips button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.f === f)));
    let n = 0;
    ev.querySelectorAll('.ev-group').forEach((g) => {
      let shown = 0;
      g.querySelectorAll('li').forEach((li) => {
        const on = f === 'all' || li.dataset.for.split(' ').includes(f);
        li.classList.toggle('off', !on);
        li.classList.remove('fresh');
        if (on) { shown++; n++; li.style.setProperty('--n', n); void li.offsetWidth; li.classList.add('fresh'); }
      });
      g.classList.toggle('empty', !shown);
    });
    const c = ev.querySelector('[data-ev-count]');
    if (c) c.textContent = f === 'all' ? `${n} things Prova does` : `${n} things ${NAMES[f]}`;
    if (push) { const u = new URL(location.href); if (f === 'all') u.searchParams.delete('for'); else u.searchParams.set('for', f); history.replaceState(null, '', u); }
    document.dispatchEvent(new CustomEvent('prova:for', { detail: f }));
  };
  if (ev) {
    ev.querySelectorAll('.chips button').forEach((b) => b.addEventListener('click', () => setFilter(b.dataset.f, true)));
    const q = new URLSearchParams(location.search).get('for');
    if (q && NAMES[q]) setFilter(q, false);
  }
  document.querySelectorAll('[data-filter]').forEach((a) => a.addEventListener('click', () => setFilter(a.dataset.filter, true)));
  window.provaFilter = setFilter;
})();
