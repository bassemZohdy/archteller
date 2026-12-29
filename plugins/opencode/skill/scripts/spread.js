// The Spread button (TASK-213): the same diagram with more room between its parts, for a crowded picture. The cards keep their size.
// In the flat diagram every centre moves away from the corner, more in the direction in which the stage has room left; a wire keeps its
// bends, and its ends stay at their place on the cards. The 3D diagram pulls its floors and columns apart (HOOK.spread, view3d.js).
// Inlined on the pages of the diagram types whose cards may move freely; it uses the runtime's scope.
(() => {
const copy = (o, keys) => Object.fromEntries(keys.map((k) => [k, o[k]]));
const near0 = { view: DATA.view.slice(), nodes: {}, groups: {}, wires: {} };
DATA.nodes.forEach((n) => { near0.nodes[n.id] = copy(nodeById[n.id], ['x', 'y', 'w', 'h', 'cx']); });
DATA.groups.forEach((g) => { near0.groups[g.id] = copy(g, ['x', 'y', 'w', 'h', 'titleX', 'titleY']); });
DATA.edges.forEach((ed) => { near0.wires[ed.id] = { pts: ed.pts, label: ed.label && [ed.label.x, ed.label.y] }; });
const level = (p, q) => Math.abs(p[1] - q[1]) < .5, upright = (p, q) => Math.abs(p[0] - q[0]) < .5;
// The wire between cards that have moved: its first and last piece go with their card, the pieces between them with the picture.
function stretch(pts, ends, kx, ky) {
  const ps = pts.filter((p, i) => !i || i === pts.length - 1 || !((level(pts[i - 1], p) && level(p, pts[i + 1])) || (upright(pts[i - 1], p) && upright(p, pts[i + 1]))));
  const n = ps.length - 1, a = ends[0](ps[0]), b = ends[1](ps[n]), flat = ps.slice(1).map((q, i) => level(ps[i], q));
  if (!ps.slice(1).every((q, i) => flat[i] || upright(ps[i], q))) return [ps, [a, ...ps.slice(1, n).map(([x, y]) => [x * kx, y * ky]), b]];
  if (n === 1) {
    const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
    return [ps, flat[0] && level(a, b) ? [[a[0], my], [b[0], my]] : !flat[0] && upright(a, b) ? [[mx, a[1]], [mx, b[1]]] : flat[0] ? [a, [mx, a[1]], [mx, b[1]], b] : [a, [a[0], my], [b[0], my], b]];
  }
  const at = flat.map((h, i) => { const p = i === 0 ? a : i === n - 1 ? b : [ps[i][0] * kx, ps[i][1] * ky]; return h ? p[1] : p[0]; });
  return [ps, ps.map((_, i) => (i === 0 ? a : i === n ? b : flat[i] ? [at[i - 1], at[i]] : [at[i], at[i - 1]]))];
}
// A label keeps its place beside the piece of the wire it stands on.
function follow([x, y], w, h, [was, now]) {
  let best = null;
  was.slice(1).forEach((q, i) => {
    const p = was[i], l = (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2 || 1, k = Math.max(0, Math.min(1, ((x + w / 2 - p[0]) * (q[0] - p[0]) + (y + h / 2 - p[1]) * (q[1] - p[1])) / l));
    const c = [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k], d = Math.hypot(x + w / 2 - c[0], y + h / 2 - c[1]);
    if (!best || d < best.d) best = { d, i, k, c };
  });
  const j = was.length === now.length ? best.i : 1, [p, q] = [now[j], now[j + 1]];
  return [x + p[0] + (q[0] - p[0]) * best.k - best.c[0], y + p[1] + (q[1] - p[1]) * best.k - best.c[1]];
}
function widened(kx, ky) {
  const nodes = {}, groups = {}, wires = {};
  for (const [id, n] of Object.entries(near0.nodes)) { const dx = (n.x + n.w / 2) * (kx - 1), dy = (n.y + n.h / 2) * (ky - 1); nodes[id] = { ...n, x: rnd(n.x + dx), y: rnd(n.y + dy), cx: rnd(n.cx + dx) }; }
  for (const [id, g] of Object.entries(near0.groups)) {
    const x = rnd(g.x * kx), y = rnd(g.y * ky), h = rnd(g.h * ky);
    groups[id] = { x, y, w: rnd(g.w * kx), h, ...(g.titleX === undefined ? {} : { titleX: rnd(x + g.titleX - g.x) }), titleY: rnd(g.titleY > g.y + g.h / 2 ? y + h - (g.y + g.h - g.titleY) : y + g.titleY - g.y) };
  }
  DATA.edges.forEach((ed) => {
    const { pts, label } = near0.wires[ed.id], end = (id) => ([x, y]) => [x + nodes[id].x - near0.nodes[id].x, y + nodes[id].y - near0.nodes[id].y], both = stretch(pts, [end(ed.a), end(ed.b)], kx, ky);
    wires[ed.id] = { pts: both[1].map((p) => p.map(rnd)), label: label && follow(label, ed.label.w, ed.label.h, both).map(rnd) };
  });
  return { view: [near0.view[0] * kx, near0.view[1] * ky, near0.view[2] * kx, near0.view[3] * ky].map(rnd), nodes, groups, wires };
}
const set = (e, o) => { if (e) for (const [k, v] of Object.entries(o)) e.setAttribute(k, v); };
function place(to) {
  DATA.nodes.forEach((n) => { const o = to.nodes[n.id]; Object.assign(nodeById[n.id], o); Object.assign(n, o); set(nodeById[n.id].e, { transform: `translate(${o.x} ${o.y})` }); });
  DATA.groups.forEach((g) => {
    const o = to.groups[g.id], e = groupById[g.id], was = near0.groups[g.id], x = o.titleX ?? o.x + 12, r = o.x + o.w;
    Object.assign(g, o);
    set(boxOf[g.id], { x: o.x, y: o.y, width: o.w, height: o.h });
    set(e.querySelector('.head use'), { x, y: o.y + 5 });
    set(e.querySelector('.head text'), { x: g.icon ? x + 20 : x, y: o.titleY });
    if (labOf[g.id] && to === near0) labOf[g.id].removeAttribute('transform');
    else if (labOf[g.id]) set(labOf[g.id], { transform: `translate(${rnd(o.x + o.w / 2 - was.x - was.w / 2)} ${rnd(o.y + o.h / 2 - was.y - was.h / 2)})` });
    if (stripOf[g.id] !== undefined) { stripOf[g.id] = stripY(g); set(countOf[g.id], { x: r - 26, y: o.titleY }); set(foldOf[g.id], { transform: `translate(${r - 20} ${stripOf[g.id] + 12})` }); set(e.querySelector('.hit'), { x: o.x + 2, width: o.w - 4 }); }
  });
  DATA.edges.forEach((ed) => {
    const o = to.wires[ed.id], x = edgeById[ed.id];
    ed.pts = o.pts;
    drawWire(x, o.pts);
    x.orig = { d: x.d, len: x.len, pts: o.pts };
    if (ed.label) [ed.label.x, ed.label.y] = o.label;
  });
  [DATA.view, FULL].forEach((a) => a.splice(0, 4, ...to.view));
  document.documentElement.style.setProperty('--vw', FULL[2]);
  document.documentElement.style.setProperty('--vh', FULL[3]);
  camFrom = FULL; camLast = FULL; click = null; shownView = '';
  if (shown) { redraw(); syncAccess(); reveal(); }
  showView(cameraNow());
}
const btn = html('button', { type: 'button', id: 'spread', 'aria-pressed': 'false', title: 'More room between the parts, or the compact picture (key S)' }, null, 'Spread');
$('#fit').after(btn);
let wide = false;
function setSpread(v) {
  if (!!v === wide) return;
  wide = !!v;
  const s = $('#stage').getBoundingClientRect(), [, , w, h] = near0.view, room = (s.width / s.height || 1) * h / w, more = (k) => 1.35 * Math.max(1, Math.min(1.5, k));
  const move = () => place(wide ? widened(more(room), more(1 / room)) : near0);
  HOOK.spread ? HOOK.spread(move, wide) : move();
  btn.setAttribute('aria-pressed', String(wide));
  btn.textContent = wide ? 'Compact' : 'Spread';
  if (openId !== null) dock(openId);
}
btn.onclick = () => setSpread(!wide);
addEventListener('keydown', (e) => { if (e.key === 's' && !e.ctrlKey && !e.metaKey && !e.altKey && !e.target.matches('input,select')) setSpread(!wide); });
Object.assign(window.__storyboard, { spread: () => wide, setSpread });
if (q.has('spread')) setSpread(true);
})();
