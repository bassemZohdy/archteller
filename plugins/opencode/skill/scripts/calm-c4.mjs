// TASK-230: the C4 levels of a CALM architecture, by the C4 mapping standard 1.1 of FINOS. "c4" in a second file names the mapping: true for
// the standard's default, or the path of a mapping file. kindsOf gives each part its C4 kind by the rules of the standard (mapping, nesting,
// structure, external); withLevels rebuilds the architecture as read (readCalm) with those kinds, and levelsOf writes one step for the system
// context, one for each software system with containers and one for each container with components, and then the flows, one step each.
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { textWidth } from './metrics.mjs';
import { allocator } from './calm.mjs';
import { clean } from './calm-info.mjs';
import { pathProblem } from './calm-files.mjs';
import { fail, runsOf, stepOf } from './calm-spec.mjs';
import { DEFAULT_MAPPING, defaultMapping } from './finos.mjs';
import { isObj, text } from './values.mjs';

const LEVELS = ['software-system', 'container', 'component'];
const KINDS = ['person', ...LEVELS, 'deployment-node', 'enterprise-boundary', 'hidden'];
const LABEL = { person: 'Person', 'software-system': 'Software system', container: 'Container', component: 'Component' };
const level = (kind) => LEVELS.indexOf(kind);

// ---- the mapping --------------------------------------------------------------------------------------------------------
// The mapping c4 names, with those it extends laid under it: { types: Map(node type -> { kind, external }), nesting }.
export function readMapping(value, folder) {
  if (value === undefined || value === false) return null;
  if (value === true) return merged([defaultMapping()], () => {});
  const bad = pathProblem(value, 'true, or the path of a C4 mapping file', 'acme.c4-mapping.json');
  if (bad) fail('$.c4', ...bad);
  const chain = [], seen = [];
  let full = resolve(folder, value), name = value;
  for (;;) {
    if (seen.includes(full)) fail('$.c4', `the mappings extend each other in a loop: ${chain.map((m) => m.name).join(', ')}`, 'let one of them extend nothing, or the default mapping');
    seen.push(full);
    if (!(existsSync(full) && statSync(full).isFile())) fail('$.c4', `the mapping "${name}" does not exist`, 'write the path of an existing C4 mapping file, or true for the default mapping');
    let json;
    try { json = JSON.parse(readFileSync(full, 'utf8').replace(/^\uFEFF/, '')); } catch { bad1(name, '$', 'the file is not valid JSON', 'make the file valid JSON'); }
    if (!isObj(json) || !text(json['unique-id']) || isObj(json.nodes)) bad1(name, '$', 'this is not a C4 mapping', 'pass a document of the CALM C4 mapping standard, with unique-id and node-types');
    chain.push({ ...json, name });
    if (json.extends === undefined) break;
    if (typeof json.extends === 'string' && DEFAULT_MAPPING.test(json.extends)) { chain.push(defaultMapping()); break; }
    if (pathProblem(json.extends)) bad1(name, '$.extends', `"${clean(String(json.extends))}" cannot be loaded; ArchTeller follows no address`, 'extend the default mapping of the standard, or save the other mapping beside this one and write its path');
    full = resolve(dirname(full), json.extends); name = json.extends;
  }
  return merged(chain.reverse(), bad1);
}
const bad1 = (file, path, problem, fix) => { throw new Error(`Invalid C4 mapping ${file} at ${path}: ${problem}. Fix: ${fix}`); };

function merged(list, bad) {
  const types = new Map();
  let nesting = 'demote';
  for (const m of list) {
    const map = m['node-types'] ?? {};
    if (!isObj(map)) bad(m.name, '$.node-types', 'must be an object', 'map each node type to a C4 kind');
    for (const [type, v] of Object.entries(map)) {
      const kind = isObj(v) ? v.kind : v, external = isObj(v) && v.external === true;
      if (!KINDS.includes(kind)) bad(m.name, `$.node-types.${type}`, kind === undefined ? 'names no C4 kind' : `unknown C4 kind "${clean(String(kind))}"`, `use one of ${KINDS.join(', ')}`);
      if (external && !Object.hasOwn(LABEL, kind)) bad(m.name, `$.node-types.${type}`, `a ${kind} cannot be external`, `use external only with ${Object.keys(LABEL).join(', ')}`);
      types.set(type, { kind, external });
    }
    if (m.nesting !== undefined && !['demote', 'strict'].includes(m.nesting)) bad(m.name, '$.nesting', 'must be "demote" or "strict"', 'use one of them, or leave it out');
    nesting = m.nesting ?? nesting;
  }
  return { types, nesting };
}

