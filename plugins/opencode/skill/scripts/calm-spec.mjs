// TASK-186.2 and TASK-186.3: the spec of a checked CALM architecture (readCalm in calm.mjs). assemble lays the layer of a second
// file over the architecture (calm-second.mjs reads that file and passes its entries in); with no layer it is the spec of the
// CALM file alone. Looks, sizes, steps, traffic and the rule for large pictures live here, so calm.mjs only reads the file.
import { textWidth } from './metrics.mjs';
import { textRoom, contentHeight, sectionLines } from './sections.mjs';
import { resolve } from 'node:path';
import { decisionStory } from './calm-options.mjs';
import { roomForTitles } from './calm-c4.mjs';
import { flowsBeside, openDetails } from './calm-files.mjs';
import { lookOfType } from './finos.mjs';
import { mergeInfo } from './calm-info.mjs';
import { allocator, kindOf, readCalm, calmKind, OTHER_DOCUMENTS } from './calm.mjs';
import { CALM, isObj } from './values.mjs';

// The look of each node type is the icon and colour CALM Hub gives it (assets/finos, TASK-230); a store and a document keep a shape of their own,
// which says what the icon would.
const SHAPES = new Map([['database', 'database'], ['datastore', 'database'], ['data-store', 'database'], ['data-asset', 'document']]);
// The look of each known wire type (TASK-211). Every one has a dash or width of its own, so they differ without colour too.
const WIRE_LOOKS = new Map([
  ['sync', { color: '#64748b', width: 2.5 }], ['async', { color: '#c084fc', dash: '8 5' }], ['event', { color: '#f59e0b', dash: '3 4' }],
  ['stream', { color: '#2dd4bf', dash: '12 4 2 4' }], ['data', { color: '#60a5fa', width: 3 }], ['batch', { color: '#f472b6', dash: '16 6' }],
]);
// Any other type takes the next of these, in the order the file names them. A second file gives it a look of its own under edgeKinds.
const OTHER_WIRES = [{ color: '#fb7185', dash: '6 3 2 3' }, { color: '#a3e635', dash: '10 3' }, { color: '#22d3ee', dash: '2 3' }, { color: '#fbbf24', dash: '14 4 4 4' }];
const LEGEND_MAX = 6; // as validate allows
const TRAFFIC = { request: { color: '#38bdf8', shape: 'circle', filled: true }, answer: { color: '#4ade80', shape: 'circle', filled: false } };
const LABELS = { request: 'Request', answer: 'Answer' };
const CARD_H = 44;
// More cards than this: the picture draws only the parts its steps play, unless the second file says "all" (TASK-186.3).
export const LARGE = 24;
// Parts no step plays stand side by side in one row: up to 8 always fit, refusals start at about 10 (measured on 330 random files, TASK-186.3).
const IDLE_MAX = 8;

// TASK-220 and later: what a spec field says when there is something to say.
const infoOf = (x) => (x.info?.length ? { info: x.info } : {});
// The checks every CALM reader makes: a failure names the path, the problem and the fix.
export const fail = (path, problem, fix) => { throw new Error(`Invalid spec at ${path}: ${problem}. Fix: ${fix}`); };
export const ok = (c, path, problem, fix) => { if (!c) fail(path, problem, fix); };
const arr = (v) => (Array.isArray(v) ? v : []);
// Built-in tables are read as own keys only: a name such as constructor is an ordinary kind name.
const own = (table, key) => (Object.hasOwn(table, key) ? table[key] : undefined);
const lookOf = (type) => { const { color, icon } = lookOfType(type), shape = SHAPES.get(type.toLowerCase()); return shape ? { color, shape } : { color, ...(icon ? { icon } : {}) }; };
// The kinds, edge kinds or traffic of a spec: a base map with the overlay laid over each entry. Built from entries, so that a key
// named __proto__ stays an own property.
const laidMap = (base, overlay) => {
  const m = new Map(Object.entries(base));
  for (const [k, v] of Object.entries(overlay)) m.set(k, { ...(m.get(k) ?? {}), ...v });
  return Object.fromEntries(m);
};
const endOf = (ref) => (typeof ref === 'string' ? ref.split('.')[0] : ref);

