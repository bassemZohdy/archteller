// TASK-197: a CALM timeline (its moments, each the path of one complete CALM architecture) as a spec: one step for each moment, and in
// each step the parts of that moment in their place. Each architecture is read on its own by readCalm, so a problem names that file.
// The results are merged: parts by their raw unique-id, wires by their two raw ends. The diagram ids are given out once, after the
// merge. assemble (calm-spec.mjs) lays out the picture; this module works out the marks of each card, boundary and wire.
// TASK-197.3: a second file that names the timeline in calm lays its titles, colours, texts, steps (by moment), pacing and legend over the
// picture (specFromSecondTimeline). The marks of the picture stay here: the second file cannot write them.
import { basename, dirname, resolve } from 'node:path';
import { titleOf, idOf, allocator, kindOf, safeName } from './calm.mjs';
import { orderMoments, captionOfMoment, isReal } from './calm-moments.mjs';
import { assemble, runsOf, stepOf, fail, ok } from './calm-spec.mjs';
import { calmPath, readArch, overlaysOf, listOf, readOptions, OWN } from './calm-second.mjs';
import { closest } from './unknown-fields.mjs';
import { schemaNotes, adrsOf, controlsOf, patternOf, mergeInfo } from './calm-info.mjs';
import { leftOutNotes } from './calm-fields.mjs';
import { CALM, flat, isObj, text } from './values.mjs';

const DATE = /^\d{4}-\d{2}-\d{2}$/;
// The seconds a step keeps after its last event (pacing.tail), so that each step can be read as it plays.
const TAIL = 5;

// A date written YYYY-MM-DD that exists in the calendar (2026-02-30 and 2030-13-01 do not). Today's date is never read.
export function isRealDate(s) {
  if (typeof s !== 'string' || !DATE.test(s)) return false;
  const [y, m, d] = s.split('-').map(Number);
  const t = new Date(Date.UTC(y, m - 1, d));
  return t.getUTCFullYear() === y && t.getUTCMonth() === m - 1 && t.getUTCDate() === d;
}

// A refusal about the timeline itself: the path in it, the problem and the fix, under the timeline's name (as the calm of a second file writes it).
const reporterOf = (name) => (path, problem, fix) => { throw new Error(`Invalid CALM file ${name} at ${path}: ${problem}. Fix: ${fix}`); };

// A note of the timeline, unless the same one is already there (the same file can be a moment twice).
const dedupe = (notes) => {
  const seen = new Set();
  return notes.filter((n) => { const key = `${n.path}\n${n.problem}\n${n.fix}`; if (seen.has(key)) return false; seen.add(key); return true; });
};

// A moment with no architecture: a pattern in its place is named, since a pattern is not an architecture.
function noArchitecture(m, archAt, report) {
  const keys = [...Object.keys(m), ...(isObj(m.details) ? Object.keys(m.details) : [])];
  if (keys.some((k) => /pattern/i.test(k))) report(archAt, 'is missing, and the moment names a pattern: a pattern is not an architecture',
    'write the architecture of this moment as detailed-architecture, the path of a complete CALM architecture file');
  report(archAt, 'is missing', 'write the path of the complete CALM architecture of this moment as detailed-architecture');
}

// A valid-from that is a real date, else undefined, with a note that leaves it out.
function validDate(m, at, notes) {
  if (m['valid-from'] === undefined) return undefined;
  if (isRealDate(m['valid-from'])) return m['valid-from'];
  notes.push({ path: `${at}.valid-from`, problem: `valid-from "${String(m['valid-from'])}" is not a real date, so it is left out`,
    fix: 'write the date as YYYY-MM-DD, such as 2027-01-01, or leave valid-from out' });
  return undefined;
}

