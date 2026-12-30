// Badges on links (TASK-228): a step's linkBadges, each a pill on its line. The pill sits in the group of its link, so it hides, fades and
// folds with it, and it follows the line when the diagram is folded, spread or shown in 3D.
// Inlined after route.js, only when a step has linkBadges.
(() => {
for (const ed of DATA.edges) if (ed.badgeAt !== undefined) {
  const o = edgeById[ed.id], line = o.e.querySelector('path'), g = el('g', { class: 'bdg' }, o.e), box = el('rect', { height: 16, rx: 8, y: -8 }, g), tx = el('text', { y: 4 }, g);
  const place = () => { const p = line.getPointAtLength(line.getTotalLength() * ed.badgeAt), w = DATA.badgeW[g.dataset.b] || 0; g.setAttribute('transform', `translate(${rnd(p.x - w / 2)} ${rnd(p.y)})`); };
  const again = HOOK.refresh;
  HOOK.refresh = () => {
    again?.();
    const b = all ? '' : DATA.steps[cur].linkBadges?.[ed.id] || '';
    g.style.display = b ? '' : 'none';
    if (!b) return;
    g.setAttribute('class', 'bdg ' + b); g.dataset.b = b;
    tx.textContent = DATA.badgeLabels[b]; tx.setAttribute('x', DATA.badgeW[b] / 2); box.setAttribute('width', DATA.badgeW[b]);
    place();
  };
  new MutationObserver(place).observe(line, { attributes: true, attributeFilter: ['d'] });
}
})();