// TASK-231: a pattern is never drawn; CALM's own tool makes an architecture from it, or checks one against it.
const OTHER_FIX = {
  flow: () => 'pass the architecture file, the one with nodes and relationships; to play this flow, list its file under flows in a second file next to the architecture',
  decorator: () => 'pass the architecture file, the one with nodes and relationships; to show what this decorator says, list its file under decorators in a second file next to the architecture',
  pattern: (file) => `a pattern is not drawn; make an architecture from it with "npx @finos/calm-cli generate -p ${file} -o my.architecture.json" (calm generate -p <pattern>) and pass that, or check an architecture you have with "npx @finos/calm-cli validate -p ${file} -a my.architecture.json" (calm validate -p <pattern> -a <architecture>)`,
};

// The file as a spec, or the error for a CALM document that is not an architecture.
// at: { folder: where the file is, interfaces, chain: the pages above }.
export function specFromCalm(json, file, { folder, chain = [], interfaces } = {}) {
  const kind = calmKind(json);
  if (kind !== 'architecture') throw new Error(`Invalid CALM file ${file} at $: this is ${OTHER_DOCUMENTS[kind]}, not an architecture. Fix: ${OTHER_FIX[kind]?.(file) ?? 'pass the architecture file, the one with nodes and relationships'}`);
  if (folder === undefined) return specOf(readCalm(json, file));
  const full = resolve(folder, file), found = [], flowFiles = flowsBeside(json, full, found), arch = readCalm(json, file, flowFiles, { interfaces });
  arch.notes.push(...found);
  arch.pages = openDetails(arch, full, chain, { interfaces });
  arch.beside = flowFiles.map((x) => x.file);
  return specOf(arch);
}

// An architecture without a flow or a decision has nothing to play (TASK-248): its page is the whole picture at rest, in one step with nothing
// dimmed, and the Details list its parts with their descriptions. overviewOf gives the fields of the layer for assemble.
export const nothingToPlay = (arch) => !arch.flows.length && !arch.decisions.length;
export function overviewOf(arch) {
  const items = [...arch.boundaries, ...arch.cards].map((p) => [p.name, (p.description ?? p.about ?? '').replace(/\s+/g, ' ').trim()]).filter(([, said]) => said).map((p) => p.join(': '));
  return { still: true, parts: 'all', stillInfo: items.length ? [{ title: 'Parts', items }] : [],
    steps: [{ title: 'All parts', caption: `The parts of ${arch.title}${arch.wires.length ? ' and how they connect' : ''}.`, journeys: [] }] };
}

// The size of a card from its texts, measured as validate measures them: the widest single line (the title at 13 px, every other
// line at 12 px, sections included) must fit the room of the card's look, at least 130 px in steps of 10 px. The height holds the
// lines (contentHeight) with a margin of 8 px, and is at least one row of 44 px, so a card with one sub-line keeps 44 px.
// look: { shape, icon } of the card itself, its own shape and icon first, then its kind's.
export function sizeOf(n, look) {
  const title = String(n.title ?? ''), sub = arr(n.sub).map(String);
  const sections = arr(n.sections).filter(isObj).map((x) => ({ ...(typeof x.title === 'string' ? { title: x.title } : {}), lines: arr(x.lines).map(String) }));
  const node = { title, sub, sections };
  const need = Math.max(textWidth(title, 13), ...sub.map((t) => textWidth(t, 12)), ...sectionLines(node).flat().map((t) => textWidth(t, 12)));
  let w = 130;
  while (textRoom(w, look.shape, !!look.icon) < need) w += 10;
  return [w, Math.max(CARD_H, contentHeight(node) + 8)];
}

