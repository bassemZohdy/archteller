// TASK-218 to TASK-222 and TASK-232: what a CALM file says beside its parts, wires and flows, as text for the page: interfaces, controls,
// ADRs, the documented metadata keys and the schema version. Each reader returns sections ({ title, items }) for the spec's info field.
// No address is followed here or in the page: every one is text, but for http and https ADRs, which are links the reader opens.
import { textWidth } from './metrics.mjs';

export const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
export const text = (v) => typeof v === 'string' && v.trim().length > 0;
export const flat = (s) => String(s).replace(/\s+/g, ' ').trim();
const has = (o, k) => isObj(o) && Object.hasOwn(o, k);
const section = (title, items) => (items.length ? [{ title, items }] : []);
// Sections of several sources as one list: those with the same title become one, and an item is written once.
export function mergeInfo(...lists) {
  const out = new Map();
  for (const { title, items } of lists.flat()) {
    const have = out.get(title) ?? [];
    for (const it of items) if (!have.some((x) => JSON.stringify(x) === JSON.stringify(it))) have.push(it);
    out.set(title, have);
  }
  return [...out].map(([title, items]) => ({ title, items }));
}

// TASK-218: the releases of @finos/calm-schema; a test compares this list with the version it installs.
export const RELEASES = ['1.0', '1.1', '1.2', '1.3', '1.4'];
export function schemaNotes(json, file) {
  if (!has(json, '$schema')) return [];
  const value = json.$schema, tested = `tested with ${RELEASES[0]} to ${RELEASES[RELEASES.length - 1]}`;
  const release = typeof value === 'string' ? /\/release\/([^/]+)\/meta\//.exec(value)?.[1] : undefined;
  if (release !== undefined && RELEASES.includes(release)) return [];
  const problem = typeof value !== 'string' ? '$schema is not an address' : release === undefined ? `$schema "${clean(value)}" names no CALM release` : `$schema names CALM ${clean(release)}, which ArchTeller does not know`;
  return [{ path: '$.$schema', problem: `${problem}; it is ${tested}, and the file is read as ${RELEASES[RELEASES.length - 1]} (in ${file})`,
    fix: `name a release, such as "https://calm.finos.org/release/1.4/meta/calm.json", or check the picture against the file` }];
}

