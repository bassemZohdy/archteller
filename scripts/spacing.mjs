// Room for the wires (TASK-249): the build does what a person would do after a look at the picture. It draws the picture with the least
// room, then with more between the layers, and keeps the widest that costs nothing. A picture from a CALM file whose author named no
// direction is tried both ways. The same spec always gives the same picture: the limits count layouts, not time.
import { layoutQuality } from './quality.mjs';
import { ownGeometry } from './layout.mjs';
import { MARKERS, endsOf } from './markers.mjs';
import { copyOf, fitOf, pictureOf, pictureWithLabels } from './picture.mjs';
import { expected } from './verdict.mjs';
import { typeOf } from './types.mjs';
import { CALM } from './values.mjs';

// layers: the pixels between two layers; wires: those between a layer and the turn of a wire, which is the straight run at the arrowhead.
const LEVELS = [{ layers: 72, wires: 32 }, { layers: 60, wires: 32 }, { layers: 48, wires: 32 }, { layers: 40, wires: 32 }, { layers: 40, wires: 24 }];
const LEAST = { layers: 34, wires: 10 }; // what layout.mjs takes when nobody asks for more
const SCROLLED = 48;    // a picture that scrolls anyway takes no more than this between its layers
const CLEAR = 10;       // pixels of line that must show behind an arrowhead
const MOST = 4;         // layouts one try may spend on crossings
const TANGLED = 1;      // after so many levels whose wires still cross then, the others of that direction are not tried
const SMALLEST = 0.6;   // build.mjs refuses a picture that would open smaller than this

const len = ([a, b], [c, d]) => Math.hypot(c - a, d - b);
// The length of an arrowhead or other end mark: markers.mjs draws it at 0.7 of its box, times the width of the wire.
const markOf = (name, width) => (name === 'none' ? 0 : 0.7 * MARKERS[name].w * width);
// The straight run at each marked end of a wire, and the line that shows of it behind the mark.
function runs(e, kinds) {
  const kind = kinds?.[e.kind] || {}, { start, end } = endsOf(kind), width = kind.width || 2, p = e.pts;
  const [s, t] = [markOf(start, width), markOf(end, width)];
  if (p.length === 2) { const run = len(p[0], p[1]); return [{ run, line: run - s - t }]; }
  return [{ run: len(p.at(-2), p.at(-1)), line: len(p.at(-2), p.at(-1)) - t }, ...(s ? [{ run: len(p[0], p[1]), line: len(p[0], p[1]) - s }] : [])];
}
// What the verdict of the build says about the room (nothing for a type with its own geometry): the shortest straight run at a card, which is
// null without a wire, the pixels between two layers and the direction.
export const roomOf = ({ level, edges, spec }) => (level ? { shortestWire: edges.length ? Math.round(Math.min(...edges.flatMap((e) => runs(e, spec.edgeKinds).map((r) => r.run)))) : null,
  layerGap: Math.max(level.layers, typeOf(spec).layerGap ?? 0), direction: spec.direction ?? 'RIGHT' } : {});

// What the choice looks at.
function judged(p, level) {
  const { spec } = p, bands = typeOf(spec).bands;
  const q = layoutQuality({ edges: p.edges, direction: spec.direction, groups: bands ? {} : p.geo.groups, nodeGroup: Object.fromEntries(spec.nodes.map((n) => [n.id, n.group])) });
  return { ...p, level, fit: fitOf(p), tight: p.edges.filter((e) => runs(e, spec.edgeKinds).some((r) => r.line < CLEAR)).length,
    labels: p.edges.filter((e) => e.label).length, notes: p.warnings.filter((w) => w !== p.left).length, groupPass: q.groupPass, against: q.againstFlow };
}
const costsNothing = (p, was) => p.labels >= was.labels && p.crossings <= was.crossings && p.groupPass <= was.groupPass && p.against <= was.against && p.notes <= was.notes;
const fits = (p) => p.fit >= 1;

// One way to draw the spec: its narrow picture `was`, and what more room makes of it. A level is drawn once, however often it is asked for.
// drawn: that narrow picture.
async function wayOf(drawn) {
  const was = judged(drawn, LEAST), made = new Map();
  let tangled = 0;
  // The picture of one level, or null when it costs something. It starts from the spec as it was drawn: its labels are those that found
  // room, its ports and order are sorted out.
  const at = async (level) => {
    if (made.has(level)) return made.get(level);
    if (tangled >= TANGLED) return null;
    let out = null;
    try {
      const copy = copyOf(was.spec), p = await pictureOf(copy, { most: MOST, crossings: was.crossings, room: level });
      if (!p) tangled++;
      const j = p && judged({ ...p, spec: copy, left: was.left, warnings: was.left ? [...p.warnings, was.left] : p.warnings }, level);
      if (j && costsNothing(j, was)) out = j;
    } catch (e) { if (!expected(e)) throw e; } // the checks refuse it: this room is not for this picture
    made.set(level, out);
    return out;
  };
  // The widest that fits when the narrow one does, or that grows a little when that scrolls already.
  const good = (p) => fits(p) || (!fits(was) && p.fit >= Math.max(was.fit * 0.85, SMALLEST));
  let best = was;
  for (const level of LEVELS) {
    if (!fits(was) && level.layers > SCROLLED) continue;
    const p = await at(level);
    if (p && good(p)) { best = p; break; }
  }
  return { at, best };
}

// True when a is the clearer picture and loses no label and no badge: on one screen first, then fewer cramped wires, then fewer crossings.
function clearer(a, b) {
  if (a.labels < b.labels || a.notes > b.notes) return false;
  for (const by of [(p) => Number(!fits(p)), (p) => p.tight, (p) => p.crossings]) if (by(a) !== by(b)) return by(a) < by(b);
  return false;
}

export async function clearPicture(spec) {
  if (ownGeometry(spec)) return pictureWithLabels(spec);
  const ways = [await wayOf(await pictureWithLabels(copyOf(spec)))];
  const first = ways[0].best;
  if (spec[CALM]?.turns && (!fits(first) || first.tight || first.crossings)) try {
    // The other way has to hold the same labels, so they are not searched for again.
    const other = Object.assign(copyOf(spec), { direction: spec.direction === 'DOWN' ? 'RIGHT' : 'DOWN' }), kept = new Set(first.edges.filter((e) => e.label).map((e) => e.id));
    other.links.forEach((l) => { if (!kept.has(l.id)) delete l.label; });
    const p = await pictureOf(other), turned = await wayOf({ ...p, spec: other, left: first.left, warnings: first.left ? [...p.warnings, first.left] : p.warnings });
    ways[clearer(turned.best, first) ? 'unshift' : 'push'](turned);
  } catch (e) { if (!expected(e)) throw e; }
  const { best } = ways[0];
  if (!best.tight || !fits(best)) return best;
  // No picture on one screen has clear wires, so the page may scroll: the least room that clears them all.
  for (const level of [...LEVELS].reverse()) for (const way of ways) {
    const p = await way.at(level);
    if (p && !p.tight && p.labels >= best.labels && p.notes <= best.notes && p.crossings <= best.crossings && p.fit >= SMALLEST) return p;
  }
  return best;
}