// The moments of the timeline, checked. Each: { id, name, description, path (as written), full, at, valid }.
function momentsOf(json, folder, report, notes) {
  if (!Array.isArray(json.moments)) report('$.moments', 'must be a list of moments', 'write moments as a JSON array, one for each version, oldest first');
  if (json.moments.length < 2) report('$.moments', `the timeline has ${json.moments.length} moment${json.moments.length === 1 ? '' : 's'}, and it needs at least two to show a change`,
    'add the other versions as moments, in order');
  const ids = new Set();
  return json.moments.map((m, i) => {
    const at = `$.moments[${i}]`;
    if (!isObj(m)) report(at, 'must be an object', 'write a moment with unique-id, name and details');
    if (!text(m['unique-id'])) report(`${at}.unique-id`, 'must be a non-empty string', 'give the moment a unique-id');
    if (ids.has(m['unique-id'])) report(`${at}.unique-id`, `duplicate unique-id "${m['unique-id']}"`, 'give each moment its own unique-id');
    ids.add(m['unique-id']);
    if (!text(m.name)) report(`${at}.name`, 'must be a non-empty string', 'name the moment, such as the release it describes');
    if (m.description !== undefined && typeof m.description !== 'string') report(`${at}.description`, 'must be a string', 'use a string, or "" for none');
    const archAt = `${at}.details.detailed-architecture`, value = isObj(m.details) ? m.details['detailed-architecture'] : undefined;
    if (value === undefined) noArchitecture(m, archAt, report);
    calmPath(value, archAt, 'the path of a CALM architecture file', 'versions/v1.architecture.json', report);
    return { id: m['unique-id'], raw: m, place: at, name: m.name, description: typeof m.description === 'string' ? m.description : '', path: value,
      full: resolve(folder, value), at: archAt, valid: validDate(m, at, notes), info: mergeInfo(adrsOf(m.adrs), controlsOf(m.controls), patternOf(m.details)) };
  });
}

// The index of the moment that is true today, or -1 when current-moment is left out. It must be the unique-id of a moment.
function currentOf(json, moments, report) {
  if (json['current-moment'] === undefined) return -1;
  const id = json['current-moment'];
  const i = text(id) ? moments.findIndex((m) => m.id === id) : -1;
  if (i >= 0) return i;
  const near = text(id) ? closest(id, moments.map((m) => m.id)) : null;
  return report('$.current-moment', text(id) ? `"${id}" is not the unique-id of a moment` : 'must be the unique-id of a moment',
    near ? `use "${near}", the closest unique-id of a moment, or leave current-moment out` : 'use the unique-id of the moment that is true today, or leave current-moment out');
}

// The moments a list of version indices names, quoted, for a warning.
const momentsList = (vs, ks) => ks.map((k) => `"${vs[k].moment.id}"`).join(', ');

// The raw unique-ids of the parts of the versions, in order of first appearance, each with its merged texts and place, from the latest
// version that has the part: latest, drawn (a card or a boundary), cards and boundaries (version indices), group (the boundary its card sits
// in: itself for a container that is a card) and holder of the boundary (from the latest version that draws it as a boundary).
// The changes of the parts (moved, renamed, retyped) are returned for summarize, which words them once the picture is known.
// The latest version of a list: of those that are or were real, when there is one, so that a proposal does not rename what is there (TASK-226).
const latestOf = (vs, ks) => { const real = ks.filter((k) => isReal(vs[k].moment)); return (real.length ? real : ks).slice(-1)[0]; };

function partsOf(vs) {
  const S = vs.map((v) => v.arch.source), order = [], seen = new Set();
  S.forEach((s) => { for (const raw of s.parts.keys()) if (!seen.has(raw)) { seen.add(raw); order.push(raw); } });
  const idx = (pred) => vs.map((_, k) => k).filter(pred);
  const parts = new Map(), changes = { moved: [], renamed: [], retyped: [] };
  for (const raw of order) {
    const at = (k) => S[k].parts.get(raw);
    const present = idx((k) => at(k) !== undefined);
    const cards = idx((k) => at(k) !== undefined && at(k).card);
    const boundaries = idx((k) => at(k) !== undefined && at(k).boundary);
    const drawn = idx((k) => cards.includes(k) || boundaries.includes(k));
    const latest = latestOf(vs, present), last = at(latest);
    const bHolder = boundaries.length ? at(latestOf(vs, boundaries)).holder : null;
    parts.set(raw, { raw, name: last.name, type: last.type, description: last.description, technology: last.technology, tier: last.tier, info: last.info, holder: last.holder,
      group: last.container && last.card ? raw : last.holder, bHolder, present, cards, boundaries, drawn, card: last.card });
    collectChanges(parts.get(raw), S, changes);
  }
  return { S, order, parts, changes };
}

// The changes of a part over the versions that draw it (as a card or a boundary): a holder that differs (it moved, a boundary too), a name
// that differs (renamed) and a type that differs (retyped). Each is collected once per part, for summarize.
function collectChanges(p, S, changes) {
  const drawn = p.drawn.map((k) => S[k].parts.get(p.raw));
  if (new Set(drawn.map((d) => d.name)).size > 1) changes.renamed.push({ raw: p.raw, name: p.name, first: drawn[0].name });
  if (new Set(drawn.map((d) => d.type)).size > 1) changes.retyped.push(p.name);
  if (new Set(drawn.map((d) => d.holder)).size > 1) changes.moved.push(p.name);
}

