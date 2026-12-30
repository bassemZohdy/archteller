// The layout of the 3D diagram (TASK-210). It is a diagram of its own, not the flat picture turned. The flat one runs sideways and has one
// way to set parts apart, the box. This one is a stack: the flow goes down through floors, one per tier, and the boxes stand on the
// floors, so a part has a floor and a box. Parts that talk to each other stand above each other, which keeps the stack narrow. A wire
// between floors leaves the front of its part, runs to the front edge, drops between two columns, and comes in at the front of the
// other part, so nothing hides it. view3d.js builds the solids and draws the wires from the places given here.
import { chainOf } from './deployment.mjs';
import { textWidth } from './metrics.mjs';
import { isRtl } from './rtl.mjs';
import { docWords } from './words.mjs';

const FOOT = 56; // the side of a footprint
const CAMERA = [24, 25]; // degrees: how far the stack is turned, and how far the reader looks down on it
const LANE = 9, STRIP = 17, PAD = 9, TALL = 46; // between two wires, the edge a title is painted on, the free edge of a box, the height of a solid
const WIDEST = 6; // parts on a floor the build makes by itself
const WRAP = 124; // a title wider than this goes on two lines

// What a part looks like: its shape says it first, then its icon. Anything else is a crate with the icon on its lid.
const BY_SHAPE = new Set(['database', 'queue', 'device', 'document', 'cloud', 'decision', 'terminal']);
const BY_ICON = { 'calm-actor': 'person', 'calm-webclient': 'device', 'calm-system': 'server', 'calm-ecosystem': 'cloud', 'calm-network': 'cloud', database: 'database', server: 'server', cloud: 'cloud', user: 'person', phone: 'phone', globe: 'device', robot: 'robot', building: 'building' };
export const solidOf = (shape, icon) => (BY_SHAPE.has(shape) ? shape : BY_ICON[icon] ?? 'crate');

// The sign over a part: its title, on two lines when it is long, and its first sub line.
function wrapped(title) {
  const words = title.split(' ');
  if (textWidth(title, 13) <= WRAP || words.length < 2) return [title];
  const cuts = words.slice(1).map((_, i) => [words.slice(0, i + 1).join(' '), words.slice(i + 1).join(' ')]);
  const widest = (c) => Math.max(...c.map((t) => textWidth(t, 13)));
  return cuts.reduce((a, b) => (widest(b) < widest(a) ? b : a));
}
function sign(title, sub, big = 13) {
  const t = big === 13 ? wrapped(title) : [title], s = sub.slice(0, big === 13 ? 1 : 3);
  return { t, s, w: Math.ceil(Math.max(...t.map((x) => textWidth(x, big)), ...s.map((x) => textWidth(x, 11))) + 16), h: 8 + 15 * t.length + 13 * s.length };
}

// The place of each part in the flow: its layer, or without layers its distance from where the flow starts (a wire back is left out).
function flowOf(nodes, links) {
  if (nodes.every((n) => Number.isInteger(n.layer))) return new Map(nodes.map((n) => [n.id, n.layer]));
  const out = new Map(nodes.map((n) => [n.id, []])), state = new Map(), rank = new Map(nodes.map((n) => [n.id, 0])), order = [];
  links.forEach((l) => out.get(l.from).push(l.to));
  const visit = (id) => { state.set(id, 1); out.set(id, out.get(id).filter((to) => state.get(to) !== 1)); out.get(id).forEach((to) => { if (!state.has(to)) visit(to); }); state.set(id, 2); order.unshift(id); };
  nodes.forEach((n) => { if (!state.has(n.id)) visit(n.id); });
  order.forEach((id) => out.get(id).forEach((to) => rank.set(to, Math.max(rank.get(to), rank.get(id) + 1))));
  return rank;
}