// The parts of the architecture before any second file: cards with sizes and looks, wires, boundaries, and the kinds they use.
export function draftOf(arch) {
  const kinds = new Map(), edgeKinds = new Map();
  const nodes = arch.cards.map((c) => {
    const look = { ...lookOf(c.type), ...(c.grey ? { color: c.grey } : {}) };
    if (!kinds.has(c.kind)) kinds.set(c.kind, { color: look.color, ...(look.icon ? { icon: look.icon } : {}), ...(look.shape ? { shape: look.shape } : {}) });
    // The technology of a part stands under its title in place of the type, which its panel then names (TASK-232).
    const sub = [c.line ?? c.technology ?? c.type], info = c.technology || c.line ? { info: mergeInfo([{ title: 'Facts', items: [`Type: ${c.type}`] }], c.info) } : infoOf(c);
    return { id: c.id, kind: c.kind, title: c.name, sub, size: sizeOf({ title: c.name, sub }, look), ...(c.description ? { about: c.description } : {}), ...info, ...(c.group ? { group: c.group } : {}) };
  });
  // A typed wire's kind is its type. Drawn both ways it is a kind of its own, <type>-both, with the look of its type.
  const wireTypes = new Map(), typed = (w) => (w.type && !['link', 'both'].includes(kindOf(w.type)) ? kindOf(w.type) : null);
  const alloc = allocator(new Set(['link', 'both', ...arch.wires.map(typed).filter(Boolean)])), bothOf = new Map(), looks = new Map();
  const links = arch.wires.map((w) => {
    const type = typed(w);
    let kind = w.both ? 'both' : 'link', look = { color: '#64748b' };
    if (type) {
      if (!looks.has(type)) looks.set(type, WIRE_LOOKS.get(type) ?? OTHER_WIRES[[...looks.keys()].filter((k) => !WIRE_LOOKS.has(k)).length % OTHER_WIRES.length]);
      look = looks.get(type);
      if (w.both && !bothOf.has(type)) bothOf.set(type, alloc(`${type}-both`));
      kind = w.both ? bothOf.get(type) : type;
      wireTypes.set(kind, { type, label: w.type.charAt(0).toUpperCase() + w.type.slice(1).replace(/[-_]/g, ' ') });
    }
    if (!edgeKinds.has(kind)) edgeKinds.set(kind, { ...look, ...(w.both ? { start: 'arrow', end: 'arrow' } : {}) });
    return { id: w.id, from: w.from, to: w.to, kind, ...(w.label ? { label: w.label } : {}), ...(w.about ? { about: w.about } : {}), ...infoOf(w) };
  });
  const groups = arch.boundaries.map((b) => ({ id: b.id, title: b.name, ...(b.sub ? { sub: b.sub } : {}), ...(b.parent ? { parent: b.parent } : {}), ...(b.about ? { about: b.about } : {}), ...infoOf(b) }));
  return { title: arch.title, kinds: Object.fromEntries(kinds), edgeKinds: Object.fromEntries(edgeKinds), nodes, links, groups, wireTypes };
}

const joins = (x, y) => x.rel === y.rel && !x.back && y.back && x.moves.length === 1 && y.moves.length === 1;

// The transitions of a flow in runs of one sequence number: equal numbers start together.
export function runsOf(transitions) {
  const runs = [];
  for (const t of transitions) {
    const run = runs[runs.length - 1];
    if (run && run[0].n === t.n) run.push(t); else runs.push([t]);
  }
  return runs;
}

// The message ids of one run (equal sequence numbers): the first move of number n is t<n>, the next ones t<n>-2, t<n>-3 and so on,
// counted across the run. A sequence diagram's messages and its journeys both take their ids here, so they always match.
export function messageIdsOf(run) {
  let k = 0;
  return run.flatMap((t) => t.moves.map((m) => {
    const id = k === 0 ? `t${t.n}` : `t${t.n}-${k + 1}`;
    k++;
    return { id, t, m };
  }));
}

// The journeys of a sequence diagram's step: one journey for each message, with its id. A run starts when the one before has ended,
// plus a short pause (the first at 0.4); its moves start together. An answer is a message and a journey of its own (no round trip).
export function messageJourneysOf(runs) {
  const out = [];
  let wait = null;
  for (const run of runs) {
    const start = wait === null ? { at: 0.4 } : { at: `${wait}.end`, offset: 0.2 };
    const ids = messageIdsOf(run);
    for (const { id, t } of ids) out.push({ id, kind: t.back ? 'answer' : 'request', links: [id], ...start });
    if (ids.length) wait = ids[ids.length - 1].id;
  }
  return out;
}