// One warning for each kind of change, naming every part: "3 parts moved …", "2 parts are shown with their latest name …", and the
// singular for one. The names are the parts' latest names, in the order the parts first appear. A renamed part whose titles the second
// file writes (titled: raw ids) is left out: its picture shows the title it writes.
const quoted = (xs) => xs.map((x) => `"${x}"`).join(', ');
function summarize({ moved, renamed, retyped }, titled) {
  const out = [];
  if (moved.length) {
    const head = moved.length === 1 ? '1 part moved to another boundary and stands in its latest one' : `${moved.length} parts moved to another boundary and stand in their latest one`;
    out.push({ path: '$.moments', problem: `${head} from the first step: ${quoted(moved)}`,
      fix: 'none needed: the picture places each part in its latest boundary' });
  }
  const shown = renamed.filter((r) => !titled.has(r.raw));
  if (shown.length) {
    const head = shown.length === 1 ? '1 part is shown with its latest name' : `${shown.length} parts are shown with their latest name`;
    out.push({ path: '$.moments', problem: `${head} from the first step: ${shown.map((r) => `"${r.first}" as "${r.name}"`).join(', ')}`,
      fix: 'none needed: a card has one name in the picture' });
  }
  if (retyped.length) {
    const head = retyped.length === 1 ? '1 part is shown with its latest type' : `${retyped.length} parts are shown with their latest type`;
    out.push({ path: '$.moments', problem: `${head} from the first step: ${quoted(retyped)}`,
      fix: 'none needed: a card has one type in the picture' });
  }
  return out;
}

// The boundaries drawn at all: those that hold a card in the picture, directly or through a boundary they hold. One that holds none
// (its parts all stand in another boundary in their latest moment) is left out, with a warning.
function boundariesOf(parts, vs, warnings) {
  const drawnAt = [...parts.values()].filter((p) => p.boundaries.length);
  const cardGroups = new Set(), children = new Map();
  for (const p of parts.values()) if (p.cards.length && p.group !== undefined && p.group !== null) cardGroups.add(p.group);
  for (const p of drawnAt) if (p.bHolder !== null) children.set(p.bHolder, [...(children.get(p.bHolder) ?? []), p.raw]);
  const memo = new Map();
  const holds = (b, path = new Set()) => {
    if (memo.has(b)) return memo.get(b);
    if (path.has(b)) return false;
    path.add(b);
    const r = cardGroups.has(b) || (children.get(b) ?? []).some((c) => holds(c, path));
    path.delete(b);
    memo.set(b, r);
    return r;
  };
  for (const p of drawnAt) {
    if (!holds(p.raw)) warnings.push({ path: '$.moments', problem: `boundary "${p.name}" holds no part in its latest moment, so it is not drawn (in moments ${momentsList(vs, p.boundaries)})`,
      fix: 'none needed: its parts now stand in another boundary; keep one part in it to draw it' });
  }
  return drawnAt.filter((p) => holds(p.raw)).map((p) => p.raw);
}

// The wires of the versions, matched by their two raw ends whatever the direction. Each: the first relationship (for the id), the wire of the
// latest version that draws it (its direction is the one drawn), the versions that draw it, and every relationship that draws it (rels).
// A warning when versions draw it differently.
function wiresOf(vs, S, parts, warnings) {
  const byEnds = new Map();
  S.forEach((s, k) => {
    for (const w of s.wires) {
      const key = [w.from, w.to].sort().join('\n');
      if (!byEnds.has(key)) byEnds.set(key, { first: w, at: new Map(), rels: new Set() });
      const e = byEnds.get(key);
      e.at.set(k, w);
      for (const r of w.rels) e.rels.add(r);
    }
  });
  return [...byEnds.values()].map((e) => {
    const ks = [...e.at.keys()], latest = e.at.get(latestOf(vs, ks));
    const dirs = (w) => (w.both ? [`${w.from}>${w.to}`, `${w.to}>${w.from}`] : [`${w.from}>${w.to}`]).sort().join(' ');
    if (new Set(ks.map((k) => dirs(e.at.get(k)))).size > 1) {
      const name = (raw) => parts.get(raw).name;
      warnings.push({ path: '$.moments', problem: `the wire between "${name(latest.from)}" and "${name(latest.to)}" is drawn in the direction of its latest moment; moments ${momentsList(vs, ks)} draw it differently`,
        fix: 'none needed: the picture draws the wire once, in the latest direction; make the moments agree to show one direction' });
    }
    return { rel: e.first.rel, latest, ks, rels: [...e.rels], at: e.at };
  });
}

