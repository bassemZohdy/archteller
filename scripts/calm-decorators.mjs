// TASK-229: CALM decorators, listed under decorators in a second file. The status of a deployment (FINOS's deployment standard) is a badge on
// the parts it applies to, the result of a control evaluation (FINOS's control-evaluation standard) a badge on the control in the panel, and
// any other decorator, and an evidence document, is named in the panel. The texts go into the architecture as read (readCalm), so that they
// reach the page like the rest of it. No address is followed, and what a decorator says that no standard names stays in its file.
// TASK-233: a decorator of type archteller is a second file in another form: target is its calm, data the rest.
import { dirname, resolve } from 'node:path';
import { clean, mergeInfo } from './calm-info.mjs';
import { calmKind, OTHER_DOCUMENTS } from './calm.mjs';
import { pathProblem } from './calm-files.mjs';
import { fail, ok } from './calm-spec.mjs';
import { closest } from './unknown-fields.mjs';
import { isObj, text } from './values.mjs';

const DEPLOYMENT = { pending: ['pending', 'idle'], 'in-progress': ['in-progress', 'warn'], completed: ['completed', 'ok'], failed: ['failed', 'warn'], 'rolled-back': ['rolled-back', 'warn'] };
const WORD = { pending: 'PENDING', 'in-progress': 'IN PROGRESS', completed: 'DEPLOYED', failed: 'FAILED', 'rolled-back': 'ROLLED BACK' };
const RESULT = { met: ['MET', 'ok'], 'not-met': ['NOT MET', 'warn'], 'not-applicable': ['N/A', 'idle'] };
const isEvidence = (json) => isObj(json) && isObj(json.evidence);

// The files under decorators, read and checked, as { json, file, at }. readFileAt and calmPath are those of the second file's reader.
export function readDecorators(list, folder, { calmPath, readFileAt }) {
  if (list === undefined) return [];
  ok(Array.isArray(list) && list.length > 0, '$.decorators', 'must be a list of paths of CALM decorator files', 'write it as a JSON array of paths, such as ["release.decorator.json"], or leave it out');
  const seen = new Set();
  return list.map((value, i) => {
    const at = `$.decorators[${i}]`, what = 'the path of a CALM decorator file';
    calmPath(value, at, what, 'release.decorator.json');
    const full = resolve(folder, value);
    ok(!seen.has(full), at, `"${value}" is listed twice`, 'list each decorator file once');
    seen.add(full);
    const json = readFileAt(value, full, at, 'CALM decorator file'), kind = calmKind(json);
    if (!isEvidence(json)) {
      ok(kind === 'decorator', at, `"${value}" is ${kind ? OTHER_DOCUMENTS[kind] ?? 'a CALM architecture' : 'not a CALM decorator'}`, 'name a CALM decorator file, the one with type, target and data');
      const bad = (path, problem, fix) => { throw new Error(`Invalid CALM file ${value} at ${path}: ${problem}. Fix: ${fix}`); };
      if (!text(json['unique-id'])) bad('$.unique-id', 'must be a non-empty string', 'give the decorator a unique-id');
      if (!text(json.type)) bad('$.type', 'must be a non-empty string', 'name what the decorator is about, such as "deployment"');
      if (!Array.isArray(json.target) || !json.target.length || !json.target.every(text)) bad('$.target', 'must be a list of paths or addresses', 'name the architecture the decorator is about');
      if (json['applies-to'] !== undefined && !(Array.isArray(json['applies-to']) && json['applies-to'].every(text))) bad('$.applies-to', 'must be a list of unique-ids', 'name parts, relationships or flows of the architecture, or leave it out for the whole of it');
      if (!isObj(json.data)) bad('$.data', 'must be an object', 'write what the decorator says as an object');
      if (json.type === 'archteller') fail(at, `"${value}" is a decorator of type archteller, which is a second file itself`, 'pass that file to ArchTeller, or move its data into this file');
    }
    return { json, file: value, at, full };
  });
}