// The journeys of one step from its runs. A run starts when the one before has ended, plus a short pause; the first starts at
// 0.4. A run of one request directly followed by one answer over the same wire is one round trip, with the request's id.
export function journeysOf(runs) {
  const out = [];
  let wait = null;
  for (let gi = 0; gi < runs.length; gi++) {
    const run = runs[gi], next = runs[gi + 1];
    const start = wait === null ? { at: 0.4 } : { at: `${wait}.end`, offset: 0.2 };
    if (run.length === 1 && next && next.length === 1 && joins(run[0], next[0])) {
      const id = `t${run[0].n}`;
      out.push({ id, kind: 'request', reply: 'answer', roundTrip: true, ...start, route: [run[0].moves[0].from, run[0].moves[0].to] });
      wait = id;
      gi++;
      continue;
    }
    let k = 0, last = null;
    for (const t of run) {
      for (const m of t.moves) {
        last = k === 0 ? `t${t.n}` : `t${t.n}-${k + 1}`;
        k++;
        out.push({ id: last, kind: t.back ? 'answer' : 'request', ...start, route: [m.from, m.to] });
      }
    }
    if (last !== null) wait = last;
  }
  return out;
}

// The step's title: From → To for its first move; several targets of one source read From → To, To; otherwise the first and "and N more".
// A step with no move is named by its container and parts, or by its relationship id.
export function titleOf2(moves, ts, names) {
  const name = (id) => names.get(id) ?? id;
  if (!moves.length) {
    const label = ts.map((t) => t.label).find((l) => l.members) ?? null;
    if (label) return `${name(label.container)}: ${label.members.map(name).join(', ')}`;
    return ts[0].rel;
  }
  const sources = [...new Set(moves.map((m) => m.from))];
  if (sources.length === 1 && moves.length > 1) return `${name(sources[0])} → ${moves.map((m) => name(m.to)).join(', ')}`;
  return `${name(moves[0].from)} → ${name(moves[0].to)}${moves.length > 1 ? ` and ${moves.length - 1} more` : ''}`;
}

// The caption: the descriptions, each ending in a full stop, joined by a space; without any, the title with a full stop.
export function captionOf(ts, title) {
  const desc = ts.map((t) => t.desc).filter(Boolean).map((d) => (/[.!?]$/.test(d) ? d : `${d}.`));
  return desc.length ? desc.join(' ') : `${title}.`;
}

// One step of a flow's own steps: its runs (the default, one step per run, or two runs that are a round trip).
export function stepOf(runs, names, journeys = journeysOf) {
  const moves = runs[0].flatMap((t) => t.moves.map((m) => ({ ...m, back: t.back })));
  const title = titleOf2(moves, runs[0], names);
  return { title, caption: captionOf(runs.flat(), title), journeys: journeys(runs) };
}

// The steps a flow plays by default: one step for each sequence number, and a round trip joined into one step.
export function stepsOfFlow(flow, names, journeys = journeysOf) {
  const runs = runsOf(flow.transitions), out = [];
  for (let i = 0; i < runs.length; i++) {
    const run = runs[i], next = runs[i + 1];
    if (run.length === 1 && next && next.length === 1 && joins(run[0], next[0])) { out.push(stepOf([run, next], names, journeys)); i++; } else out.push(stepOf([run], names, journeys));
  }
  return out;
}

// A flow as a story: its id, title and about, and its default steps.
export function flowStory(flow, names) {
  return { id: flow.id, title: flow.name, ...(flow.about ? { about: flow.about } : {}), ...infoOf(flow), steps: stepsOfFlow(flow, names) };
}

// The traffic kinds that the journeys use, the reply of a round trip included, in the order they first appear.
function trafficOf(steps) {
  const kinds = [];
  const add = (k) => { if (typeof k === 'string' && !kinds.includes(k)) kinds.push(k); };
  for (const s of steps) for (const j of arr(s?.journeys)) {
    add(j?.kind);
    add(j?.reply);
    for (const map of [j?.via, j?.replyVia]) if (isObj(map)) for (const v of Object.values(map)) add(v);
  }
  return kinds;
}

// The cards a picture draws for: the ends of the moves its steps play, and every card a step names (chips, badges, appear, ghost).
// The ends of the links a journey names count too. The parts of the author's nodes entries do not.
function usedCards(steps, links) {
  const ends = new Map(links.map((l) => [l.id, [endOf(l.from), endOf(l.to)]]));
  const used = new Set();
  for (const s of steps) {
    for (const j of arr(s?.journeys)) {
      for (const id of arr(j?.route)) used.add(endOf(id));
      for (const id of arr(j?.links)) for (const end of ends.get(id) ?? []) used.add(end);
    }
    for (const c of arr(s?.chips)) if (isObj(c)) used.add(endOf(c.node));
    for (const id of [...Object.keys(isObj(s?.badges) ? s.badges : {}), ...arr(s?.appear), ...arr(s?.ghost)]) used.add(endOf(id));
  }
  return used;
}