// Every name a wire of the picture answers to (TASK-197.3): its merged id, and each raw relationship that draws it and that id's safeName
// form. A name can answer to several wires (a relationship whose ends differ between versions), so each name keeps a list of wire ids.
function namesOf(wires) {
  const names = new Map();
  const add = (name, id) => { const list = names.get(name) ?? []; if (!list.includes(id)) list.push(id); names.set(name, list); };
  for (const w of wires) for (const name of [w.id, ...w.rels, ...w.rels.map(safeName)]) add(name, w.id);
  return names;
}

// The marks of one card over the steps: ghost and badges (NEW, CHANGED, GONE) by step index. appear is set by the caller.
// CHANGED: its name, type, description, holder, interfaces, controls or details (print) differ from the version it follows, which must have the
// part. In a moment that did not happen each of the three marks reads PROPOSED or REJECTED (TASK-226).
const changed = (a, b) => a.print !== b.print || a.name !== b.name || a.type !== b.type || a.description !== b.description || a.holder !== b.holder;
function cardMarks(p, S, vs, marks) {
  const at = (k) => S[k].parts.get(p.raw);
  for (let k = 0; k < vs.length; k++) {
    const was = vs[k].moment.prev, word = markWord(vs[k].moment);
    if (was < 0) continue;
    if (p.cards.includes(k)) {
      if (at(was) === undefined) marks.badges[k].set(p.id, word('new'));
      else if (changed(at(was), at(k))) marks.badges[k].set(p.id, word('changed'));
    } else if (p.cards.includes(was) && at(k) === undefined) {
      marks.ghost[k].push(p.id);
      marks.badges[k].set(p.id, word('gone'));
    }
  }
}
const markWord = (m) => (b) => (m.state === 'proposed' || m.state === 'rejected' ? m.state : b);

// The badges of the wires (TASK-228): one that joins two parts the moment before had is NEW on its line; one whose direction, type, texts,
// interfaces or controls changed is CHANGED. A wire of a new part has none, since the part says it.
const wirePrint = (w) => JSON.stringify([w.from, w.to, w.both, w.type, w.about, w.label, w.info]);
function wireMarks(e, id, S, vs, marks) {
  for (const k of e.ks) {
    const was = vs[k].moment.prev, w = e.at.get(k);
    if (was < 0 || !S[was].parts.has(w.from) || !S[was].parts.has(w.to)) continue;
    const before = e.at.get(was), b = before === undefined ? 'new' : wirePrint(before) !== wirePrint(w) ? 'changed' : null;
    if (b) marks.wires[k][id] = markWord(vs[k].moment)(b);
  }
}

// The picture: the cards, boundaries and wires with their diagram ids (given out here, once), and the marks of each step.
function pictureOf(vs, S, parts, order, warnings) {
  const n = vs.length;
  const cardRaws = order.filter((raw) => parts.get(raw).cards.length);
  const boundaryRaws = new Set(boundariesOf(parts, vs, warnings));
  const allocPart = allocator(new Set()), id = new Map();
  for (const raw of order) if (cardRaws.includes(raw) || boundaryRaws.has(raw)) id.set(raw, allocPart(idOf(raw)));
  const marks = { ghost: Array.from({ length: n }, () => []), badges: Array.from({ length: n }, () => new Map()), wires: Array.from({ length: n }, () => ({})) };
  const cards = cardRaws.map((raw) => {
    const p = parts.get(raw);
    const group = p.group !== undefined && p.group !== null && boundaryRaws.has(p.group) ? id.get(p.group) : undefined;
    const card = { id: id.get(raw), raw, name: p.name, type: p.type, kind: kindOf(p.type), description: p.description, technology: p.technology, tier: p.tier, info: p.info, group, cards: p.cards };
    cardMarks(card, S, vs, marks);
    return card;
  });
  const boundaries = [...boundaryRaws].map((raw) => {
    const p = parts.get(raw), parent = p.bHolder !== null && boundaryRaws.has(p.bHolder) ? id.get(p.bHolder) : null;
    const own = cardRaws.includes(raw) ? { about: '', info: [] } : { about: flat(p.description), info: p.info }; // a container that is a card too says these on its card
    return { id: id.get(raw), raw, name: p.name, parent, ks: p.boundaries, ...own };
  });
  const allocWire = allocator(new Set());
  const wires = wiresOf(vs, S, parts, warnings).map((w) => [w, allocWire(idOf(w.rel))]).map(([w, wid]) => (wireMarks(w, wid, S, vs, marks), {
    id: wid, key: [w.latest.from, w.latest.to].sort().join('\n'), from: id.get(w.latest.from), to: id.get(w.latest.to), both: w.latest.both, type: w.latest.type,
    label: w.latest.label, about: w.latest.about, info: w.latest.info, ks: w.ks, rels: w.rels,
  }));
  return { cards, boundaries, wires, marks };
}

