// TASK-217: every field CALM 1.4 defines has an entry in scripts/calm-fields.mjs, so a release that adds one fails here until it is drawn
// or named in a warning. The schema is FINOS's own package; it also checks the CALM files of the examples that calm validate cannot (flows, decorators).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv from 'ajv/dist/2020.js';
import { FIELDS, leftOutNotes } from '../scripts/calm-fields.mjs';
import { RELEASES } from '../scripts/calm-info.mjs';
import { calmKind } from '../scripts/calm.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const readJson = (file) => JSON.parse(readFileSync(file, 'utf8'));
const pack = join(root, 'node_modules/@finos/calm-schema');
const schema = Object.fromEntries(readdirSync(join(pack, 'schema')).map((f) => [f, readJson(join(pack, 'schema', f))]));
const keys = (o) => Object.keys(o.properties ?? {});
const core = schema['core.json'].defs, flow = schema['flow.json'].defs, control = schema['control.json'].defs, face = schema['interface.json'].defs;

// What the schema defines for each entry of the table. $schema is a word of JSON Schema that every CALM document writes.
const DEFINED = {
  architecture: ['$schema', ...keys(schema['core.json'])],
  node: keys(core.node), details: keys(core.node.properties.details),
  interface: [...new Set([...keys(face['interface-definition']), ...keys(face['interface-type'])])],
  relationship: keys(core.relationship), 'relationship-type': keys(core.relationship.properties['relationship-type']),
  interacts: keys(core['interacts-type']), connects: keys(core['connects-type']), connection: keys(face['node-interface']),
  containment: [...new Set([...keys(core['deployed-in-type']), ...keys(core['composed-of-type'])])], decision: keys(core.decision),
  control: keys(control.controls.patternProperties['^[a-zA-Z0-9-]+$']), 'control-detail': keys(control['control-detail']),
  flow: keys(flow.flow), 'flow-document': keys(flow['flow-document']), transition: keys(flow.transition),
  timeline: ['$schema', ...keys(schema['timeline.json'])], moment: [...new Set([...keys(core.node), ...keys(schema['timeline.json'].defs['node-moment'])])],
  'moment-details': keys(core.node.properties.details),
};

test('TASK-217 the table of CALM fields has every field of the installed CALM schema, and no other', () => {
  assert.deepEqual(Object.keys(FIELDS).filter((k) => !FIELDS[k].def).sort(), Object.keys(DEFINED).sort());
  for (const [entry, fields] of Object.entries(DEFINED)) {
    assert.ok(fields.length, `${entry}: the schema still defines it where this test looks`);
    assert.deepEqual(Object.keys(FIELDS[entry]).sort(), [...fields].sort(), entry);
  }
});

test('TASK-217 the documents the schema package defines are those the table and the readers know', () => {
  assert.deepEqual(Object.keys(schema).sort(), ['calm-timeline.json', 'calm.json', 'control-requirement.json', 'control.json', 'core.json', 'decorators.json',
    'evidence.json', 'flow.json', 'interface.json', 'timeline.json', 'units.json']);
});

test('TASK-218 the releases ArchTeller names are those up to the installed schema package', () => {
  const [major, minor] = readJson(join(pack, 'package.json')).version.split('.').map(Number);
  assert.deepEqual(RELEASES, Array.from({ length: minor + 1 }, (_, i) => `${major}.${i}`));
});

// A document with every field the table calls left out, each twice.
const sample = (entry) => {
  const def = FIELDS[entry];
  if (def.def) return { 'a-name': sample(def.def) };
  return Object.fromEntries(Object.entries(def).map(([k, rule]) => [k, typeof rule === 'object' ? [sample(rule.def), sample(rule.def)] : 'x']));
};
const leftOut = (entry, seen = new Set()) => {
  const def = FIELDS[entry];
  if (def.def) return leftOut(def.def, seen);
  for (const [k, rule] of Object.entries(def)) if (rule === 'left out') seen.add(`${entry}/${k}`); else if (typeof rule === 'object') leftOut(rule.def, seen);
  return seen;
};

test('TASK-217 a file with every field gets one warning for each field that is left out, with its first place', () => {
  for (const kind of ['architecture', 'flow-document', 'timeline']) {
    const notes = leftOutNotes({ ...sample(kind), 'own-key': 1 }, kind, 'every.json');
    assert.equal(notes.length, leftOut(kind).size, kind);
    for (const n of notes) { assert.match(n.path, /^\$\./); assert.match(n.problem, /^"[^"]+" of .* is left out of the picture/); assert.ok(n.fix); }
    assert.equal(notes.some((n) => /own-key|metadata/.test(n.problem)), false, 'a key the schema does not define, and metadata, are the owner\'s');
  }
});

test('TASK-217 a field in many places is one warning that counts them', () => {
  const nodes = Array.from({ length: 6 }, () => ({ controls: { tls: { description: 'x', requirements: [{ 'requirement-url': 'u', 'config-url': 'c' }] } } }));
  const [note, ...rest] = leftOutNotes({ nodes }, 'architecture', 'a.json');
  assert.deepEqual(rest, []);
  assert.match(note.problem, /"config-url" of a requirement of a control is left out of the picture, in 6 places: .* and 3 more \(in a\.json\)/);
  assert.equal(note.path, '$.nodes[0].controls.tls.requirements[0].config-url');
});

test('TASK-217 every CALM file of the examples follows the CALM schema: architectures, timelines, flow files and decorators', () => {
  const ajv = new Ajv({ strict: false, validateFormats: false });
  for (const [f, s] of Object.entries(schema)) if (f !== 'calm.json' && f !== 'calm-timeline.json') ajv.addSchema(s);
  const id = (f) => schema[f].$id;
  const check = { architecture: ajv.compile({ $ref: id('core.json') }), timeline: ajv.compile({ $ref: id('timeline.json') }), flow: ajv.compile({ $ref: id('flow.json') }),
    decorator: ajv.compile({ $ref: `${id('decorators.json')}#/defs/decorator` }) };
  const found = [];
  const walk = (dir) => { for (const e of readdirSync(dir, { withFileTypes: true })) {
    const file = join(dir, e.name);
    if (e.isDirectory()) walk(file);
    else if (e.name.endsWith('.json')) { const json = readJson(file), kind = calmKind(json); if (check[kind]) found.push([file, kind, json]); }
  } };
  walk(join(root, 'examples'));
  assert.ok(found.length >= 8, `${found.length} CALM files`);
  for (const [file, kind, json] of found) assert.ok(check[kind](json), `${file}: ${JSON.stringify(check[kind].errors)}`);
  assert.equal(check.flow({ ...found.find((x) => x[1] === 'flow')[2], transitions: [] }), false, 'the check can fail');
});
