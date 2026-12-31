// The picture of a spec: the layout, the boxes of its boundaries, its links as the page reads them and the view around it all, checked
// (layout-checks.mjs). build.mjs makes the page from it. pictureOf lays the spec out; pictureWithLabels does that for a spec from a
// CALM file, whose labels the reader made from descriptions (TASK-219): a label that finds no room is dropped, never the picture.
import { die, checkLayout } from './layout-checks.mjs';
import { BADGES } from './validate.mjs';
import { textWidth } from './metrics.mjs';
import { layout, total, groupTitleW, ownGeometry } from './layout.mjs';
import { flowAxis, makeRoom, makeRoomAcross } from './room.mjs';
import { typeOf } from './types.mjs';
import { badgesOf } from './badges.mjs';
import { badgeShare } from './more-badges.mjs';
import { chainOf } from './deployment.mjs';
import { usedBy, storyFooterHeight } from './stories.mjs';
import { expected } from './verdict.mjs';
import { CALM } from './values.mjs';

const rnd = (v) => Math.round(v * 10) / 10;

// The text a link or boundary says about itself (TASK-219), and the sections of info: baked only when the spec has them.
export const said = (x) => ({ ...(x.about ? { about: x.about } : {}), ...(x.info?.length ? { info: x.info } : {}) });
// The stories that use a link or card (TASK-182.2), for a spec that has stories.
export const storiesOf = (use, map, id) => (use ? { in: use[map][id] || [] } : {});