// The step numbers (1-based, as the spec counts them) of the steps in which a boundary or wire is not in the version: ks are its 0-based
// version indices, steps the steps of the picture, each with the version it shows (at).
const stepsHidden = (steps, ks) => steps.flatMap((st, i) => (ks.includes(st.at) ? [] : [i + 1]));

// The steps: one for each moment, with the cards that appear in it (when they are not in every step), the ghosts and the badges, and after it
// one for each flow that is new or changed there. Each as { at: version index, id: moment, flow: ids of the flow or null, step }.
function stepsOf(vs, pic, flows) {
  const n = vs.length, { cards, marks } = pic;
  return vs.flatMap((v, k) => {
    const m = v.moment, title = flat(m.name), step = { title, caption: captionOfMoment(m, title) };
    const appear = cards.filter((c) => c.cards.includes(k) && c.cards.length < n).map((c) => c.id);
    const ghost = marks.ghost[k], badges = Object.fromEntries(marks.badges[k]);
    if (appear.length) step.appear = appear;
    if (ghost.length) step.ghost = ghost;
    if (Object.keys(badges).length) step.badges = badges;
    if (Object.keys(marks.wires[k]).length) step.linkBadges = marks.wires[k];
    const info = mergeInfo(m.info, v.arch.info); // what the moment and its architecture say about themselves
    if (info.length) step.info = info;
    return [{ at: k, id: m.id, flow: null, step }, ...flows[k].map((f) => ({ at: k, id: m.id, flow: f.names, step: { ...f.step, ...(appear.length ? { appear } : {}) } }))];
  });
}

// The flows each moment plays (TASK-227): those that are new, or read differently, compared with the moment it follows. A flow plays in one
// step, all its moves in order, over the wires of the merged picture.
function flowsOf(vs, pic) {
  const idOfRaw = new Map(pic.cards.map((c) => [c.raw, c.id])), names = new Map(pic.cards.map((c) => [c.id, c.name]));
  const read = vs.map((v) => new Map(v.arch.flows.map((f) => {
    const raw = v.arch.rawIds, end = (id) => idOfRaw.get(raw.get(id));
    const transitions = f.transitions.map((t) => ({ ...t, moves: t.moves.map((m) => ({ ...m, from: end(m.from), to: end(m.to) })) }));
    return [f.id, { flow: { ...f, transitions }, print: JSON.stringify([f.name, f.about, transitions.map((t) => [t.n, t.back, t.desc, t.moves.map((m) => [m.from, m.to])])]) }];
  })));
  return vs.map((v, k) => [...read[k]].filter(([id, f]) => v.moment.prev < 0 || read[v.moment.prev].get(id)?.print !== f.print).map(([id, { flow }]) => {
    const { journeys, caption } = stepOf(runsOf(flow.transitions), names), word = { proposed: 'Proposed. ', rejected: 'Rejected. ', aside: 'An alternative. ', planned: 'Planned. ' }[v.moment.state] ?? '';
    const said = flow.about ? (/[.!?]$/.test(flow.about) ? flow.about : `${flow.about}.`) : caption.length <= 200 ? caption : `${flow.name}.`;
    return { names: [id, flow.raw], step: { title: flow.name, caption: word + said, focus: true, journeys, ...(flow.info.length ? { info: flow.info } : {}) } };
  }));
}

// The timeline read and merged, without any second file: the moments, the picture, the steps of the moments and the notes (the warnings
// about the renamed parts are added by notesOf, once the second file is known). file: the timeline as its calm names it (or its name).
// opts: what the second file says about reading the architectures (readOptions in calm-second.mjs).
function modelOf(json, file, folder, { play = true, ...opts } = {}) {
  const report = reporterOf(file), notes = [...schemaNotes(json, file)], warnings = [];
  const written = momentsOf(json, folder, report, notes);
  const { moments } = orderMoments(written, currentOf(json, written, report), report);
  const vs = moments.map((moment) => ({ moment, arch: readArch(moment.path, moment.full, [], { at: moment.at, report, withFlows: play, beside: true, ...opts }) }));
  if (!vs.some((v) => v.arch.wires.length)) report('$.moments', 'no relationship connects parts in any moment, so there is no wire to draw',
    'add a connects or interacts relationship between two parts to one of the architectures');
  for (const v of vs) notes.push(...v.arch.notes);
  notes.push(...leftOutNotes(json, 'timeline', file));
  // A timeline shows how the picture changes: it opens no page below it and compares no options. Each is one note, with the names.
  const inside = new Set(vs.flatMap((v) => v.arch.details.map((d) => d.name))), choices = new Set(vs.flatMap((v) => v.arch.decisions.map((d) => d.title)));
  if (inside.size) notes.push({ path: '$.moments', problem: `the detailed architectures of parts are not opened from a timeline: ${quoted([...inside])}`, fix: 'none needed; build the architecture of a moment on its own to open them' });
  if (choices.size) notes.push({ path: '$.moments', problem: `the options of the architectures are not played in a timeline: ${quoted([...choices])}`, fix: 'none needed; build the architecture of a moment on its own to compare them' });
  const { S, order, parts, changes } = partsOf(vs);
  const pic = pictureOf(vs, S, parts, order, warnings);
  const steps = stepsOf(vs, pic, flowsOf(vs, pic));
  return { file, vs, pic, steps, changes, notes, warnings, title: titleOf(json, file, []) };
}