// 2026-02-23T08:15:00Z reads 2026-02-23 08:15 UTC; any other text stays as it is.
const when = (v) => { const m = typeof v === 'string' ? /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})(?::\d{2}(?:\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/.exec(v.trim()) : null; return m ? `${m[1]} ${m[2]} ${m[3] === 'Z' ? 'UTC' : m[3]}` : text(v) ? clean(v) : ''; };
const later = (a, b) => (Date.parse(a) || 0) >= (Date.parse(b) || 0);

// The things of an architecture that a unique-id names, each with an info list, and the card a badge goes on: a part is its card or, when it
// is drawn as one, its boundary; a relationship is its wires; a flow is its story. With no id it is the architecture itself.
function finder(arch) {
  const partId = new Map([...arch.rawIds].map(([id, raw]) => [raw, id]));
  const flows = new Map(arch.flows.map((f) => [f.raw, f])), decisions = new Map(arch.decisions.map((d) => [d.raw ?? d.id, d]));
  const all = () => [...arch.cards, ...arch.boundaries, ...arch.wires, ...arch.flows, ...arch.decisions, arch];
  const find = (raw) => {
    if (partId.has(raw)) { const id = partId.get(raw), card = arch.cards.find((c) => c.id === id); return [card ?? arch.boundaries.find((b) => b.id === id)].filter(Boolean); }
    if (flows.has(raw)) return [flows.get(raw)];
    if (decisions.has(raw)) return [decisions.get(raw)];
    return (arch.aliases.get(raw) ?? []).map((id) => arch.wires.find((w) => w.id === id)).filter(Boolean);
  };
  return { find, all, has: (raw) => partId.has(raw) || flows.has(raw) || decisions.has(raw) || arch.relations.has(raw), names: () => [...partId.keys(), ...flows.keys(), ...arch.relations] };
}
const add = (thing, title, item) => { thing.info = mergeInfo(thing.info ?? [], [{ title, items: [item] }]); };

// Puts what the decorators say into the architecture. paths: the resolved paths of the architecture and of the flow files it plays.
// Returns the badge of each card, as a map of its id to a badge name; what cannot be used is a note.
export function applyDecorators(arch, decorators, paths) {
  const { find, all, has, names } = finder(arch), badges = new Map(), started = new Map(), results = [];
  const note = (d, problem, fix) => arch.notes.push({ path: d.at, problem: `${problem} (in ${d.file})`, fix });
  for (const d of decorators) {
    const { json } = d;
    if (isEvidence(json)) {
      const n = Array.isArray(json.evidence['evidence-paths']) ? json.evidence['evidence-paths'].length : 0;
      add(arch, 'Evidence', `${text(json.evidence['unique-id']) ? clean(json.evidence['unique-id']) : clean(d.file)}: ${n} file${n === 1 ? '' : 's'}`);
      continue;
    }
    // A target that is an address, or a place in a hub, cannot be compared; a path can.
    const local = json.target.filter((t) => !pathProblem(t));
    if (local.length === json.target.length && !local.some((t) => paths.includes(resolve(dirname(d.full), t)))) note(d, `the decorator says that it belongs to ${local.map((t) => `"${t}"`).join(', ')}, which is not the architecture of this file`, 'list it beside its own architecture, or correct its target');
    const ids = json['applies-to'] ?? [], on = [];
    for (const raw of ids) {
      if (!has(raw)) { const near = closest(raw, names()); note(d, `applies-to names "${clean(raw)}", which the architecture does not have`, near ? `use "${near}", the closest unique-id, or remove it` : 'use the unique-id of a part, a relationship or a flow, or remove it'); continue; }
      on.push(...find(raw).filter((t) => !on.includes(t)));
    }
    if (!ids.length) on.push(arch);
    if (json.type === 'deployment' && Object.hasOwn(DEPLOYMENT, json.data.status)) deployed(d, on);
    else if (json.type === 'control-evaluation' && isObj(json.data.control) && text(json.data.control['unique-id']) && Object.hasOwn(RESULT, json.data.status)) results.push({ ...d, on });
    else {
      if (json.type === 'deployment' || json.type === 'control-evaluation') note(d, `the decorator is a ${json.type} without what the standard asks for (${json.type === 'deployment' ? 'data.status' : 'data.control.unique-id and data.status'}), so it is only named`, `write data.status as one of ${Object.keys(json.type === 'deployment' ? DEPLOYMENT : RESULT).join(', ')}`);
      for (const t of on) add(t, 'Decorators', `${clean(json.type)}: ${clean(json['unique-id'])}`);
    }
  }
  for (const r of results.sort((a, b) => (later(a.json.data['evaluated-at'], b.json.data['evaluated-at']) ? 1 : -1))) evaluated(r);
  return badges;

  function deployed(d, on) {
    const { data } = d.json, [badge, tone] = DEPLOYMENT[data.status], from = when(data['start-time']), to = when(data['end-time']);
    const said = [[from, to && `to ${to}`].filter(Boolean).join(' '), text(data.notes) ? clean(data.notes) : ''].filter(Boolean).join(': ');
    for (const t of on) {
      add(t, 'Deployment', { text: said || clean(d.json['unique-id']), badge: WORD[data.status], tone });
      if (arch.cards.includes(t) && (!started.has(t.id) || later(data['start-time'], started.get(t.id)))) { badges.set(t.id, badge); started.set(t.id, data['start-time']); }
    }
  }

  // The result goes on the control where the architecture carries it: on the element that attached-to names, else wherever the control is.
  function evaluated({ on, ...d }) {
    const { control, status, findings } = d.json.data, name = clean(control['unique-id']), [badge, tone] = RESULT[status], at = when(d.json.data['evaluated-at']);
    const is = (it) => (it.text ?? it) === name || (it.text ?? it).startsWith(`${name}: `);
    const holds = (t) => (t.info ?? []).some((s) => s.title === 'Controls' && s.items.some(is));
    const home = text(control['attached-to']) ? find(control['attached-to']).filter(holds) : all().filter(holds);
    if (!home.length) note(d, `the control "${name}"${text(control['attached-to']) ? ` of "${clean(control['attached-to'])}"` : ''} is not in the architecture, so its result is only on what the decorator applies to`, 'correct data.control, or add the control to the architecture');
    const more = [...(at ? [`Checked ${at}`] : []), ...(status === 'not-met' && Array.isArray(findings) ? findings : []).filter((f) => isObj(f) && text(f.description)).map((f) => `Not met: ${clean(f.description)}`)];
    for (const t of home) t.info = t.info.map((s) => (s.title !== 'Controls' ? s : { ...s, items: s.items.flatMap((it) => (is(it) ? [{ ...it, text: it.text ?? it, badge, tone }, ...more] : [it])) }));
    for (const t of on) if (!home.includes(t)) add(t, 'Control results', { text: name, badge, tone });
  }
}

// The deployment badges on the cards that are drawn, in every step that gives the card no badge of its own.
export function withBadges(spec, badges) {
  const drawn = [...badges].filter(([id]) => spec.nodes.some((n) => n.id === id));
  if (!drawn.length) return spec;
  for (const list of spec.steps ? [spec] : spec.stories) list.steps = list.steps.map((st) => (isObj(st) ? { ...st, badges: { ...Object.fromEntries(drawn), ...(isObj(st.badges) ? st.badges : {}) } } : st));
  return spec;
}

// ---- the decorator form of a second file (TASK-233) ------------------------------------------------------------------------
export const isOurs = (json) => calmKind(json) === 'decorator' && json.type === 'archteller';
// The second file a decorator of type archteller stands for. Errors about it are named at their place in the decorator.
export function secondOfDecorator(json, read) {
  ok(Array.isArray(json.target) && json.target.length === 1, '$.target', 'must name one CALM file: the architecture or timeline to draw', 'write "target": ["shop.architecture.json"]');
  ok(isObj(json.data), '$.data', 'must be an object', 'write the presentation here, as in a second file, without calm');
  ok(!Object.hasOwn(json.data, 'calm'), '$.data.calm', 'the CALM file is named in target', 'remove calm from data');
  try { return read({ version: 1, ...json.data, calm: json.target[0] }); } catch (e) {
    e.message = e.message.replace(/^Invalid spec at \$\.calm\b/, 'Invalid spec at $.target[0]').replace(/^Invalid spec at \$\.(?!target)/, 'Invalid spec at $.data.');
    throw e;
  }
}