// most: the layouts the search for a picture without crossings may spend; when more than `crossings` links still cross then, there is no
// picture (null). room: the space for the wires (spacing.mjs).
export async function pictureOf(spec, { most, crossings = 0, room } = {}) {
  const type = typeOf(spec), warnings = [];
  const geo = await layout(spec, { most, room });
  if (most && total(geo, spec) > crossings) return null;
  const badgeW = Object.fromEntries(Object.entries(BADGES).map(([k, v]) => [k, textWidth(v, 12) + 14]));
  const badgesFor = (n) => badgesOf(spec, n);
  const badgesOn = (n) => badgesFor(n).size > 0;
  // ELK cannot keep a compound node that spans partitions in the right layer: compute those boxes from members.
  // A layer-spanning boundary may hold other boundaries (an OpenShift cluster around two namespaces): children are boxed
  // first, then the parent wraps its own cards and its children's boxes, so it never encloses a card outside the tree.
  const depthOf = (g) => { let d = 0; for (let c = g; c && c.parent; c = (spec.groups || []).find((x) => x.id === c.parent)) d++; return d; };
  const members = Object.fromEntries((spec.groups || []).map((g) => [g.id, spec.nodes.filter((n) => chainOf(spec.groups, n.group).includes(g.id)).map((n) => n.id)]));
  const boxSpanning = () => { for (const g of (spec.groups || []).filter((x) => x.spanLayers).sort((a, b) => depthOf(b) - depthOf(a))) {
    const m = [...spec.nodes.filter((n) => n.group === g.id).map((n) => geo.nodes[n.id]), ...(spec.groups || []).filter((c) => c.parent === g.id).map((c) => geo.groups[c.id]).filter(Boolean)];
    if (!m.length) die(`group ${g.id} has no members`, 'set group on some nodes');
    // The title text ends about 19 px below the box top and a badge pokes 12 px above its card. Where a badge on a top
    // card lies under the title text, leave 12 px more above the cards so the badge never covers the title; where it does
    // not, keep the compact padding (a taller box could run into a card above it).
    const gx = Math.min(...m.map((r) => r.x)) - 12, minY = Math.min(...m.map((r) => r.y)), title = String(g.title ?? '').toUpperCase();
    const titleEnd = gx + 10 + (g.icon ? 22 : 0) + textWidth(title, 12) + title.length * 1.5 + 12;
    const clash = spec.nodes.some((n) => n.group === g.id && badgesOn(n) && geo.nodes[n.id].y - 12 < minY - 26 + 19 && [...badgesFor(n)].some((b) => {
      const r = geo.nodes[n.id], right = r.x + r.w - 6, left = right - badgeW[b];
      return left < titleEnd && right > gx + 10; }));
    const top = 26 + (clash ? 12 : 0);
    const need = Math.ceil(groupTitleW(g)), have = Math.max(...m.map((r) => r.x + r.w)) - Math.min(...m.map((r) => r.x)) + 24;
    // A title wider than the members' box widens it, half a title each side; the overlap checks below refuse a widened box that hits a card.
    const widen = Math.max(0, need - have);
    geo.groups[g.id] = { x: Math.min(...m.map((r) => r.x)) - 12 - widen / 2, y: Math.min(...m.map((r) => r.y)) - top,
      w: have + widen, h: Math.max(...m.map((r) => r.y + r.h)) + 12 - Math.min(...m.map((r) => r.y)) + top };
  } };
  boxSpanning();
  // Room for the boxes (TASK-182, room.mjs): first across the flow, then along it. A pair that still overlaps is a warning, not an error.
  const layerOf = new Map(spec.nodes.map((n) => [n.id, n.layer]));
  const roomCtx = { flow: flowAxis(spec.direction || 'RIGHT'), boxes: boxSpanning, members: (g) => members[g], layer: (id) => layerOf.get(id),
    related: (a, b) => chainOf(spec.groups, a).includes(b) || chainOf(spec.groups, b).includes(a) };
  if (!ownGeometry(spec)) await makeRoomAcross(geo, roomCtx, spec.nodes, () => layout(spec, { room }));
  const overlap = ownGeometry(spec) ? null : makeRoom(geo, roomCtx);
  if (overlap) warnings.push({ path: '$.groups', problem: `boundaries ${overlap[0]} and ${overlap[1]} overlap`, fix: 'put one of them in another layer, or nest one inside the other' });
  const nodeOf = (ref) => type.flat && !type.wired ? ref : ref.split('.')[0];
  for (const e of spec.links) if (!geo.edges[e.id]) die(`no ELK geometry for link ${e.id}`, 'check the port sides and indexes');
  // With stories, each link and card carries the stories that use it (`in`, TASK-182.2): the page draws only those links.
  const use = spec.stories ? usedBy(spec) : null;
  const edges = spec.links.map((e) => ({ id: e.id, kind: e.kind, a: nodeOf(e.from), b: nodeOf(e.to), ...storiesOf(use, 'links', e.id), ...said(e),
    from: e.from_step || 1, ghost: e.ghost || [], ...(e.hidden !== undefined ? { hidden: e.hidden } : {}), pts: geo.edges[e.id].map(([x, y]) => [rnd(x), rnd(y)]),
    ...(e.label ? { label: { text: e.label, ...Object.fromEntries(Object.entries(geo.labels[e.id]).map(([k, v]) => [k, typeof v === 'number' ? rnd(v) : v])) } } : {}) }));
  // A badge on a link stands where it touches no card, badge or label (TASK-228); one that finds no room is a warning.
  const marked = new Map();
  for (const st of spec.steps) for (const [id, b] of Object.entries(st.linkBadges || {})) marked.set(id, Math.max(marked.get(id) ?? 0, badgeW[b]));
  if (marked.size) {
    const taken = [...spec.nodes.flatMap((n) => { const r = geo.nodes[n.id], w = Math.max(0, ...[...badgesFor(n)].map((b) => badgeW[b])); return w ? [r, { x: r.x + r.w - w - 6, y: r.y - 12, w, h: 16 }] : [r]; }), ...Object.values(geo.labels)];
    for (const e of edges) if (marked.has(e.id)) {
      const share = badgeShare(e.pts, marked.get(e.id), taken);
      if (share === null) warnings.push({ path: '$.links', problem: `the badge of link "${e.id}" has no room on its line, so it is not drawn`, fix: 'none needed; the caption can say it, or give the link more room' });
      else e.badgeAt = share;
    }
  }
  const chipTexts = new Set(spec.steps.flatMap((s) => (s.chips || []).map((c) => c.text)));
  const chipW = Object.fromEntries([...chipTexts].map((t) => [t, textWidth(t, 12) + 18]));
  checkLayout({ spec, geo, edges, type, badgeW, chipW, badgesFor });
  const boxes = [...Object.values(geo.nodes), ...Object.values(geo.groups), ...Object.values(geo.labels),
    // A route that loops round the outside of every card (a return link) must stay inside the view: 3 px for half its stroke.
    ...Object.values(geo.edges).map((pts) => { const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]); return { x: Math.min(...xs) - 3, y: Math.min(...ys) - 3, w: Math.max(...xs) - Math.min(...xs) + 6, h: Math.max(...ys) - Math.min(...ys) + 6 }; }),
    ...Object.values(geo.frames || {}).map((g) => ({ x: g.x, y: g.y, w: g.w, h: g.h })),
    ...(geo.life ? Object.values(geo.nodes).map((r) => ({ ...r, h: r.h + geo.life })) : []),
    ...spec.nodes.filter(badgesOn).map((n) => ({ ...geo.nodes[n.id], y: geo.nodes[n.id].y - 5 }))]; // a badge sits 12 px above its card; the view adds 8
  const view = [rnd(Math.min(...boxes.map((b) => b.x)) - 8), rnd(Math.min(...boxes.map((b) => b.y)) - 8),
    rnd(Math.max(...boxes.map((b) => b.x + b.w)) + 16 - (Math.min(...boxes.map((b) => b.x)) - 8)),
    rnd(Math.max(...boxes.map((b) => b.y + b.h)) + 24 - (Math.min(...boxes.map((b) => b.y)) - 8))];
  return { geo, edges, use, chipW, badgeW, view, members, warnings, crossings: ownGeometry(spec) ? 0 : total(geo, spec) };
}