// ---- the kinds ------------------------------------------------------------------------------------------------------------
// The C4 kind of every part, as Map(raw id -> { kind, up, external }): up is the nearest part above it that has a C4 level, by composed-of.
// parts: Map(raw id -> { type, name }); holder: Map(raw id -> raw id of what it is composed in). conflict(raw, text) hears what the standard calls one.
export function kindsOf(parts, holder, { types, nesting }, conflict) {
  const out = new Map();
  const enterprise = [...parts.values()].some((p) => types.get(p.type)?.kind === 'enterprise-boundary');
  const of = (raw) => {
    if (out.has(raw)) return out.get(raw);
    const mapped = types.get(parts.get(raw).type), above = [];
    for (let h = holder.get(raw); h !== undefined; h = holder.get(h)) above.push(h);
    const up = above.find((h) => level(of(h).kind) >= 0), upLevel = up === undefined ? -1 : level(of(up).kind);
    let kind = mapped?.kind;
    if (kind === undefined || (level(kind) >= 0 && level(kind) <= upLevel && nesting === 'demote')) kind = LEVELS[Math.min(upLevel + 1, 2)];
    const say = (what) => conflict(raw, what);
    if (above.some((h) => of(h).kind === 'person')) say('is inside a person');
    if (kind === 'person' && up !== undefined) say(`is a person inside "${parts.get(up).name}"`);
    if (level(kind) >= 0 && upLevel === 2) say(`is inside the component "${parts.get(up).name}"`);
    else if (level(kind) >= 0 && level(kind) <= upLevel) say(`is a ${kind} inside the ${LEVELS[upLevel]} "${parts.get(up).name}"`);
    if (kind === 'component' && upLevel < 1) say('is a component with no container above it');
    const external = Object.hasOwn(LABEL, kind) && (mapped?.external === true || (enterprise && !above.some((h) => of(h).kind === 'enterprise-boundary')));
    const x = { kind, up, external };
    out.set(raw, x);
    return x;
  };
  for (const raw of parts.keys()) of(raw);
  return out;
}

// ---- the picture --------------------------------------------------------------------------------------------------------------
const GREY = '#94a3b8';
// The architecture with its C4 kinds: a boundary for each system and container that holds parts, one for the enterprise, and one for the system the
// standard calls implicit, which holds the containers that no system holds. Parts and boundaries that C4 does not show are left out, with their wires.
export function withLevels(arch, mapping) {
  const { parts, holder } = arch.tree, note = (problem, fix = 'none needed; change the node type or the mapping to change it') => arch.notes.push({ path: '$.nodes', problem: `C4: ${problem} (in ${arch.file})`, fix });
  const kinds = kindsOf(parts, holder, mapping, (raw, what) => note(`"${parts.get(raw).name}" ${what}`));
  const raws = arch.rawIds, ids = new Map([...raws].map(([id, raw]) => [raw, id])), kindOfId = (id) => kinds.get(raws.get(id));
  const shows = (id) => Object.hasOwn(LABEL, kindOfId(id).kind);
  const isBox = (raw) => level(kinds.get(raw).kind) >= 0 || kinds.get(raw).kind === 'enterprise-boundary';
  const boxes = new Set([...holder.values()].filter(isBox)); // the parts that hold others and are drawn as a boundary
  const boxOf = (raw) => { let h = holder.get(raw); while (h !== undefined && !boxes.has(h)) h = holder.get(h); return h === undefined ? undefined : ids.get(h); };
  const gone = [...raws.keys()].filter((id) => !shows(id) && arch.cards.some((c) => c.id === id));
  const cards = arch.cards.filter((c) => shows(c.id));
  // Parts of a container that no system holds: into the implicit system.
  const loose = (raw) => { const k = kinds.get(raw); return k.kind === 'container' && k.up === undefined; };
  const top = [...parts.keys()].filter(loose), system = allocator(new Set(raws.keys()))('c4-system');
  const inside = top.some((raw) => !kinds.get(raw).external);
  const enterpriseId = top.map((raw) => boxOf(raw)).find((id) => id !== undefined);
  const group = (raw, own) => (own ? ids.get(raw) : loose(raw) ? system : boxOf(raw) ?? null);
  const known = new Map(arch.boundaries.map((b) => [b.id, b])), info = arch.source.parts;
  const line = (raw) => `[${LABEL[kinds.get(raw).kind] ?? 'Enterprise'}]`;
  const boundaries = [...(top.length ? [{ id: system, name: arch.title, parent: inside ? enterpriseId ?? null : null, about: 'The software system that its containers imply: the CALM file does not name one.', info: [], sub: ['[Software system]'], c4: 'software-system' }] : []),
    ...[...boxes].map((raw) => ({ info: info.get(raw).info, about: info.get(raw).description, ...(known.get(ids.get(raw)) ?? {}), id: ids.get(raw), name: parts.get(raw).name, parent: group(raw, false), sub: [line(raw)], c4: kinds.get(raw).kind }))];
  const drawn = new Set(cards.map((c) => c.id)), lost = new Set();
  const wires = arch.wires.filter((w) => { const keep = drawn.has(w.from) && drawn.has(w.to); if (!keep) lost.add(w.id); return keep; });
  if (gone.length) note(`${gone.length} part${gone.length === 1 ? '' : 's'} with no place on a C4 level ${gone.length === 1 ? 'is' : 'are'} not drawn${lost.size ? `, nor ${lost.size === 1 ? 'the wire' : `the ${lost.size} wires`} to ${gone.length === 1 ? 'it' : 'them'}` : ''}: ${gone.slice(0, 6).map((id) => `"${arch.names.get(id)}"`).join(', ')}${gone.length > 6 ? ', ...' : ''}`);
  const unnamed = [...new Set([...parts.values()].map((p) => p.type))].filter((t) => !mapping.types.has(t));
  if (unnamed.length) note(`the mapping does not name ${unnamed.map((t) => `"${clean(t)}"`).join(', ')}; the kind of ${unnamed.length === 1 ? 'this type' : 'these types'} comes from where the part stands`, 'none needed; name the type in a C4 mapping file and write its path as c4 to choose');
  const flows = arch.flows.map((f) => ({ ...f, transitions: f.transitions.map((t) => ({ ...t, moves: t.moves.filter((m) => !lost.has(m.wire)) })) }));
  return { ...arch, boundaries, wires, flows, c4: kinds,
    cards: cards.map((c) => {
      const raw = raws.get(c.id), { kind, external } = kinds.get(raw);
      return { ...c, group: group(raw, boxes.has(raw)), line: `[${LABEL[kind]}${c.technology && kind !== 'person' ? `: ${c.technology}` : ''}]`, ...(external ? { kind: `${c.kind}-external`, grey: GREY } : {}) };
    }) };
}