// The sizes of nodes, each from its texts and look, unless the second file gives a size (authoredSize). kinds: the kinds of the spec.
export function sizedNodes(nodes, authoredSize, kinds) {
  const look = (n) => { const k = own(kinds, n.kind) ?? {}; return { shape: n.shape || k.shape, icon: n.icon || k.icon }; };
  return nodes.map((n) => (authoredSize.has(n.id) ? n : { ...n, size: sizeOf(n, look(n)) }));
}

// The traffic of a spec: the built-in kinds the steps use, with the overlay laid over them; and the legend, unless the second file
// writes one. A kind the steps use that has no built-in look is declared by the author only.
export function trafficFor(steps, overlay = {}, legend) {
  const used = trafficOf(steps);
  const defaults = Object.fromEntries(used.filter((k) => own(TRAFFIC, k)).map((k) => [k, { ...TRAFFIC[k] }]));
  const traffic = laidMap(defaults, Object.fromEntries(Object.entries(overlay).map(([k, v]) => [k, { ...(own(TRAFFIC, k) ?? {}), ...v }])));
  const declared = Object.keys(traffic);
  const shown = legend !== undefined ? legend : used.filter((k) => declared.includes(k)).map((k) => ({ kind: k, label: own(LABELS, k) ?? k.charAt(0).toUpperCase() + k.slice(1) }));
  return { traffic, legend: shown };
}

export { laidMap };

// The parts drawn: all of them, or with more than LARGE cards or more than IDLE_MAX parts no step plays (or parts "used") only the
// ones in use, with the boundaries that hold one of them and the wires whose ends are both drawn. Returns the lists and the note
// of the parts left out.
function fitParts({ nodes, links, groups, steps }, mode, fromSecond) {
  const used = usedCards(steps, links);
  const idle = nodes.filter((n) => !used.has(n.id)).length;
  const cut = mode === 'used' || (mode === undefined && (nodes.length > LARGE || idle > IDLE_MAX));
  if (!cut) return { nodes, links, groups, notes: [], unusedDrawn: idle > 0 };
  const kept = nodes.filter((n) => used.has(n.id)), drawn = new Set(kept.map((n) => n.id));
  const parent = new Map(groups.map((g) => [g.id, g.parent]));
  const boxes = new Set();
  for (const n of kept) {
    boxes.add(n.id);
    for (let g = n.group, guard = 0; g !== undefined && guard <= groups.length; g = parent.get(g), guard++) boxes.add(g);
  }
  const left = nodes.length - kept.length;
  const notes = left && mode === undefined ? [{ path: '$.nodes', problem: `${left} of ${nodes.length} parts are left out, since no step plays them; a picture with more than ${LARGE} parts, or with more than ${IDLE_MAX} that no step plays, draws only the parts in use`,
    fix: fromSecond ? 'write "parts": "all" in the second file to draw every part, or "parts": "used" to keep this choice and hide this warning' : 'add a second file for this CALM file with "parts": "all" to draw every part' }] : [];
  return { nodes: kept, links: links.filter((l) => drawn.has(l.from) && drawn.has(l.to)), groups: groups.filter((g) => boxes.has(g.id)), notes, unusedDrawn: false };
}

// Lays each entry over the item with its id, field by field; an entry for an id the architecture does not have is ignored here
// (the reader refused it already).
const laid = (base, entries) => {
  const out = base.map((x) => ({ ...x }));
  const at = new Map(out.map((x, i) => [x.id, i]));
  for (const { id, rest } of entries) { const i = at.get(id); if (i !== undefined) Object.assign(out[i], rest); }
  return out;
};

// The author's look of a wire type also goes to the wires of that type drawn both ways; only the arrows stay their own.
function wireLooks(wireTypes, overlay) {
  const out = new Map(Object.entries(overlay));
  for (const [kind, { type }] of wireTypes) {
    if (kind === type || !Object.hasOwn(overlay, type)) continue;
    const { start, end, ...look } = overlay[type];
    out.set(kind, { ...look, ...(out.get(kind) ?? {}) });
  }
  return Object.fromEntries(out);
}

