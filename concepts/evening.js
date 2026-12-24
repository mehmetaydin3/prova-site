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

  // Everything Prova does: one filter, shared by every version. Eight first for that person, then the rest folded by group.
  const ev = document.querySelector('.everything');
  const LAB = { all: 'First, for everyone', solo: 'First, for playing on your own', audition: 'First, for audition prep', student: 'First, for learning with a teacher', teacher: 'First, for teaching', parent: 'First, for parents' };
  const setFilter = (f, push) => {
    if (!ev) return;
    if (!LAB[f]) f = 'all';
    ev.dataset.f = f;
    ev.querySelectorAll('.chips button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.f === f)));
    ev.querySelectorAll('.ev-first').forEach((ol) => { ol.hidden = ol.dataset.first !== f; });
    const tone = ev.querySelector(`.chips button[data-f="${f}"]`);
    ev.style.setProperty('--ft', f === 'all' ? '#A890FA' : tone.style.getPropertyValue('--tone'));
    ev.querySelector('[data-ev-first-label]').textContent = LAB[f];
    const plain = ev.querySelector('[data-ev-plain]'); if (plain) plain.hidden = f !== 'parent';
    ev.querySelectorAll('.ev-group').forEach((g) => {
      let shown = 0;
      g.querySelectorAll('li').forEach((li) => {
        const on = f === 'all' || li.dataset.for.split(' ').includes(f);
        li.classList.toggle('off', !on); if (on) shown++;
        const ln = li.querySelector('.ev-line');
        ln.textContent = f === 'parent' && li.dataset.parentLine ? li.dataset.parentLine : ln.dataset.line;
      });
      g.classList.toggle('empty', !shown);
      if (g.hasAttribute('data-safety')) g.open = f === 'parent' ? true : g.open;
    });
    if (push) { const u = new URL(location.href); if (f === 'all') u.searchParams.delete('for'); else u.searchParams.set('for', f); history.replaceState(null, '', u); }
    if (!setFilter.quiet) document.dispatchEvent(new CustomEvent('prova:for', { detail: f }));
  };
  if (ev) {
    ev.querySelectorAll('.chips button').forEach((b) => b.addEventListener('click', () => setFilter(b.dataset.f, true)));
    const q = new URLSearchParams(location.search).get('for');
    setFilter(q || 'all', false);
  }
  document.querySelectorAll('[data-filter]').forEach((a) => a.addEventListener('click', () => setFilter(a.dataset.filter, true)));
  window.provaFilter = setFilter;
})();