// The notes of the timeline: those of its architectures and dates, then the picture's warnings. The renamed-parts warning comes first, as
// it always has; titled (raw ids of the parts whose titles a second file writes) leaves those parts out of it.
function notesOf(m, titled) {
  return dedupe([...m.notes, ...summarize(m.changes, titled), ...m.warnings]);
}

// The spec of a timeline file. folder: the timeline's folder, the paths of the moments are read from it.
export function specFromTimeline(json, file, folder) {
  return drawTimeline(modelOf(json, file, folder), null);
}

// A pacing: five seconds for each step (TAIL), with the second file's pacing laid over it. A pacing that is not an object is kept as
// written, so that validate names it.
const pacingOf = (p) => (p === undefined ? { tail: TAIL } : isObj(p) ? { tail: TAIL, ...p } : p);

// The top-level fields a timeline does not draw (TASK-197.3): a flow, the parts, stories, traffic and badge rules belong to the CALM files
// and the moments. A diagram is the layered picture or none.
const TOP_REFUSED = {
  c4: ['a timeline draws its moments, not C4 levels', 'remove c4; write it in a second file over the architecture of one moment'],
  decorators: ['a decorator belongs to one architecture, and a timeline draws several', 'remove decorators; list them in a second file over the architecture of one moment'],
  parts: ['a timeline draws every part of its moments', 'remove parts; the picture draws every part'],
  stories: ['a timeline has one step for each moment, not stories', 'remove stories, and write the steps by moment'],
  badgeRules: ['the badges of a timeline are NEW, CHANGED and GONE, from its moments', 'remove badgeRules'],
};
function refuseTop(second) {
  for (const k of Object.keys(TOP_REFUSED)) if (Object.hasOwn(second, k)) fail(`$.${k}`, TOP_REFUSED[k][0], TOP_REFUSED[k][1]);
  ok(second.flows === undefined || (Array.isArray(second.flows) && !second.flows.length), '$.flows', 'a timeline plays the flows of its moments, so no flow file can be listed', 'remove flows, or write [] to play no flow');
  ok(second.diagram === undefined || second.diagram === 'layered', '$.diagram', 'a timeline draws the layered picture only', 'write "layered", or remove diagram');
}

// The fields a second file may not write over a timeline (TASK-197.3): what a part, wire or boundary shows at a step comes from the moments.
const MOMENT_REFUSED = {
  nodes: {
    group: ['the boundary a part is in comes from the architecture of its moment', 'remove it; change composed-of or deployed-in in that architecture'],
    ports: ['the connection points of a part come from the wires of the architectures', 'remove it; the wires are drawn from the relationships of the architectures'],
    from: ['the step a part appears in comes from its moments', 'remove it: a part is drawn in each moment that has it'],
    ghost: ['the steps a part is dimmed in come from its moments', 'remove it: a part that goes is dimmed by its moment'],
    newAt: ['the step a part is new in comes from its moments', 'remove it: NEW comes from the moments'],
    badges: ['the badges of a part come from its moments', 'remove it: NEW, CHANGED and GONE follow the moments'],
  },
  links: {
    from: ['the ends of a wire come from the architectures', 'remove it; the ends come from the relationship in the architecture of the moment'],
    to: ['the ends of a wire come from the architectures', 'remove it; the ends come from the relationship in the architecture of the moment'],
    from_step: ['the step a wire starts in comes from its moments', 'remove it: a wire is drawn in each moment that has it'],
    ghost: ['the steps a wire is dimmed in come from its moments', 'remove it: a wire that goes is hidden by its moment'],
    hidden: ['the steps a wire is not shown in come from its moments', 'remove it: a wire is drawn in each moment that has it'],
  },
  groups: {
    parent: ['the nesting of boundaries comes from the architectures', 'remove it, and change composed-of or deployed-in in the architecture of the moment'],
    from: ['the step a boundary appears in comes from its moments', 'remove it: a boundary is drawn in each moment that has it'],
    hidden: ['the steps a boundary is not shown in come from its moments', 'remove it: a boundary is drawn in each moment that has it'],
    closed: ['a closed boundary would hide what is new, changed or gone inside it', 'remove it: a reader can still fold the boundary on the page'],
  },
};
const MOMENT_WORDS = { table: MOMENT_REFUSED, where: 'the timeline', add: 'an architecture of a moment', addIt: 'an architecture of a moment' };