// One legend line for each wire type that is drawn, in the order of the wires.
function wireLegend(wireTypes, links) {
  const seen = new Set(), out = [];
  for (const { kind } of links) {
    const t = wireTypes.get(kind);
    if (t && !seen.has(t.type)) { seen.add(t.type); out.push({ kind, label: t.label }); }
  }
  return out;
}

// The spec of an architecture, with the layer of a second file (or none). The layer is checked already: presentation (copied as
// written), title, nodes, links (wire ids), groups, kinds, edgeKinds and traffic (overlays), legend, steps or stories, parts, notes.
export function assemble(arch, layer = null) {
  const L = layer ?? {};
  const draft = draftOf(arch);
  const authoredSize = new Set((L.nodes ?? []).filter((e) => Object.hasOwn(e.rest, 'size')).map((e) => e.id));
  const kinds = laidMap(draft.kinds, L.kinds ?? {}), edgeKinds = laidMap(draft.edgeKinds, wireLooks(draft.wireTypes, L.edgeKinds ?? {}));
  const nodes = laid(draft.nodes, L.nodes ?? []), links = laid(draft.links, L.links ?? []), groups = laid(draft.groups, L.groups ?? []);
  const body = L.steps !== undefined ? { steps: L.steps, stillInfo: L.stillInfo, ...infoOf({ info: L.flowInfo }) }
    : L.stories !== undefined ? { stories: L.stories }
      : flowBody(arch);
  const steps = body.steps ?? body.stories.flatMap((st) => st.steps);
  const fit = fitParts({ nodes, links: links, groups, steps }, L.parts, L.fromSecond === true);
  const { traffic, legend: moves } = trafficFor(steps, L.traffic, L.legend);
  const legend = L.legend !== undefined ? moves : [...moves, ...wireLegend(draft.wireTypes, fit.links)].slice(0, LEGEND_MAX);
  const authored = (names) => new Set(Object.keys(names));
  const pick = (all, keep, ownKeys) => Object.fromEntries(Object.entries(all).filter(([k]) => keep.has(k) || ownKeys.has(k)));
  const drawnNodes = sizedNodes(fit.nodes, authoredSize, kinds);
  if (L.closed) {
    roomForTitles(drawnNodes, fit.groups, authoredSize);
    for (const g of fit.groups) { if (L.closed.get(g.id)?.length) g.closed = L.closed.get(g.id); else delete g.sub; }
  }
  const out = {
    version: 1, direction: 'DOWN', ...pageInfo(arch, body), ...(L.presentation ?? {}),
    title: L.title !== undefined ? L.title : draft.title,
    kinds: pick(kinds, new Set(drawnNodes.map((n) => n.kind)), authored(L.kinds ?? {})),
    edgeKinds: pick(edgeKinds, new Set(fit.links.map((l) => l.kind)), authored(L.edgeKinds ?? {})),
    traffic, legend,
    ...(fit.groups.length ? { groups: fit.groups } : {}),
    nodes: drawnNodes, links: fit.links,
    ...(body.steps ? { steps: body.steps } : { stories: body.stories }),
  };
  const notes = [...arch.notes, ...(L.notes ?? []), ...fit.notes];
  const floors = floorsFrom(arch.cards.filter((c) => drawnNodes.some((n) => n.id === c.id)), out.floors, notes);
  if (floors) out.floors = floors;
  // A timeline (TASK-197) draws every part of its moments, and its steps are not a second file's: no unused-parts note applies to it.
  // The labels the reader made from descriptions and interfaces: the build may drop one that finds no room; one the author wrote stays.
  const written = new Set((L.links ?? []).filter((e) => Object.hasOwn(e.rest, 'label')).map((e) => e.id));
  const autoLabels = new Set(fit.links.filter((l) => l.label && !written.has(l.id)).map((l) => l.id));
  Object.defineProperty(out, CALM, { value: { file: arch.file, notes, unusedDrawn: fit.unusedDrawn && !L.timeline && !L.still, timeline: L.timeline === true, autoLabels, turns: L.presentation?.direction === undefined, pages: arch.pages ?? [], beside: arch.beside ?? [] }, enumerable: true });
  return out;
}

// What the page says about the architecture as a whole; a flow played as plain steps has no story to say it under, so it is said here too.
export function pageInfo(arch, body) {
  const flow = body?.info?.map((x) => ({ ...x, title: `${x.title} of the flow` })) ?? [];
  return infoOf({ info: [...(body?.stillInfo ?? []), ...(arch.info ?? []), ...flow] });
}

