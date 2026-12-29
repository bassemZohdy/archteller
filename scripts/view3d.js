// The 3D diagram (TASK-185, TASK-210): a stack of floors, on the same steps. The build says on which floor and where each part stands
// (scene3d.mjs, DATA.scene). Here each part is built as a solid of its kind (a rack, a drum, a pipe, a screen, a person), stands on the
// boxes of its boundaries, and carries a sign that faces the reader; the wires run over a floor and drop to the next. It is plain SVG
// drawn far to near, seen from one fixed camera. Inlined into the runtime only when the spec lists "3d". It uses the runtime's scope.
// Switching swaps the elements and sizes the runtime plays on (nodeById, edgeById, groupById, the view), then draws the step again at
// the same time, so the step, the clock, the folds and the open card carry over.
(() => {
const D = DATA.scene, PLAT = 6, SLAB = 9, TALL = 46, root3 = document.documentElement;
// The camera: the stack is turned a little and seen from above. AX and AY are one step along the floor and one towards the reader.
const [ta, da] = D.cam.map((v) => v * Math.PI / 180), RX = 1 / Math.cos(da), RY = Math.tan(da);
const AX = [Math.cos(ta) * RX, -Math.sin(ta) * RY], AY = [Math.sin(ta) * RX, Math.cos(ta) * RY];
const [X0, X1, DEPTH, RISE] = D.size, floorZ = (r) => -r * RISE;
// A point (x along the floor, y towards the reader, z up) on the screen. While a part is built with its face to the reader, turned
// holds its middle, and what the part calls its left side comes to the front.
let turned = null;
const flatP = (x, y, z) => [x * AX[0] + y * AY[0], x * AX[1] + y * AY[1] - z];
const P = (x, y, z = 0) => (turned ? flatP(turned[0] - (y - turned[1]), turned[1] - (x - turned[0]), z) : flatP(x, y, z));
const f = (v) => +v.toFixed(1), path = (ps, open) => 'M' + ps.map((p) => p.map(f).join(' ')).join('L') + (open ? '' : 'Z');
const bbox = (ps) => { const xs = ps.map((p) => p[0]), ys = ps.map((p) => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys); return [x0, y0, Math.max(...xs) - x0, Math.max(...ys) - y0]; };
const face = (g, cls, ps) => el('path', { class: cls, d: path(ps) }, g);
// Solids. Every one is drawn from its floor place, and only the sides that look at the reader: ft the top, fl the left, fr the right.
function box(g, x0, y0, x1, y1, z0, z1, k = '') {
  face(g, 'fl' + k, [P(x0, y0, z1), P(x0, y1, z1), P(x0, y1, z0), P(x0, y0, z0)]);
  face(g, 'fr' + k, [P(x0, y1, z1), P(x1, y1, z1), P(x1, y1, z0), P(x0, y1, z0)]);
  return face(g, 'ft' + k, [P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1)]);
}
// A circle on the floor is an ellipse on the screen, RX by RY times its radius; a ball is a circle.
function drum(g, x, y, r, z0, z1, top = r) {
  const [cx, a] = P(x, y, z0), b = P(x, y, z1)[1], w = r * RX, t = top * RX;
  const d = `M${f(cx - t)} ${f(b)}L${f(cx - w)} ${f(a)}A${f(w)} ${f(r * RY)} 0 0 0 ${f(cx + w)} ${f(a)}L${f(cx + t)} ${f(b)}Z`;
  el('path', { class: 'fl', d }, g);
  el('path', { d, fill: 'url(#g3)' }, g);
  el('ellipse', { class: 'ft', cx: f(cx), cy: f(b), rx: f(t), ry: f(top * RY) }, g);
}
function ball(g, x, y, z, r) {
  const [cx, cy] = P(x, y, z).map(f);
  el('circle', { class: 'fl', cx, cy, r: f(r * RX) }, g);
  el('circle', { cx, cy, r: f(r * RX), fill: 'url(#b3)' }, g);
}
const hoop = (g, x, y, r, z) => { const [cx, cy] = P(x, y, z); el('path', { class: 'ln', d: `M${f(cx - r * RX)} ${f(cy)}A${f(r * RX)} ${f(r * RY)} 0 0 0 ${f(cx + r * RX)} ${f(cy)}` }, g); };
// Text and icons that lie on a floor or a lid, and icons that stand on a front.
const onFloor = (x, y, z) => { const [a, b] = flatP(x, y, z); return `matrix(${[...AX, ...AY].map((v) => v.toFixed(3)).join(' ')} ${f(a)} ${f(b)})`; };
const lid = (g, icon, x, y, z, s) => el('use', { class: 'ic', href: '#i-' + icon, width: s, height: s, transform: onFloor(x - s / 2, y - s / 2, z) }, g);
const line = (g, cls, ...ps) => el('path', { class: cls, d: path(ps.map((p) => P(...p)), true) }, g);
function screen(g, x, y, w, z0, z1, icon) {
  box(g, x - 3, y - w / 2, x + 3, y + w / 2, z0, z1);
  const at = x - 3, a = y - w / 2 + 3, b = y + w / 2 - 3;
  face(g, 'gl', [P(at, a, z1 - 3), P(at, b, z1 - 3), P(at, b, z0 + 3), P(at, a, z0 + 3)]);
  if (w > 30) line(g, 'lc', [at, a, z1 - 9], [at, b, z1 - 9]);
  const s = Math.min(18, w - 9), [e, h] = P(at, y + s / 2, (z0 + z1) / 2 + s / 2 - (w > 30 ? 3 : 0));
  if (icon) el('use', { class: 'icc', href: '#i-' + icon, width: s, height: s, transform: `matrix(${AX[0].toFixed(3)} ${AX[1].toFixed(3)} 0 1 ${f(e)} ${f(h)})` }, g);
}
// Each kind of part: (g, x, y, z, icon, half) with x and y the middle of its footprint, z its floor, and half its depth across the flow.
const SOLIDS = {
  crate(g, x, y, z, icon, half) { box(g, x - 22, y - half + 6, x + 22, y + half - 6, z, z + 32); if (icon) lid(g, icon, x, y, z + 32, 30); },
  server(g, x, y, z, icon, half) {
    const a = y - half + 8, b = y + half - 8;
    box(g, x - 20, a, x + 20, b, z, z + 42);
    [10, 20, 30].forEach((k) => { line(g, 'ln', [x - 20, a, z + k], [x - 20, b, z + k], [x + 20, b, z + k]); });
    [5, 15, 25, 36].forEach((k) => { line(g, 'ln', [x - 20, a + 5, z + k], [x - 20, a + 17, z + k]); const [cx, cy] = P(x - 20, b - 6, z + k); el('circle', { class: 'led', cx: f(cx), cy: f(cy), r: 1.7 }, g); });
  },
  database(g, x, y, z) { drum(g, x, y, 23, z, z + 38); [13, 26].forEach((k) => hoop(g, x, y, 23, z + k)); },
  // A pipe that lies along the floor; from is the angle at which its near edge is seen.
  queue(g, x, y, z) {
    const r = 15, from = Math.atan2(-AX[0], AX[0] * AY[1] - AX[1] * AY[0]) * 180 / Math.PI, arc = (at, a, b) => Array.from({ length: 25 }, (_, i) => { const t = (a + (b - a) * i / 24) * Math.PI / 180; return P(at, y + r * Math.cos(t), z + r + r * Math.sin(t)); });
    const body = [...arc(x - 26, from, from + 180), ...arc(x + 26, from + 180, from)];
    face(g, 'fr', body);
    face(g, 'ft', [...arc(x - 26, 35, 100), ...arc(x + 26, 100, 35)]);
    [-13, 0, 13].forEach((k) => el('path', { class: 'ln', d: path(arc(x + k, from, from + 180), true) }, g));
    face(g, 'fl', arc(x - 26, 0, 360));
    el('path', { class: 'gl', d: path(arc(x - 26, 0, 360)), transform: (() => { const [cx, cy] = P(x - 26, y, z + r); return `translate(${f(cx)} ${f(cy)}) scale(.6) translate(${f(-cx)} ${f(-cy)})`; })() }, g);
  },
  device(g, x, y, z, icon) { box(g, x - 8, y - 11, x + 8, y + 11, z, z + 3); box(g, x - 1, y - 4, x + 3, y + 4, z + 3, z + 12); screen(g, x, y, 48, z + 10, z + 44, icon); },
  phone(g, x, y, z, icon) { box(g, x - 9, y - 12, x + 9, y + 12, z, z + 3); screen(g, x, y, 25, z + 3, z + 45, null); },
  person(g, x, y, z) { drum(g, x, y, 15, z, z + 24, 6); ball(g, x, y, z + 34, 9); },
  robot(g, x, y, z) {
    line(g, 'lc', [x, y, z + 36], [x, y, z + 44]);
    box(g, x - 13, y - 13, x + 13, y + 13, z, z + 10);
    box(g, x - 18, y - 20, x + 18, y + 20, z + 12, z + 37);
    face(g, 'gl', [P(x - 18, y - 15, z + 32), P(x - 18, y + 15, z + 32), P(x - 18, y + 15, z + 19), P(x - 18, y - 15, z + 19)]);
    [-7, 7].forEach((k) => { const [cx, cy] = P(x - 18, y + k, z + 25.5); el('circle', { class: 'dot', cx: f(cx), cy: f(cy), r: 2.6 }, g); });
    ball(g, x, y, z + 46, 2.6);
  },
  cloud(g, x, y, z) { [[8, -15, 15, 10], [10, 6, 24, 14], [0, 18, 14, 11], [-6, -6, 20, 14], [-10, 8, 13, 11]].forEach(([a, b, h, r]) => ball(g, x + a, y + b, z + h, r)); },
  document(g, x, y, z) { [0, 1, 2, 3].forEach((k) => box(g, x - 20 + 2 * (k % 2), y - 17 - 2 * (k % 2), x + 20 + 2 * (k % 2), y + 17 - 2 * (k % 2), z + 6 * k, z + 6 * k + 4)); [-9, -2, 5].forEach((k) => line(g, 'lc', [x - 12, y + k, z + 22], [x + (k > 0 ? 4 : 14), y + k, z + 22])); },
  building(g, x, y, z) { box(g, x - 20, y - 18, x + 20, y + 18, z, z + 42); [9, 20, 31].forEach((k) => [-10, 0, 10].forEach((v) => { face(g, 'wn', [P(x - 20, y + v - 3, z + k + 5), P(x - 20, y + v + 3, z + k + 5), P(x - 20, y + v + 3, z + k), P(x - 20, y + v - 3, z + k)]); face(g, 'wn', [P(x + v - 3, y + 18, z + k + 5), P(x + v + 3, y + 18, z + k + 5), P(x + v + 3, y + 18, z + k), P(x + v - 3, y + 18, z + k)]); })); },
  decision(g, x, y, z) {
    const r = 25, m = z + 21, [w, s, n, e] = [P(x - r, y, m), P(x, y + r, m), P(x, y - r, m), P(x + r, y, m)], top = P(x, y, z + 44);
    face(g, 'fr', [w, s, P(x, y, z)]); face(g, 'ft', [n, w, top]); face(g, 'fl', [w, s, top]); face(g, 'fr', [s, e, top]);
  },
  terminal(g, x, y, z) { drum(g, x, y, 24, z, z + 13); drum(g, x, y, 17, z + 13, z + 19); },
};
const FACING = ['server', 'device', 'phone', 'robot', 'building'];
// The boxes: a boundary has one on every floor where it has parts, on top of the box that holds it.
const tiles = Object.entries(D.groups).flatMap(([id, all]) => all.map(([r, x, y, w, h, level, title]) => ({ id, r, x, y, w, h, level, title, z: floorZ(r) + PLAT * level })));
const tilesOf = (id) => tiles.filter((p) => p.id === id), groupOf = (id) => DATA.groups.find((g) => g.id === id);
const spot = Object.fromEntries(DATA.nodes.map((n) => { const [r, x, y, w] = D.nodes[n.id], on = tiles.filter((p) => p.r === r && x > p.x && x < p.x + p.w && groupOf(p.id).members.includes(n.id));
  return [n.id, { n, r, x, y, w, h: w, z: floorZ(r) + PLAT * Math.max(0, ...on.map((p) => p.level)), front: Math.max(y + w, ...on.map((p) => p.y + p.h)) }]; }));
const cornersOf = (p, z) => [[p.x, p.y], [p.x + p.w, p.y], [p.x + p.w, p.y + p.h], [p.x, p.y + p.h]].map(([x, y]) => flatP(x, y, z));
// A folded or closed boundary is one block, on the highest floor where it has a box.
const massOf = (id) => { const p = tilesOf(id)[0]; return { ...p, z: p.z - PLAT, tall: 34, front: Math.max(p.y + p.h, ...tiles.filter((o) => o.r === p.r && o.level < p.level && o.x <= p.x && o.x + o.w >= p.x + p.w).map((o) => o.y + o.h)) }; };
// The points of a wire. Two neighbours are joined side to side. Any other wire leaves the front of its part at xa, takes the lane ya
// along the floor, drops at the front edge to the other floor, and comes in the same way. With folded ends it does so between the blocks.
function wireOf(ed, fa, fb) {
  const a = fa ? massOf(fa) : spot[ed.a], b = fb ? massOf(fb) : spot[ed.b], ends = endsOf(DATA.edgeKinds[ed.kind]), w = D.wires[ed.id];
  if (!fa && !fb && w.length === 1) {
    const right = b.x > a.x, z = Math.max(a.z, b.z), gap = (s, m) => (m === 'none' ? 0 : s ? 2 : 12); // an arrow behind a part would be hidden, so it stops earlier
    return [flatP(right ? a.x + a.w + gap(false, ends.start) : a.x - gap(true, ends.start), w[0], z), flatP(right ? b.x - gap(true, ends.end) : b.x + b.w + gap(false, ends.end), w[0], z)];
  }
  const [xa, ya, drop, xb, yb] = w.length > 1 ? w : [null, DEPTH - 14, null, null, DEPTH - 14], mid = (s) => s.x + s.w / 2;
  const leave = (s, x, y) => { const z = floorZ(s.r); return [[x, s.y + s.h + 2, s.z], [x, s.front, s.z], [x, s.front, z], [x, y, z]].filter((p, i, all) => !i || p.some((v, k) => v !== all[i - 1][k])); };
  const A = leave(a, fa || xa === null ? mid(a) : xa, ya), B = leave(b, fb || xb === null ? mid(b) : xb, yb), out = [...A];
  if (a.r !== b.r) { const x = drop ?? a.x + a.w + 6, y = DEPTH + 3; out.push([x, ya, floorZ(a.r)], [x, y, floorZ(a.r)], [x, y, floorZ(b.r)], [x, yb, floorZ(b.r)]); }
  out.push(...B.reverse());
  return out.map((p) => flatP(...p)).filter((p, i, all) => !i || Math.hypot(p[0] - all[i - 1][0], p[1] - all[i - 1][1]) > .5);
}
// The layers of the scene go between the shared ones: the wires and what moves on them lie on the floor, under the solids.
// Only the layers of the diagram on screen are in the page; an empty comment keeps the place of the others.
const keep = (e) => ({ e, spot: document.createComment('') });
const flatLayers = ['groups', 'frames', 'bars', 'edges', 'nodes'].map((k) => keep(layer(k)));
const put = (id, before) => { const g = el('g', { id, class: 'scene' }, null); before.before(g); return g; };
const L = { groups: put('L3-groups', layer('trail')), edges: put('L3-edges', layer('trail')), nodes: put('L3-nodes', layer('chips')) };
$('#defs').insertAdjacentHTML('beforeend', '<linearGradient id="g3"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".45" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".38"/></linearGradient>'
  + '<radialGradient id="b3" cx=".36" cy=".3" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".28"/></radialGradient>');
const lit = (k, c, w) => `.scene .${k}{fill:color-mix(in srgb,${c} ${w}%,`;
html('style', {}, document.head, '#L3-edges{pointer-events:none}'
  + lit('ft', 'var(--c)', 60) + '#fff)}' + lit('fl', 'var(--c)', 86) + '#fff)}' + lit('fr', 'var(--c)', 70) + '#000)}'
  + '.scene .ftp{fill:var(--card);stroke:var(--c);stroke-width:1.2}' + lit('flp', 'var(--c)', 45) + 'var(--card))}' + lit('frp', 'var(--c)', 60) + '#000)}'
  + '.scene .gl{fill:#0f1a2e}.scene .ln{fill:none;stroke:#fff;stroke-width:1.3;opacity:.6}.scene .lc{fill:none;stroke:color-mix(in srgb,var(--c) 70%,#fff);stroke-width:1.6}'
  + '.scene .led{fill:#a7f3d0}.scene .dot{fill:#7dd3fc}.scene .wn{fill:#fff;opacity:.72}.scene .ic{color:#fff}.scene .icc{color:color-mix(in srgb,var(--c) 60%,#fff)}'
  + '.scene .shade{fill:#000;opacity:.13}.scene .t,.scene .s{text-anchor:middle}.scene .s{font-size:11px}.scene .big .t{font-size:15px}'
  + '.scene .group{--c:var(--box)}.scene .group .ftp{stroke:var(--ctlb)}.scene .group .frp{fill:color-mix(in srgb,var(--c) 82%,#000)}.scene .group.odd .ftp{fill:color-mix(in srgb,var(--card) 92%,var(--box))}.scene .group .shut{display:none}.scene .group.shut3 .open{display:none}.scene .group.shut3 .shut{display:inline}'
  + '.scene .group text{letter-spacing:0;text-transform:none;fill:var(--ink)}.scene .group .open text{letter-spacing:.06em;text-transform:uppercase;fill:var(--mute)}.scene .group .s{font-weight:400;fill:var(--mute)}'
  + '.scene .floor{--c:var(--line)}.scene .floor text{font:700 14px system-ui,sans-serif;fill:var(--sub)}.scene .floor .ftp{fill:color-mix(in srgb,var(--card) 60%,var(--bg))}.scene .group rect{fill:var(--card);stroke-dasharray:none}.scene .edge .lbg{fill:var(--card);stroke:var(--line)}'
  // A part that the step does not use stays solid and goes pale, or dark on the dark page.
  + 'html.v3 .scene .dim{filter:contrast(.4) brightness(1.42)}html.v3[data-theme=dark] .scene .dim{filter:contrast(.6) brightness(.5)}html.v3 .scene .edge.dim{filter:opacity(.38)}html.v3 .scene .node.sel.dim{filter:none}'
  + '@media(forced-colors:active){.scene .ftp,.scene .ft,.scene .fl,.scene .fr{fill:Canvas;stroke:CanvasText}}');
// A sign: it stands upright at the middle of its lower edge.
function signOn(g, sg, x, y, big) {
  const s = el('g', { class: 'sign' + (big ? ' big' : ''), transform: `translate(${f(x - sg.w / 2)} ${f(y - sg.h)})` }, g);
  el('rect', { class: 'card', width: sg.w, height: sg.h, rx: 6 }, s);
  sg.t.forEach((t, i) => el('text', { class: 't', x: sg.w / 2, y: 16 + 15 * i }, s, t));
  sg.s.forEach((t, i) => el('text', { class: 's', x: sg.w / 2, y: 2 + 15 * sg.t.length + 13 * (i + 1) }, s, t));
  return [x - sg.w / 2, y - sg.h, sg.w, sg.h];
}
const press = (e, fn) => { e.addEventListener('click', fn); e.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); ev.stopPropagation(); fn(); } }); };
// The floors, the lowest one first, then the boundaries. Open, a boundary is a box with its title painted along its front edge;
// folded or closed, it is one block with a sign.
const NAME = 26; // the name of a floor stands to the left of it
D.floors.map((_, r) => r).reverse().forEach((r) => {
  const e = el('g', { class: 'floor', 'data-floor': r }, L.groups), z = floorZ(r), { title } = D.floors[r], [x, y] = flatP(X0, DEPTH / 3, z);
  face(e, 'shade', cornersOf({ x: X0, y: 0, w: X1 - X0, h: DEPTH }, z - SLAB).map(([a, b]) => [a - 6, b + 8]));
  box(e, X0, 0, X1, DEPTH, z - SLAB, z, 'p');
  if (title) el('text', { x: f(x - NAME), y: f(y), 'text-anchor': 'end' }, e, title);
});
const groups3 = {};
DATA.groups.filter((g) => D.groups[g.id]).sort((a, b) => D.groups[a.id][0][5] - D.groups[b.id][0][5]).forEach((g) => {
  const all = tilesOf(g.id), big = D.signs['group ' + g.id], mass = massOf(g.id), top = mass.z + mass.tall, strips = [];
  const e = el('g', { class: 'group' + (mass.level % 2 ? '' : ' odd'), 'data-group': g.id, 'data-state': groupById[g.id].dataset.state || 'on' }, L.groups);
  const open = el('g', { class: 'open' }, e), shut = el('g', { class: 'shut' }, e);
  [...all].reverse().forEach((p) => {
    box(open, p.x, p.y, p.x + p.w, p.y + p.h, p.z - PLAT, p.z, 'p');
    const row = el('g', { transform: onFloor(p.title, p.y + p.h - 5, p.z) }, el('g', { class: 'head' }, open));
    if (g.icon) el('use', { href: '#i-' + g.icon, y: -11, width: 13, height: 13 }, row);
    const t = el('text', { x: g.icon ? 17 : 0 }, row, g.title), wide = (g.icon ? 17 : 0) + t.getComputedTextLength();
    if (g.members.length) el('path', { class: 'fold', d: 'M-4 -3L0 2L4 -3', transform: `translate(${f(wide + 11)} -3)` }, row);
    strips.unshift(cornersOf({ x: p.title - 5, y: p.y + p.h - 18, w: wide + 26, h: 18 }, p.z));
  });
  face(shut, 'shade', cornersOf(mass, mass.z).map(([x, y]) => [x - 6, y + 5]));
  box(shut, mass.x, mass.y, mass.x + mass.w, mass.y + mass.h, mass.z, top, 'p');
  const [cx, cy] = flatP(mass.x + mass.w / 2, mass.y + mass.h / 2, top);
  signOn(shut, big, cx, cy + 6, true);
  if (g.members.length) {
    const at = (x, y, z) => flatP(x, y, z), { x, y, w, h, z } = mass, whole = [at(x, y, top), at(x + w, y, top), at(x + w, y + h, top), at(x + w, y + h, z), at(x, y + h, z), at(x, y, z)];
    const hit = el('path', { class: 'hit', role: 'button', tabindex: 0, 'aria-expanded': 'true' }, e);
    press(hit, () => toggleGroup(g.id));
    groups3[g.id] = { hit, strip: strips.map((s) => path(s)).join(''), whole: path(whole) };
  }
  groups3[g.id] = { ...groups3[g.id], e };
});
// Parts, the far ones first: the lowest floor, and on a floor the ones to the right.
const order = Object.values(spot).sort((a, b) => b.r - a.r || b.x - a.x);
const linesOf = Object.fromEntries(DATA.edges.map((ed) => [ed.id, wireOf(ed)]));
const hit = (a, b) => Math.max(0, Math.min(a[0] + a[2], b[0] + b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[1] + a[3], b[1] + b[3]) - Math.max(a[1], b[1]));
const parts3 = {}, wires3 = {};
order.forEach(({ n, x, y, w, h, z }) => {
  const e = el('g', { class: 'node', 'data-id': n.id, 'data-solid': D.kinds[n.id], role: 'button', 'aria-label': `About ${n.title}` }, L.nodes), mx = x + w / 2, my = y + h / 2;
  e.style.setProperty('--c', n.color);
  face(e, 'shade', cornersOf({ x, y, w, h }, z).map(([a, b]) => [a - 7, b + 5]));
  const glow = face(e, 'glow', cornersOf({ x: x - 5, y: y - 5, w: w + 10, h: h + 10 }, z));
  box(e, x, y, x + w, y + h, z, z + 4, 'p');
  turned = FACING.includes(D.kinds[n.id]) ? [mx, my] : null;
  SOLIDS[D.kinds[n.id]](e, mx, my, z + 4, n.icon, h / 2);
  turned = null;
  const sg = D.signs[n.id], [sx, sy] = P(mx, my, z), back = sy - TALL - 14, s = signOn(e, sg, sx, back);
  press(e, () => (openId === n.id ? closeCard() : showCard(n.id)));
  const foot = P(x, y + h, z)[1] + 4;
  parts3[n.id] = { e, glow, x: s[0], y: s[1], w: s[2], h: foot - s[1], cx: sx, up: true, // notes are laid over the part itself, so they never hide the sign of the part in front
     sign: s, solid: [sx - 48, back, 96, foot - back] };
});
// Wires, and their labels: upright on the wire, at the place where they cover the least.
DATA.edges.forEach((ed) => {
  const v = DATA.edgeKinds[ed.kind], e = el('g', { class: 'edge', 'data-kind': ed.kind, 'data-link': ed.id }, L.edges);
  el('path', { stroke: v.color, 'stroke-width': (v.width || 2) + .4, 'stroke-dasharray': v.dash || '', ...markerAttrs(ed.kind) }, e);
  if (ed.label) { el('rect', { class: 'lbg', width: ed.label.w, height: 16, rx: 4 }, e); el('text', { class: 'lb' }, e, ed.label.text); }
  wires3[ed.id] = { e };
});
const placed = [], titles = []; // the titles on the platforms, as small squares along each one
function labelAt(ed, pts, keep) {
  const { w } = ed.label, e = wires3[ed.id].e, total = lengthOf(pts);
  const at = (d) => { for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); if (d <= l || i === pts.length - 1) return pts[i - 1].map((v, k) => v + (pts[i][k] - v) * Math.min(1, d / (l || 1))); d -= l; } return pts[0]; };
  let best = null;
  for (const k of [.5, .42, .58, .34, .66, .26, .74, .18, .82]) {
    const [x, y] = at(total * k), r = [x - w / 2, y - 8, w, 16];
    const cost = Object.values(parts3).reduce((s, p) => s + hit(r, p.sign) + hit(r, p.solid), 0) + [...placed, ...titles].reduce((s, p) => s + hit(r, p), 0);
    if (!best || cost < best.cost - 1) best = { cost, r };
  }
  if (keep) placed.push(best.r);
  const [bg, tx] = e.querySelectorAll('rect,text');
  bg.setAttribute('x', f(best.r[0])); bg.setAttribute('y', f(best.r[1])); tx.setAttribute('x', f(best.r[0] + w / 2)); tx.setAttribute('y', f(best.r[1] + 12));
}
tiles.forEach((p) => { for (let k = 0; k < groupOf(p.id).title.length * 9; k += 10) { const [x, y] = flatP(p.title + k, p.y + p.h - 9, p.z); titles.push([x - 7, y - 7, 14, 14]); } });
DATA.edges.forEach((ed) => { const pts = linesOf[ed.id]; drawWire(wires3[ed.id], pts); if (ed.label) labelAt(ed, pts, true); });
// The whole scene, with room for the badges, the chips and the signs.
const widest = {}, all3 = [];
DATA.steps.forEach((st) => (st.chips || []).forEach((ch) => { widest[ch.node] = Math.max(widest[ch.node] || 0, DATA.chipW[ch.text]); }));
for (const [id, p] of Object.entries(parts3)) { const half = Math.max(p.w, widest[id] || 0, 100) / 2; all3.push([p.cx - half, p.y - 14], [p.cx + half, p.y + p.h + 4]); }
D.floors.forEach(({ w = 0 }, r) => all3.push(flatP(X0, DEPTH / 3, floorZ(r)).map((v, k) => (k || !w ? v : v - NAME - w)), ...cornersOf({ x: X0, y: 0, w: X1 - X0, h: DEPTH }, floorZ(r)), flatP(X0, DEPTH, floorZ(r) - SLAB - 6)));
Object.values(linesOf).forEach((ps) => all3.push(...ps));
placed.forEach(([x, y, w, h]) => all3.push([x, y], [x + w, y + h]));
const VIEW = bbox(all3).map((v, i) => f(i < 2 ? v - 14 : v + 28));
const btn = html('button', { type: 'button', id: 'view3d', 'aria-pressed': 'false', title: 'Switch between the 3D and the flat diagram (key 3)' }, null, '3D view');
$('#fit').after(btn);
const sceneLayers = Object.values(L).map(keep);
sceneLayers.forEach((k) => k.e.replaceWith(k.spot));
let on3 = false;
const KEYS = ['e', 'glow', 'x', 'y', 'w', 'h', 'cx', 'up'], pick = (o, keys) => Object.fromEntries(keys.map((k) => [k, o[k]]));
const flat = { view: DATA.view.slice(), parts: {}, wires: {}, groups: {} };
DATA.nodes.forEach(({ id }) => { flat.parts[id] = pick(nodeById[id], KEYS); });
DATA.edges.forEach(({ id }) => { flat.wires[id] = pick(edgeById[id], ['e']); });
DATA.groups.forEach(({ id }) => { flat.groups[id] = groupById[id]; });
HOOK.wire = (ed, fa, fb) => { if (!on3) return null; const pts = fa || fb ? wireOf(ed, fa, fb) : linesOf[ed.id]; if (ed.label) labelAt(ed, pts); return pts; };
HOOK.room = (id) => { if (!on3) return null; const shut = folded.has(id), all = shut ? [massOf(id)] : tilesOf(id), [x, y, w, h] = bbox(all.flatMap((p) => [...cornersOf(p, p.z - PLAT), ...cornersOf(p, p.z + (shut ? 64 : TALL + 44))])); return { x, y, w, h }; };
HOOK.folds = () => {
  if (!on3) return;
  for (const [id, { e, hit, strip, whole }] of Object.entries(groups3)) {
    const shut = folded.has(id), name = DATA.groups.find((g) => g.id === id).title || id;
    e.classList.toggle('shut3', shut);
    if (hit) { hit.setAttribute('d', shut ? whole : strip); hit.setAttribute('aria-label', `${shut ? 'Expand' : 'Collapse'} ${name} boundary`); }
  }
};
function set3d(v) {
  v = !!v;
  if (v !== on3) {
    on3 = v;
    root3.classList.toggle('v3', on3);
    (on3 ? flatLayers : sceneLayers).forEach((k) => k.e.replaceWith(k.spot));
    (on3 ? sceneLayers : flatLayers).forEach((k) => k.spot.replaceWith(k.e));
    const now = on3 ? { view: VIEW, parts: parts3, wires: wires3, groups: pickE(groups3) } : flat;
    // The states of the step move over, so nothing fades in again.
    const swap = (o, next) => { const was = o.e; Object.assign(o, next); o.e.dataset.state = was.dataset.state || 'on'; ['dim', 'changed', 'failed', 'sel'].forEach((c) => o.e.classList.toggle(c, was.classList.contains(c))); };
    DATA.nodes.forEach(({ id }) => swap(nodeById[id], pick(now.parts[id], KEYS)));
    DATA.edges.forEach(({ id }) => swap(edgeById[id], { e: now.wires[id].e }));
    DATA.groups.forEach(({ id }) => { const next = now.groups[id]; next.dataset.state = groupById[id].dataset.state || 'on'; groupById[id] = next; });
    [DATA.view, FULL].forEach((a) => a.splice(0, 4, ...now.view));
    root3.style.setProperty('--vw', FULL[2]);
    root3.style.setProperty('--vh', FULL[3]);
    btn.setAttribute('aria-pressed', String(on3));
    btn.textContent = on3 ? '2D view' : '3D view';
    camFrom = FULL; camLast = FULL; click = null; shownView = '';
    if (shown) { redraw(); syncAccess(); reveal(); }
    showView(cameraNow());
    if (openId !== null) dock(openId); // the panel docks to the card as it is now
  }
}
const pickE = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v.e]));
btn.onclick = () => set3d(!on3);
addEventListener('keydown', (e) => { if (e.key === '3' && !e.ctrlKey && !e.metaKey && !e.altKey && !e.target.matches('input,select')) set3d(!on3); });
Object.assign(window.__storyboard, { view3d: () => on3, set3d, view3dBox: () => VIEW.slice() });
// Who asked for 3D gets it at once, the whole of it on a large screen; ?view=2d opens the flat diagram.
if (q.get('view') !== '2d') {
  if (!matchMedia('(max-width:900px)').matches) setMode(false);
  set3d(true);
}
})();