// The step fields a second file may write over a timeline: the moment it lays over, a title and a caption. The rest is the picture's.
const STEP_KEYS = ['moment', 'flow', 'title', 'caption'];
const STEP_REFUSED = {
  appear: ['which parts a step shows comes from the moments', 'remove it: a part is shown in each moment that has it'],
  ghost: ['the parts a step dims come from the moments', 'remove it: a part that goes is dimmed by its moment'],
  linkBadges: ['the badges of the wires come from the moments', 'remove it: NEW and CHANGED follow the moments'],
  badges: ['the badges of a step come from the moments', 'remove it: NEW, CHANGED and GONE follow the moments'],
  journeys: ['the moves of a step come from the flows of the moments', 'remove it: a step is one moment, or one flow of it'],
  chips: ['the chips of a step are not part of a timeline', 'remove it: a step is one moment, with its title and caption'],
  transitions: ['a flow of a moment plays in one step, so a step cannot name transitions', 'remove it: a step is one moment, or one flow of it'],
  focus: ['the focus of a step is set by the timeline', 'remove it'],
  zoom: ['the zoom of a step is not part of a timeline', 'remove it'],
  checkpoints: ['the checkpoints of a step are not part of a timeline', 'remove it'],
};
function stepKeyRefused(k, p) {
  if (k.startsWith('$') || STEP_KEYS.includes(k)) return;
  if (Object.hasOwn(STEP_REFUSED, k)) fail(`${p}.${k}`, STEP_REFUSED[k][0], STEP_REFUSED[k][1]);
  const near = closest(k, STEP_KEYS);
  fail(`${p}.${k}`, `unknown field "${k}"; a step of a timeline takes moment, flow, title and caption`, near ? `rename it to "${near}", or delete it` : 'delete it');
}

// The steps a second file writes, by moment: for each moment (in the order of the timeline) the title and caption it gives, when it gives
// them. The list has no order of its own, and a moment that is not listed keeps its own title and caption. A written caption replaces the
// whole caption, "Now, since" included.
function stepsOverlayOf(list, steps) {
  const out = steps.map(() => ({}));
  if (list === undefined) return out;
  const at = new Map(steps.flatMap((s, i) => (s.flow ? [] : [[s.id, i]])));
  const seen = new Set();
  listOf(list, '$.steps').forEach((e, i) => {
    const p = `$.steps[${i}]`;
    ok(isObj(e), p, 'must be an object', 'write { "moment": "<unique-id of a moment>", "title": "...", "caption": "..." }');
    for (const k of Object.keys(e)) stepKeyRefused(k, p);
    ok(text(e.moment), `${p}.moment`, 'must be the unique-id of a moment', 'name the moment by its unique-id, as the timeline file writes it');
    if (!at.has(e.moment)) {
      const near = closest(e.moment, [...at.keys()]);
      fail(`${p}.moment`, `"${e.moment}" is not the unique-id of a moment`, near ? `use "${near}", the closest unique-id of a moment` : 'use the unique-id of a moment, as the timeline file writes it');
    }
    let i0 = at.get(e.moment);
    if (e.flow !== undefined) {
      const here = steps.flatMap((s, k) => (s.flow && s.id === e.moment ? [k] : []));
      i0 = here.find((k) => steps[k].flow.includes(e.flow));
      ok(i0 !== undefined, `${p}.flow`, `"${e.flow}" is no flow that plays after the moment "${e.moment}"`, here.length ? `use ${here.map((k) => `"${steps[k].flow[1]}"`).join(' or ')}; a flow plays in the moment that adds or changes it` : 'remove flow; no flow is new or changed in this moment');
    }
    ok(!seen.has(i0), `${p}.moment`, e.flow === undefined ? `the moment "${e.moment}" is written twice` : `the flow "${e.flow}" of "${e.moment}" is written twice`, 'keep one step for each moment, and one for each flow of it');
    seen.add(i0);
    const own = out[i0];
    if (e.title !== undefined) { ok(text(e.title), `${p}.title`, 'must be text that is not blank', 'write the title of the step, or leave title out'); own.title = e.title; }
    if (e.caption !== undefined) { ok(text(e.caption), `${p}.caption`, 'must be text that is not blank', 'write the caption of the step, or leave caption out'); own.caption = e.caption; }
  });
  return out;
}