// Without a second file: one flow gives the steps (each focused); two or more give a story each.
function flowBody(arch) {
  const cards = new Set(arch.cards.map((c) => c.id));
  const stories = [...arch.flows.map((f) => flowStory(f, arch.names)), ...arch.decisions.map((d) => decisionStory(d, cards))];
  if (stories.length === 1) return { steps: stories[0].steps.map((s) => (s.ghost ? s : { ...s, focus: true })), ...infoOf(stories[0]) };
  return { stories };
}

// The spec of the CALM file alone (TASK-186.2). Without a flow it is a picture at rest; a flow without a wire has nothing to move along.
export function specOf(arch) {
  if (nothingToPlay(arch)) return assemble(arch, overviewOf(arch));
  if (!arch.wires.length) throw new Error(`Invalid CALM file ${arch.file} at $.relationships: no relationship connects parts, so there is no wire to draw. Fix: add a connects or interacts relationship between two parts`);
  return assemble(arch, null);
}

// The floors of the 3D view (TASK-232). tier in the metadata of a part names its floor; the floors come in the order the CALM file first names
// them. floors in a second file only orders and titles them: an entry names a tier, or lists its parts, and a part listed on another floor than
// that of its tier is an error. cards: those drawn; written: floors of the second file or undefined. Returns the floors, or undefined.
const FLOORS_MAX = 8;
function floorsFrom(cards, written, notes) {
  const tiers = new Map();
  for (const c of cards) if (c.tier) tiers.set(c.tier, [...(tiers.get(c.tier) ?? []), c.id]);
  if (!tiers.size) return undefined;
  if (written === undefined) {
    const without = cards.filter((c) => !c.tier);
    const why = without.length ? `${without.length} part${without.length === 1 ? ' has' : 's have'} no tier in the metadata: ${without.slice(0, 6).map((c) => `"${c.name}"`).join(', ')}${without.length > 6 ? ', ...' : ''}`
      : tiers.size > FLOORS_MAX ? `the metadata names ${tiers.size} tiers and the 3D view has at most ${FLOORS_MAX} floors` : null;
    if (why) notes.push({ path: '$.nodes', problem: `${why}; the build picks the floors of the 3D view instead`, fix: 'give every part a tier, or none, and use at most 8 names; or list the floors under floors in a second file' });
    return why ? undefined : [...tiers].map(([tier, nodes]) => ({ title: tier, nodes }));
  }
  if (!Array.isArray(written)) return written; // the validator names it
  const tierOf = new Map(cards.map((c) => [c.id, c.tier])), floorOf = new Map();
  const claim = (tier, i, path, who) => {
    const at = floorOf.get(tier) ?? i;
    ok(at === i, path, `${who} belongs to tier "${tier}", which is floor ${at + 1}`, 'put the parts of one tier on one floor, or change tier in the metadata of the part');
    floorOf.set(tier, i);
  };
  const named = written.map((f, i) => {
    if (!isObj(f)) return null;
    if (f.tier !== undefined) ok(tiers.has(f.tier), `$.floors[${i}].tier`, `no part has the tier "${f.tier}" in its metadata`, `use one of ${[...tiers.keys()].map((t) => `"${t}"`).join(', ')}`);
    const tier = f.tier ?? (tiers.has(f.title) ? f.title : null);
    if (tier !== null) claim(tier, i, `$.floors[${i}]`, 'the floor');
    return tier;
  });
  return written.map((f, i) => {
    if (!isObj(f)) return f;
    const { tier, ...rest } = f;
    if (f.nodes === undefined && named[i] !== null) return { title: named[i], ...rest, nodes: tiers.get(named[i]) };
    (Array.isArray(f.nodes) ? f.nodes : []).forEach((id, k) => {
      const t = tierOf.get(id), p = `$.floors[${i}].nodes[${k}]`;
      if (!t) return;
      ok(named[i] === null || named[i] === t, p, `"${id}" has the tier "${t}" in its metadata, and this floor is the tier "${named[i]}"`, `move it to the floor of "${t}", or change tier in the metadata of the part`);
      named[i] = t;
      claim(t, i, p, `"${id}"`);
    });
    return rest;
  });
}