// The scale of the picture on a 1280x720 screen; below 1 it opens at natural size and scrolls (build.mjs has the same stage).
const stageOf = (spec) => (spec.stories ? 676 - storyFooterHeight(spec) : 588);
export const fitOf = ({ spec, view }) => Math.min(1272 / view[2], stageOf(spec) / view[3]);
const UNTANGLE = 8; // layouts one try may spend on crossings that its labels brought
const LABEL_TRIES = 60; // layouts tried; the labels after that stay in the panels

// The layout writes into the spec (ports, the order of the cards), so each try starts from a copy; the mark is a symbol, copied by hand.
export function copyOf(spec) {
  const copy = structuredClone({ ...spec, [CALM]: undefined });
  if (spec[CALM]) Object.defineProperty(copy, CALM, { value: spec[CALM], enumerable: true });
  return copy;
}

// Returns the picture and the spec it was made from. When all the labels the reader made find room, all are drawn. Otherwise they come one
// by one, in the order of the links, and each stays that the checks accept and that keeps a picture that fits the screen on it. A picture
// that fails without them fails as it did before. What was left out is one warning; the panels keep the texts.
export async function pictureWithLabels(spec) {
  const auto = spec[CALM]?.autoLabels;
  if (!auto?.size) return { spec, ...await pictureOf(spec) };
  const drawn = async (labels, how) => {
    const copy = copyOf(spec);
    copy.links.forEach((l) => { if (auto.has(l.id) && !labels.has(l.id)) delete l.label; });
    const p = await pictureOf(copy, how);
    return p && { spec: copy, ...p };
  };
  let made = await drawn(new Set()), kept = new Set();
  const plain = fitOf(made), floor = plain >= 1 ? 1 : plain * 0.9; // a picture that scrolls anyway may grow a little
  // A label that makes links cross where none do without it is not worth its place, so the search for a way out is short.
  const how = { most: !ownGeometry(spec) && !total(made.geo, made.spec) ? UNTANGLE : undefined };
  const attempt = async (labels) => {
    try { const p = await drawn(labels, how); if (p && fitOf(p) >= floor) { made = p; kept = labels; return true; } } catch (e) { if (!expected(e)) throw e; }
    return false;
  };
  if (!await attempt(new Set(auto))) for (const id of [...auto].slice(0, LABEL_TRIES)) await attempt(new Set([...kept, id]));
  const out = [...auto].filter((id) => !kept.has(id));
  if (out.length) made.warnings.push(made.left = { path: '$.links', problem: `${out.length} of ${auto.size} descriptions found no room as a label on their wire and are in the panels only: ${out.map((id) => `"${id}"`).join(', ')}`,
    fix: 'none needed; write a shorter "label" under links in a second file to try again, or "label": "" to leave it out' });
  return made;
}