// The steps of the picture with a second file's title and caption laid over each (by moment index).
const overlaidSteps = (steps, overlay = []) => steps.map((st, k) => ({ ...st, ...(overlay[k] ?? {}) }));

// The parts whose every drawn piece (a card, a boundary) has its title written by the second file: their renamed warning is left out.
function titledRaws(pic, over) {
  const cardTitled = new Set(over.nodes.filter((e) => e.rest.title !== undefined).map((e) => e.id));
  const boundaryTitled = new Set(over.groups.filter((e) => e.rest.title !== undefined).map((e) => e.id));
  const pieces = new Map();
  for (const c of pic.cards) pieces.set(c.raw, [...(pieces.get(c.raw) ?? []), cardTitled.has(c.id)]);
  for (const b of pic.boundaries) pieces.set(b.raw, [...(pieces.get(b.raw) ?? []), boundaryTitled.has(b.id)]);
  return new Set([...pieces].filter(([, titles]) => titles.every(Boolean)).map(([raw]) => raw));
}

// The spec of a second file that names a timeline (TASK-197.3): the timeline's picture with the second file's title, entries for parts,
// wires and boundaries, steps by moment, pacing, legend and page settings. The moments are read from the timeline's folder, not from the
// second file's. json: the timeline, already read by the caller (read-spec.mjs), so a timeline is read once.
export function specFromSecondTimeline(second, folder, json) {
  refuseTop(second);
  const calm = second.calm;
  const m = modelOf(json, calm, dirname(resolve(folder, calm)), { ...readOptions(second), play: second.flows === undefined });
  const over = overlaysOf(second, { cards: m.pic.cards, boundaries: m.pic.boundaries, aliases: namesOf(m.pic.wires) }, MOMENT_WORDS);
  return drawTimeline(m, {
    title: second.title, over, steps: stepsOverlayOf(second.steps, m.steps), traffic: over.traffic, pacing: second.pacing, legend: second.legend,
    presentation: Object.fromEntries(Object.entries(second).filter(([k]) => !OWN.has(k))), titled: titledRaws(m.pic, over),
  });
}

// The spec from the picture: the architecture for assemble (every part drawn, no flows), and the layer (steps, hidden marks, pacing, and
// the entries of a second file: s, or null for the timeline alone). The entries of the picture's own marks come after the author's.
function drawTimeline(m, s) {
  const { vs, pic } = m, n = vs.length, total = m.steps.length;
  const over = s?.over ?? { nodes: [], links: [], groups: [], kinds: {}, edgeKinds: {} };
  const arch = {
    file: basename(m.file), title: m.title, names: new Map(), notes: [], aliases: new Map(), flows: [],
    decisions: [], cards: pic.cards, boundaries: pic.boundaries, wires: pic.wires, info: [],
  };
  const hiddenAt = (ks) => { const hidden = stepsHidden(m.steps, ks); return hidden.length ? { hidden } : {}; };
  const layer = {
    timeline: true, parts: 'all', title: s?.title !== undefined ? s.title : m.title, notes: notesOf(m, s?.titled ?? new Set()),
    presentation: { ...(s?.presentation ?? {}), pacing: pacingOf(s?.pacing) },
    nodes: [...over.nodes, ...pic.cards.map((c) => ({ id: c.id, rest: c.cards.length < n ? { from: total + 1 } : {} }))],
    links: [...over.links, ...pic.wires.map((w) => ({ id: w.id, rest: hiddenAt(w.ks) }))],
    groups: [...over.groups, ...pic.boundaries.map((b) => ({ id: b.id, rest: hiddenAt(b.ks) }))],
    kinds: over.kinds, edgeKinds: over.edgeKinds,
    steps: overlaidSteps(m.steps.map((x) => x.step), s?.steps), legend: s?.legend, traffic: s?.traffic,
  };
  const out = assemble(arch, layer);
  // The merge's own ids, for tests and tools: a raw unique-id (of the file as written) and a wire's two raw ends, each with its diagram id,
  // and the unique-id of each moment, which names a step in a message (namedPath).
  out[CALM].ids = new Map([...pic.cards, ...pic.boundaries].map((c) => [c.raw, c.id]));
  out[CALM].wireIds = new Map(pic.wires.map((w) => [w.key, w.id]));
  out[CALM].moments = m.steps.map((x) => (x.flow ? `${x.id}, ${x.flow[1]}` : x.id));
  return out;
}
