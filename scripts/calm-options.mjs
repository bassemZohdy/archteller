// TASK-224: a decision of a CALM architecture (a relationship of type options) as a story: one step for each option, in which its wires play,
// and the parts that belong only to the other options are ghosted. calm.mjs reads the decisions; calm-spec.mjs and calm-second.mjs play them.
import { journeysOf } from './calm-spec.mjs';
import { flat, isObj, text } from './calm-info.mjs';

// The options of one decision, checked: { path, desc, nodes: raw ids, rels: raw ids, info }. endOf refuses a part that does not exist.
// A list of plain texts (older files) says nothing that can be drawn: null, with a note.
export function readOptions(body, bp, raw, { endOf, fail, note }) {
  if (!Array.isArray(body)) fail(bp, 'must be a list of options', 'write each option as { "description": "...", "nodes": [...], "relationships": [...] }');
  if (!body.length || body.every((o) => typeof o === 'string')) {
    note(bp.split('.relationship-type')[0], `options "${raw}" name no parts, so they are not drawn`, 'write each option as { "description": "...", "nodes": [...], "relationships": [...] } to play it');
    return null;
  }
  return body.map((o, i) => {
    const p = `${bp}[${i}]`, list = (key, what) => {
      if (o[key] === undefined) return [];
      if (!Array.isArray(o[key])) fail(`${p}.${key}`, `must be a list of ${what} ids`, `list the ${what}s of this option by unique-id`);
      return o[key];
    };
    if (!isObj(o)) fail(p, 'must be an object', 'write { "description": "...", "nodes": [...], "relationships": [...] }');
    if (!text(o.description)) fail(`${p}.description`, 'must be a non-empty string', 'say in a sentence what this option is');
    const controls = list('controls', 'control').filter(text).map(flat);
    return { path: p, desc: flat(o.description), nodes: list('nodes', 'part').map((n, k) => endOf(n, `${p}.nodes[${k}]`)), rels: list('relationships', 'relationship'),
      info: controls.length ? [{ title: 'Controls', items: controls }] : [] };
  });
}

const TITLE = 60; // letters of an option's description that serve as a title
const titled = (desc, k) => { const t = desc.replace(/\.$/, ''); return t.length <= TITLE ? t : `Option ${k + 1}`; };

// The decisions with the diagram's ids, once the wires are known. byRaw: relationships by unique-id; ids: idsOf in calm.mjs; allocId hands out
// story ids after those of the flows.
export function decisionsOf(relations, byRaw, ids, allocId, fail, closestId) {
  return relations.filter((r) => r.options).map((r) => {
    const options = r.options.map((o) => ({ ...o, parts: new Set(o.nodes.map((n) => ids.part.get(n))),
      moves: o.rels.flatMap((rid, k) => {
        const x = text(rid) ? byRaw.get(rid) : undefined;
        if (!x) { const near = text(rid) ? closestId(rid, [...byRaw.keys()]) : null; fail(`${o.path}.relationships[${k}]`, `unknown relationship "${rid}"`, near ? `use "${near}", the closest unique-id` : 'use the unique-id of a relationship of this file'); }
        return x.ends.map(([a, b], j) => ({ from: ids.part.get(a), to: ids.part.get(b), wire: x.wires[j].id, rel: rid }));
      }) }));
    for (const o of options) for (const m of o.moves) o.parts.add(m.from).add(m.to);
    return { id: allocId(r.raw), raw: r.raw, title: r.description && r.description.length <= TITLE ? r.description.replace(/\.$/, '') : `Options: ${r.raw}`, about: r.description, info: r.info, options };
  });
}

// The story of a decision. A part that every option has is no alternative, and neither is one no option names: only what sets the options
// apart is ghosted. cards: the ids of the cards, since a container in an option has none. written: the steps of a second file, by place.
export function decisionStory(d, cards, written = []) {
  const steps = d.options.map((o, k) => {
    const others = new Set(d.options.flatMap((x) => [...x.parts]).filter((id) => cards.has(id) && !o.parts.has(id)));
    const journeys = journeysOf(o.moves.map((m, i) => [{ n: i + 1, back: false, rel: m.rel, moves: [m] }]));
    const touched = new Set(o.moves.flatMap((m) => [m.from, m.to])), all = [...o.parts].every((id) => !cards.has(id) || touched.has(id));
    return { title: titled(o.desc, k), caption: /[.!?]$/.test(o.desc) ? o.desc : `${o.desc}.`, ...(journeys.length && all ? { focus: true } : {}), ...(others.size ? { ghost: [...others] } : {}),
      ...(o.info.length ? { info: o.info } : {}), journeys, ...(written[k] ?? {}) };
  });
  return { id: d.id, title: d.title, ...(d.about ? { about: d.about } : {}), ...(d.info.length ? { info: d.info } : {}), steps };
}