// The ways to make the floors, when the spec does not name them (`floors`): neighbours in the flow share one, and a box is not cut
// without need. scene3d takes the way that shows the parts largest.
function floorsOf(nodes, flow, chain) {
  const ranks = [...new Set(nodes.map((n) => flow.get(n.id)))].sort((a, b) => a - b), top = (n) => chain(n.group).at(-1) ?? '';
  const cells = ranks.flatMap((r) => { const all = nodes.filter((n) => flow.get(n.id) === r).sort((a, b) => (top(a) < top(b) ? -1 : top(a) > top(b) ? 1 : 0)); return Array.from({ length: Math.ceil(all.length / WIDEST) }, (_, i) => all.slice(i * WIDEST, (i + 1) * WIDEST)); });
  const cost = (part) => { const all = part.flat(); return all.length > WIDEST ? Infinity : all.length ** 2 + 3 * new Set(all.map(top)).size; };
  const ways = [];
  for (let count = Math.min(cells.length, nodes.length > 4 ? 3 : 2); count <= Math.min(cells.length, 7); count++) {
    // cut[k][i]: the best way to put the first i cells on k floors.
    const cut = [[{ cost: 0, floors: [] }]];
    for (let k = 1; k <= count; k++) { cut[k] = []; for (let i = k; i <= cells.length; i++) for (let j = k - 1; j < i; j++) { const was = cut[k - 1][j]; if (!was) continue; const c = was.cost + cost(cells.slice(j, i)); if (c < Infinity && (!cut[k][i] || c < cut[k][i].cost)) cut[k][i] = { cost: c, floors: [...was.floors, cells.slice(j, i).flat()] }; } }
    if (cut[count][cells.length]) ways.push(cut[count][cells.length].floors);
  }
  return ways.length ? ways : [cells.map((c) => [...c])];
}

// The column of each part. Every floor is a row of places; two neighbouring stretches of a row change places, or two parts do, while
// that makes the wires shorter. The parts of a box stay side by side on each floor, and a box stands above itself.
function columnsOf(floors, links, chain) {
  const wide = Math.max(...floors.map((f) => f.length)), group = new Map(floors.flat().map((n) => [n.id, chain(n.group)])), at = new Map();
  const seen = floors.flat(), key = (n) => [...group.get(n.id)].reverse().map((g) => String(seen.findIndex((m) => group.get(m.id).includes(g))).padStart(4, '0')).join(' ') || String(seen.indexOf(n)).padStart(4, '0');
  const rowsOf = (sign, left) => floors.map((f) => { const line = [...f].sort((a, b) => sign * (key(a) < key(b) ? -1 : key(a) > key(b) ? 1 : 0)).map((n) => n.id), free = wide - line.length, lead = left ? 0 : free >> 1; return [...Array(lead).fill(null), ...line, ...Array(free - lead).fill(null)]; });
  let rows = [];
  const names = [...new Set([...group.values()].flat())];
  const seat = (r) => rows[r].forEach((id, c) => { if (id) at.set(id, [r, c]); });
  const whole = (row) => names.every((g) => { const own = row.flatMap((id, c) => (id && group.get(id).includes(g) ? [c] : [])); return own.length < 2 || row.slice(own[0], own.at(-1) + 1).every((id) => !id || group.get(id).includes(g)); });
  const total = () => {
    let sum = 0;
    for (const { from, to } of links) { const [r, c] = at.get(from), [s, d] = at.get(to), far = Math.abs(c - d); sum += r === s ? (far - 1) * 1.6 + (d < c ? .5 : 0) : far + (far ? .2 : 0); }
    for (const g of names) { const mid = rows.flatMap((row) => { const own = row.flatMap((id, c) => (id && group.get(id).includes(g) ? [c] : [])); return own.length ? [(own[0] + own.at(-1)) / 2] : []; }); mid.slice(1).forEach((m, i) => { sum += .5 * Math.abs(m - mid[i]); }); }
    for (const row of rows) { const own = row.flatMap((id, c) => (id ? [c] : [])); sum += .05 * Math.abs((own[0] + own.at(-1)) / 2 - (wide - 1) / 2); }
    return sum;
  };
  let now = 0;
  const attempt = (r, next) => { const was = rows[r]; if (!whole(next)) return false; rows[r] = next; seat(r); const t = total(); if (t < now - 1e-6) { now = t; return true; } rows[r] = was; seat(r); return false; };
  const settle = () => { rows.forEach((_, r) => seat(r)); now = total(); for (let better = true, round = 0; better && round < 30; round++) {
    better = false;
    for (let r = 0; r < rows.length; r++) for (let i = 0; i < wide; i++) for (let j = i + 1; j < wide; j++) {
      const row = rows[r], swap = [...row]; [swap[i], swap[j]] = [row[j], row[i]];
      if (attempt(r, swap)) better = true;
      for (let k = j + 1; k <= wide; k++) { const q = rows[r]; if (attempt(r, [...q.slice(0, i), ...q.slice(j, k), ...q.slice(i, j), ...q.slice(k)])) better = true; }
    }
  } };
  // The search stops at the first arrangement it cannot better, so it starts from several, and from the mirror of each result.
  let best = null;
  const note = () => { if (!best || now < best.now - 1e-6) best = { now, rows: rows.map((row) => [...row]) }; };
  for (const [sign, left] of [[1, false], [-1, false], [1, true], [-1, true]]) { rows = rowsOf(sign, left); settle(); note(); rows = rows.map((row) => [...row].reverse()); settle(); note(); }
  rows = best.rows; rows.forEach((_, r) => seat(r));
  return { at, wide };
}