// Text for the page: one line, and in an address no user, password, query or fragment, which may hold a secret.
export function clean(value) {
  return flat(value).replace(/([a-z][a-z0-9+.-]*:\/\/)([^\s"']*)/gi, (_, scheme, rest) => scheme + rest.replace(/[?#].*$/, '').replace(/^[^/]*@/, ''));
}

// ---- interfaces (TASK-220) ----------------------------------------------------------------------------------------
export const INTERFACES = ['ports', 'none', 'all'];
// Names of fields that may hold a secret, and values that carry one: neither reaches the page, whatever the flag says.
const SECRET_NAME = /pass|pwd|secret|token|key|user|credential|auth|login/i;
const SECRET_VALUE = /(pass|pwd|secret|token|key|user|credential|auth|login)[\w-]*\s*(=|:(?!\d|\/))/i;
const PROTOCOL = /^[A-Za-z][A-Za-z0-9+ -]{0,19}(\/\d(\.\d)?)?$/;
const PORT = /^\d{1,5}(-\d{1,5})?$/;
const protocolText = (v) => (typeof v === 'string' && PROTOCOL.test(v.trim()) ? (v === v.toLowerCase() ? v.trim().toUpperCase() : v.trim()) : null);
const portText = (v) => (['string', 'number'].includes(typeof v) && PORT.test(String(v).trim()) ? String(v).trim() : null);

// The plain values of an interface, nested ones by their path; config counts as the interface itself. The id is not one of them.
function fieldsOf(iface) {
  const out = [];
  const walk = (o, path) => {
    for (const [k, v] of Object.entries(o)) {
      const at = [...path, k];
      if (Array.isArray(v) && v.every((x) => !isObj(x) && !Array.isArray(x))) out.push([at, v.join(', ')]);
      else if (isObj(v) || Array.isArray(v)) walk(v, at);
      else if (v !== null && v !== '') out.push([at, v]);
    }
  };
  const { 'unique-id': id, config, ...rest } = iface;
  walk(rest, []);
  if (isObj(config)) walk(config, []);
  return out;
}

// Reads one interface: short is its protocol and port ("HTTPS :443", null when it has neither), full every value but the secret ones, and
// hidden and secret the names of the fields that each of the two leaves out.
export function readInterface(iface) {
  let protocol = null, port = null;
  const used = new Set(), shown = [], secret = [], fields = fieldsOf(iface);
  const secretIn = (at, v) => at.some((k) => SECRET_NAME.test(k)) || (typeof v === 'string' && SECRET_VALUE.test(clean(v))); // an address loses its user, password and query first
  for (const [at, v] of fields) {
    const name = at.join('.'), last = at[at.length - 1].toLowerCase();
    if (secretIn(at, v)) { secret.push(name); continue; }
    if (/^(protocol|scheme)$/.test(last) && protocolText(v)) { protocol ??= protocolText(v); used.add(name); } else if (last === 'port' && portText(v)) { port ??= portText(v); used.add(name); }
    shown.push([name, clean(v)]);
  }
  // An address gives the protocol and port the other fields do not: https://shop.example:8443/orders is HTTPS :8443.
  for (const [at, v] of fields) {
    if (secretIn(at, v) || typeof v !== 'string' || at[at.length - 1].toLowerCase() === 'definition-url') continue;
    const m = /^([a-z][a-z0-9+-]*):\/\/(?:[^/?#]*@)?(?:\[[^\]]*\]|[^/?#:]*)(?::(\d{1,5}))?(?:[/?#]|$)/i.exec(v.trim());
    if (m) { protocol ??= protocolText(m[1]); port ??= m[2] ?? null; }
  }
  const short = protocol ? `${protocol}${port ? ` :${port}` : ''}` : port ? `port ${port}` : null;
  const rest = shown.filter(([name]) => !used.has(name));
  const full = [short, ...rest.map(([name, v]) => `${name.replace(/[-_]/g, ' ')} ${v}`)].filter(Boolean).join(', ');
  return { id: text(iface['unique-id']) ? flat(iface['unique-id']) : null, short, full, hidden: rest.map(([name]) => name), secret };
}

// A part's interfaces as a section by the flag, and what a wire that names one of them shows. tally collects what is left out, for notes.
export function interfacesOf(list, mode, tally) {
  const out = { sections: [], short: new Map() };
  if (!Array.isArray(list)) return out;
  const items = [];
  for (const raw of list) {
    if (!isObj(raw)) continue;
    const f = readInterface(raw);
    if (f.id !== null) out.short.set(raw['unique-id'], mode === 'none' ? null : f.short);
    if (mode === 'none') continue;
    f.secret.forEach((x) => tally.secret.add(x));
    if (mode === 'ports') f.hidden.forEach((x) => tally.hidden.add(x));
    if (mode === 'ports' ? f.short : f.id !== null || f.full) items.push(mode === 'ports' ? f.short : [f.id && clean(f.id), f.full].filter(Boolean).join(': '));
  }
  out.sections = section('Interfaces', [...new Set(items)]);
  return out;
}

// The notes of what the flag left out. The default names what it hides, so that the choice is seen once; a flag that is written is a choice.
export function interfaceNotes(tally, mode, written, file) {
  const names = (set) => [...set].map((x) => `"${x}"`).join(', '), out = [];
  if (mode === 'ports' && !written && tally.hidden.size) out.push({ path: '$.nodes', problem: `interfaces show their port and protocol only; left out: ${names(tally.hidden)} (in ${file})`,
    fix: 'write "interfaces": "ports" in a second file to keep this choice and hide this warning, "all" to show the rest, the host too, or "none"' });
  if (mode === 'all' && tally.secret.size) out.push({ path: '$.nodes', problem: `fields of interfaces that may hold a secret never reach the page: ${names(tally.secret)} (in ${file})`,
    fix: 'none needed; keep secrets out of the CALM file' });
  return out;
}

// The protocol of a relationship of CALM 1.3 and older, as the short text of an interface.
export const protocolOf = (r, mode) => (mode === 'none' ? null : protocolText(r.protocol));

// ---- relationships (TASK-219) ---------------------------------------------------------------------------------------
const LABEL_MAX = 220; // as validate allows, at 12 px
const sentence = (d) => (/[.!?]$/.test(d) ? d : `${d}.`);
// The label of a wire from one relationship: its description, with the interface it names in brackets when both fit; else the interface.
// A description that is too long for a label is in the panel only. null: the wire has no label.
export function labelOf(description, short) {
  const d = description.replace(/\.$/, '');
  const all = d && short ? [`${d} (${short})`, short] : [d || short];
  return all.find((t) => t && textWidth(t, 12) <= LABEL_MAX) ?? null;
}
export const aboutOf = (descriptions) => [...new Set(descriptions.filter(Boolean))].map(sentence).join(' ');

// ---- controls (TASK-221) -------------------------------------------------------------------------------------------
// Each control by its name with its description, and the address of each requirement as text. results: control name -> { badge, tone }.
export function controlsOf(controls, results = new Map()) {
  if (!isObj(controls)) return [];
  const items = [];
  for (const [name, c] of Object.entries(controls)) {
    const desc = isObj(c) && text(c.description) ? clean(c.description) : '';
    items.push({ text: `${clean(name)}${desc ? `: ${desc}` : ''}`, ...(results.get(name) ?? {}) });
    for (const r of isObj(c) && Array.isArray(c.requirements) ? c.requirements : []) if (isObj(r) && text(r['requirement-url'])) items.push({ text: `Requirement: ${clean(r['requirement-url'])}` });
  }
  return section('Controls', items);
}

// The pattern a part or a moment follows (TASK-223): named, never opened.
export const patternOf = (details) => section('Follows', isObj(details) && text(details['required-pattern']) ? [`Pattern: ${clean(details['required-pattern'])}`] : []);

// ---- ADRs (TASK-222) -----------------------------------------------------------------------------------------------
// An http or https address is a link; anything else (a path, another scheme) stays text. The build never fetches one.
export const isWeb = (v) => typeof v === 'string' && /^https?:\/\/[^\s"'<>\\]+$/i.test(v) && URL.canParse(v);
export function adrsOf(list) {
  const items = (Array.isArray(list) ? list : []).filter(text).map((v) => { const s = v.trim(); return isWeb(s) ? { text: clean(s), href: s } : { text: clean(s) }; });
  return section('Decision records', items);
}

// ---- metadata of a part (TASK-232, ADR 0001) -------------------------------------------------------------------------
const KEYS = [['owner', 'Owner'], ['business-criticality', 'Business criticality'], ['data-classification', 'Data classification'], ['technology', 'Technology']];
// The five keys ArchTeller reads on a part. metadata is an object, or a list of objects as CALM allows; the first that has a key counts.
// Returns { sections, technology, tier }. A value that is no text gets a note and is left out; any other key is left alone.
export function metadataOf(metadata, path, note) {
  const read = (key, example) => {
    const entry = (Array.isArray(metadata) ? metadata : [metadata]).find((m) => has(m, key));
    if (!entry) return null;
    const v = entry[key];
    if (text(v)) return clean(v);
    if (Array.isArray(v) && v.length && v.every(text) && key !== 'tier') return v.map(clean).join(', ');
    note(`${path}.metadata`, `${key} is not a text, so it is left out`, `write a text, such as "${example}"`);
    return null;
  };
  const examples = { owner: 'payments team', 'business-criticality': 'high', 'data-classification': 'confidential', technology: 'PostgreSQL 16' };
  const values = new Map(KEYS.map(([key]) => [key, read(key, examples[key])]));
  return { sections: section('Facts', KEYS.filter(([key]) => values.get(key)).map(([key, label]) => `${label}: ${values.get(key)}`)),
    technology: values.get('technology'), tier: read('tier', 'data') };
}

// ---- what the build lists --------------------------------------------------------------------------------------------
// A page is made to be shared, so the build names what this module put on it, in one line: each section with its items, once, and how many
// connections have a text; the flow files it found and the pages inside parts (more) follow. spec: the spec drawn, from a CALM file. null when there is nothing.
export function shownList(spec, beside = [], more = []) {
  const found = new Map(), all = [spec, ...spec.nodes, ...spec.links, ...(spec.groups ?? []), ...(spec.stories ?? []), ...spec.steps];
  for (const x of all) for (const { title = 'More', items } of x.info ?? []) {
    const list = found.get(title) ?? new Set();
    for (const it of items) list.add(it.text ?? it);
    found.set(title, list);
  }
  const cut = (t) => (t.length > 60 ? `${t.slice(0, 57)}...` : t);
  const out = [...found].map(([title, set]) => `${title.toLowerCase()} (${set.size}): ${[...set].slice(0, 6).map(cut).join('; ')}${set.size > 6 ? '; ...' : ''}`);
  const texts = spec.links.filter((l) => l.about).length;
  if (texts) out.push(`texts of ${texts} connection${texts === 1 ? '' : 's'}`);
  if (beside.length) out.push(`flow files found beside it: ${beside.join(', ')}`);
  out.push(...more);
  return out.length ? out : null;
}