// A closed box holds its title at 16 px, so one card of each system and container that is closed must be wide enough for it.
export function roomForTitles(nodes, groups, authoredSize) {
  const parent = new Map(groups.map((g) => [g.id, g.parent]));
  const within = (id, box) => { for (let g = id, k = 0; g !== undefined && k <= groups.length; g = parent.get(g), k++) if (g === box) return true; return false; };
  for (const g of groups) {
    const mine = nodes.filter((n) => n.group !== undefined && within(n.group, g.id)), need = Math.ceil(Math.max(textWidth(String(g.title ?? ''), 16), ...(g.sub ?? []).map((t) => textWidth(t, 13))) / 10) * 10 + 10;
    if (mine.length && !mine.some((n) => n.size[0] >= need)) { const widest = mine.reduce((a, b) => (b.size[0] > a.size[0] && !authoredSize.has(b.id) ? b : a)); widest.size = [need, widest.size[1]]; }
  }
}

// The steps, and the steps in which each boundary is one closed box: Map(boundary id -> step numbers).
export function levelsOf(arch) {
  const { boundaries, cards, names } = arch, steps = [], closed = new Map(boundaries.map((b) => [b.id, []]));
  const of = (c4) => boundaries.filter((b) => b.c4 === c4), systems = of('software-system'), containers = of('container');
  const step = (st, shut) => { steps.push({ journeys: [], ...st }); shut.forEach((b) => closed.get(b.id).push(steps.length)); };
  const holds = (b) => cards.some((c) => c.group === b.id && c.id !== b.id) || boundaries.some((x) => x.parent === b.id);
  const said = (b) => (b.about ? `${/[.!?]$/.test(b.about) ? b.about : `${b.about}.`}` : '');
  step({ title: 'System context', caption: 'The software systems, the people who use them and the systems outside.' }, systems);
  for (const s of systems.filter(holds)) step({ title: `Containers: ${s.name}`, caption: `${said(s)} Its containers and what they talk to.`.trim(), zoom: s.id }, [...systems.filter((x) => x !== s), ...containers]);
  for (const c of containers.filter(holds)) step({ title: `Components: ${c.name}`, caption: `${said(c)} Its components.`.trim(), zoom: c.id }, containers.filter((x) => x !== c));
  for (const f of arch.flows) {
    if (!f.transitions.some((t) => t.moves.length)) continue;
    const { journeys, caption } = stepOf(runsOf(f.transitions), names), about = f.about && (/[.!?]$/.test(f.about) ? f.about : `${f.about}.`);
    step({ title: f.name, caption: about || (caption.length <= 200 ? caption : `${f.name}.`), focus: true, journeys, ...(f.info.length ? { info: f.info } : {}) }, []);
  }
  return { steps, closed };
}