// The lowest free lane for each stretch, so that no two that overlap share one: the short ones first, next to the parts.
function lanesOf(stretches) {
  const lanes = [];
  for (const s of [...stretches].sort((a, b) => (a.hi - a.lo) - (b.hi - b.lo))) {
    let k = lanes.findIndex((lane) => lane.every((o) => s.hi < o.lo || s.lo > o.hi));
    if (k < 0) k = lanes.push([]) - 1;
    lanes[k].push(s); s.lane = k;
  }
  return lanes.length;
}

// Returns, in floor units (x along a floor, y towards the reader, z up):
// { cam, size: [x0, x1, depth, rise], floors: [{ title, w }], nodes: { id: [floor, x, y, side] }, groups: { id: [[floor, x, y, w, h, level, titleX]] },
//   wires: { id: [xa, ya, drop, xb, yb] } or { id: [y] } for two neighbours, kinds, signs }.
// xa and xb are the places where the wire leaves the fronts, ya and yb its lanes on the two floors, and drop where it goes down.
export function scene3d(spec, look) {
  if (spec.floors) { const byId = new Map(spec.nodes.map((n) => [n.id, n])); return stack(spec, look, spec.floors.map((f) => f.nodes.map((id) => byId.get(id)))); }
  const [turn, down] = CAMERA.map((v) => v * Math.PI / 180), chain = (g) => (g ? chainOf(spec.groups || [], g) : []);
  const flow = flowOf(spec.nodes, spec.links.map((l) => ({ from: String(l.from).split('.')[0], to: String(l.to).split('.')[0] })));
  // How large the picture is on a laptop, in a stage of 1240 by 540: a point for the height, because the stack is to stand.
  const size = ({ size: [x0, x1, depth, rise], floors }) => { const w = ((x1 - x0) * Math.cos(turn) + depth * Math.sin(turn)) / Math.cos(down), h = (floors.length - 1) * rise + 130 + ((x1 - x0) * Math.sin(turn) + depth * Math.cos(turn)) * Math.tan(down); return Math.min(1240 / w, 540 / h, 1.3); };
  return floorsOf(spec.nodes, flow, chain).map((floors) => stack(spec, look, floors)).reduce((a, b) => (size(b) > size(a) * 1.02 ? b : a));
}
function stack(spec, look, given) {
  const groups = spec.groups || [], bare = (end) => String(end).split('.')[0], rnd = (v) => Math.round(v * 10) / 10;
  const chain = (g) => (g ? chainOf(groups, g) : []), [turn, down] = CAMERA.map((v) => v * Math.PI / 180);
  const links = spec.links.map((l) => ({ id: l.id, from: bare(l.from), to: bare(l.to), label: l.label, kind: l.kind }));
  const signs = Object.fromEntries(spec.nodes.map((n) => [n.id, sign(n.title, n.sub || [])]));
  const flow = flowOf(spec.nodes, links), floors = given.map((f) => [...f].sort((a, b) => flow.get(a.id) - flow.get(b.id))), titles = floors.map((_, r) => spec.floors?.[r].title ?? '');
  const { at, wide } = columnsOf(floors, links, chain), rtl = isRtl(spec);
  if (rtl) for (const [id, [r, c]] of at) at.set(id, [r, wide - 1 - c]); // the first column stands on the right (TASK-242)
  const inside = (g) => spec.nodes.filter((n) => chain(n.group).includes(g)).map((n) => n.id), level = (g) => chain(g).length;
  const deep = Math.max(0, ...groups.map((g) => level(g.id)));
  // Two neighbours on one floor are joined side to side. Every other wire goes round the front.
  const beside = new Map(), round = [];
  for (const l of links) { const [r, c] = at.get(l.from), [s, d] = at.get(l.to); if (r === s && Math.abs(c - d) === 1) { const k = `${r} ${Math.min(c, d)}`; beside.set(k, [...(beside.get(k) || []), l]); } else round.push({ ...l, r, c, s, d }); }
  // Wires of one kind that leave the same part for the same floor, or come to the same part from one, run as one trunk: they share the
  // place on that part, the lane and the drop, and part again on the way.
  const trunks = [], loose = new Set(round);
  const gather = (end, far) => { const by = new Map(); for (const l of loose) { const k = [l[end], l.kind, l[far]].join(' '); by.set(k, [...(by.get(k) || []), l]); } for (const all of by.values()) if (all.length > 1) { trunks.push({ all, end }); all.forEach((l) => loose.delete(l)); } };
  gather('from', 's'); gather('to', 'r');
  for (const l of loose) trunks.push({ all: [l], end: 'from' });
  // Each drop goes through the gap nearest to its parts, or the next one when that is crowded.
  const drops = Array.from({ length: wide + 1 }, () => []);
  for (const t of trunks) { const [l] = t.all; t.r = l.r; t.s = l.s; t.cs = t.all.flatMap((o) => [o.c, o.d]); }
  for (const t of trunks.filter((x) => x.r !== x.s).sort((a, b) => Math.abs(a.r - a.s) - Math.abs(b.r - b.s))) {
    const lo = Math.min(t.r, t.s), hi = Math.max(t.r, t.s) - .5, price = (g) => t.cs.reduce((sum, c) => sum + Math.abs(g - c - .5), 0) / t.all.length + .3 * drops[g].filter((o) => lo <= o.hi && hi >= o.lo).length + (g === 0 || g === wide ? .4 : 0);
    t.gap = drops.map((_, g) => g).reduce((a, b) => (price(b) < price(a) - 1e-6 ? b : a));
    t.drop = { lo, hi }; drops[t.gap].push(t.drop);
  }
  const lanes = drops.map(lanesOf);
  // Columns as wide as their signs, gaps as wide as the wires that drop through them and the text of a wire that crosses them.
  const text = Array(wide + 1).fill(0);
  for (const [k, all] of beside) { const g = +k.split(' ')[1] + 1; text[g] = Math.max(text[g], ...all.map((l) => (l.label ? textWidth(typeof l.label === 'string' ? l.label : l.label.text, 11) + 58 : 0))); }
  const kx = Math.cos(turn) / Math.cos(down), half = Array.from({ length: wide }, (_, c) => Math.max(FOOT / 2 + 14, ...[...at].filter(([, [, d]]) => d === c).map(([id]) => signs[id].w / 2 / kx)));
  const mid = [], gapAt = [];
  let x = 0;
  for (let c = 0; c <= wide; c++) {
    const w = Math.max(c === 0 || c === wide ? 0 : 16, lanes[c] ? LANE * (lanes[c] + 1) : 0, c && c < wide ? Math.max(2 * PAD * deep + 8, text[c]) - (half[c - 1] + half[c] - FOOT) : 0);
    gapAt[c] = x + w / 2; x += w;
    if (c < wide) { mid[c] = x + half[c]; x += 2 * half[c]; }
  }
  const back = 10 + 6 * deep, row = back + FOOT / 2, front = back + FOOT;
  // The boxes: one on every floor that holds parts of the boundary, the inner ones inside.
  const tiles = {};
  for (const g of [...groups].sort((a, b) => level(b.id) - level(a.id))) {
    tiles[g.id] = floors.flatMap((f, r) => {
      const own = f.filter((n) => chain(n.group).includes(g.id));
      if (!own.length) return [];
      const kids = groups.filter((k) => k.parent === g.id).flatMap((k) => tiles[k.id].filter((t) => t[0] === r)), cs = own.map((n) => mid[at.get(n.id)[1]]);
      const x0 = Math.min(...cs.map((c) => c - FOOT / 2), ...kids.map((t) => t[1])) - PAD, x1 = Math.max(...cs.map((c) => c + FOOT / 2), ...kids.map((t) => t[1] + t[3])) + PAD;
      const y0 = Math.min(back, ...kids.map((t) => t[2])) - 6, y1 = Math.max(front, ...kids.map((t) => t[2] + t[4])) + STRIP;
      return [[r, x0, y0, x1 - x0, y1 - y0, level(g.id)]];
    });
  }
  const edge = Math.max(front, ...Object.values(tiles).flat().map((t) => t[2] + t[4])) + 11;
  // The places on the front of a part, in the order in which the wires turn away, and a lane on each floor.
  const ports = new Map(spec.nodes.map((n) => [n.id, []]));
  for (const t of trunks) {
    t.x = t.gap === undefined ? null : gapAt[t.gap] + (t.drop.lane - (lanes[t.gap] - 1) / 2) * LANE;
    const near = t.end === 'from' ? 'xa' : 'xb', other = near === 'xa' ? 'xb' : 'xa', away = (l) => (near === 'xa' ? l.d : l.c);
    ports.get(t.all[0][t.end]).push({ all: t.all, k: near, to: t.x ?? t.all.reduce((s, l) => s + mid[away(l)], 0) / t.all.length });
    for (const l of t.all) { l.x = t.x; ports.get(t.end === 'from' ? l.to : l.from).push({ all: [l], k: other, to: t.x ?? mid[near === 'xa' ? l.c : l.d] }); }
  }
  for (const [id, all] of ports) { const step = Math.min(14, (FOOT - 8) / Math.max(1, all.length - 1)); all.sort((a, b) => a.to - b.to).forEach((p, i) => p.all.forEach((l) => { l[p.k] = mid[at.get(id)[1]] + (i - (all.length - 1) / 2) * step; })); }
  const slant = Math.tan(turn), runs = floors.map(() => []);
  const guess = edge + 40; // the drop stands at the front edge, so it is moved to stay in its gap on the screen
  for (const { all, x, r, s } of trunks) {
    const near = x === null ? [] : [x - (guess - row) * slant], put = (f, xs, k) => runs[f].push({ all, k, lo: Math.min(...xs) - 5, hi: Math.max(...xs) + 5 });
    if (x === null) put(r, all.flatMap((l) => [l.xa, l.xb]), 'ya'); else { put(r, [...all.map((l) => l.xa), ...near], 'ya'); put(s, [...all.map((l) => l.xb), ...near], 'yb'); }
  }
  const most = Math.max(...runs.map(lanesOf)), depth = edge + LANE * Math.max(0, most - 1) + 10;
  runs.flat().forEach(({ all, k, lane }) => all.forEach((l) => { l[k] = edge + LANE * lane; }));
  const wires = Object.fromEntries(round.map((l) => [l.id, [l.xa, l.ya, l.x === null ? null : l.x - (depth + 3 - row) * slant, l.xb, l.yb ?? l.ya].map((v) => (v === null ? v : rnd(v)))]));
  for (const all of beside.values()) all.forEach((l, i) => { wires[l.id] = [rnd(row + (i - (all.length - 1) / 2) * 16)]; });
  // A title stands where no wire crosses it.
  const free = (lo, hi, w, xs) => { let best = null; for (let a = lo; a <= Math.max(lo, hi - w); a += 4) { const c = xs.filter((v) => v > a - 5 && v < a + w + 5).length; if (!best || c < best.c) best = { c, a }; } return rnd(best.a); };
  const titleAt = (lo, hi, w, xs) => (rtl ? -free(-hi, -lo, w, xs.map((v) => -v)) : free(lo, hi, w, xs)); // where it begins: its right end, right to left
  const crossing = (r) => round.flatMap((l) => [...(l.r === r ? [l.xa] : []), ...(l.s === r ? [l.xb] : [])]);
  // A floor is as far above the next one as the tallest sign there needs to stay clear of it.
  const rise = Math.ceil(TALL + 20 + Math.max(...Object.values(signs).map((s) => s.h)) + PAD + 6 * deep + (depth - row) * Math.tan(down) / Math.cos(turn));
  const x0 = Math.min(-12, ...Object.values(wires).filter((w) => w[2] !== undefined && w[2] !== null).map((w) => w[2] - 12));
  return {
    cam: CAMERA, size: [rnd(x0), rnd(x + 12), rnd(depth), rise], floors: titles.map((title) => (title ? { title, w: Math.ceil(textWidth(title, 14)) } : {})),
    nodes: Object.fromEntries(spec.nodes.map((n) => { const [r, c] = at.get(n.id); return [n.id, [r, rnd(mid[c] - FOOT / 2), back, FOOT]]; })),
    groups: Object.fromEntries(groups.filter((g) => tiles[g.id].length).map((g) => [g.id, tiles[g.id].map((t) => [...t.map(rnd), titleAt(t[1] + 8, t[1] + t[3] - 6, textWidth(String(g.title ?? ''), 11) * 1.15 + (g.icon ? 20 : 0) + 20, crossing(t[0]))])])),
    wires,
    kinds: Object.fromEntries(spec.nodes.map((n) => [n.id, solidOf(...look(n))])),
    signs: { ...signs, ...Object.fromEntries(groups.map((g) => ['group ' + g.id, sign(String(g.title ?? g.id), g.closed?.length ? g.sub || [] : [docWords(spec.lang).parts(inside(g.id).length)], 15)])) },
  };
}
