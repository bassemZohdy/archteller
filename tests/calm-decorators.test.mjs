// TASK-229, TASK-231 and TASK-233: decorators beside an architecture, a pattern passed alone, and the decorator form of the second file.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { parseSpec } from '../scripts/read-spec.mjs';
import { validate } from '../scripts/validate.mjs';
import { bakedData, renderStep } from '../scripts/export.mjs';
import { decoratorSchemaText } from '../scripts/decorator-schema.mjs';
import { CALM } from '../scripts/values.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const files = (map) => { const dir = mkdtempSync(join(tmpdir(), 'asb-deco-')); for (const [n, j] of Object.entries(map)) writeFileSync(join(dir, n), JSON.stringify(j)); return dir; };
const node = (id, more = {}) => ({ 'unique-id': id, 'node-type': 'service', name: id.toUpperCase(), description: '', ...more });
const wire = (id, a, b, more = {}) => ({ 'unique-id': id, 'relationship-type': { connects: { source: { node: a }, destination: { node: b } } }, ...more });
const arch = () => ({ nodes: [node('a'), node('b', { controls: { tls: { description: 'Encrypts traffic', requirements: [] } } })], relationships: [wire('ab', 'a', 'b')],
  controls: { audit: { description: 'Every change is logged', requirements: [] } },
  flows: [{ 'unique-id': 'f', name: 'Flow', description: 'd', transitions: [{ 'relationship-unique-id': 'ab', 'sequence-number': 1, description: 'x' }] }] });
const deco = (type, data, more = {}) => ({ 'unique-id': `${type}-1`, type, target: ['a.json'], data, ...more });
const load = (decorators, more = {}) => {
  const names = Object.keys(decorators), dir = files({ 'a.json': arch(), ...decorators, 'spec.json': { version: 1, calm: 'a.json', decorators: names, ...more } });
  const spec = parseSpec(join(dir, 'spec.json')); validate(spec); return Object.assign(spec, { dir });
};
const items = (x, title) => (x.info ?? []).find((s) => s.title === title)?.items;
const card = (spec, id) => spec.nodes.find((n) => n.id === id);
const notes = (spec) => spec[CALM].notes.map((n) => n.problem);

test('TASK-229 the status of the latest deployment is a badge on the parts it applies to, in every step', () => {
  const spec = load({ 'old.json': deco('deployment', { 'start-time': '2026-01-01T08:00:00Z', status: 'failed', notes: 'Timed out' }, { 'applies-to': ['a'] }),
    'new.json': deco('deployment', { 'start-time': '2026-01-02T08:00:00Z', 'end-time': '2026-01-02T08:30:00Z', status: 'completed', 'deployment-details': 'https://dash.internal/x' }, { 'unique-id': 'd2', 'applies-to': ['a', 'ab'] }) });
  assert.ok(spec.steps.every((s) => s.badges.a === 'completed' && s.badges.b === undefined));
  assert.deepEqual(items(card(spec, 'a'), 'Deployment'), [{ text: '2026-01-01 08:00 UTC: Timed out', badge: 'FAILED', tone: 'warn' }, { text: '2026-01-02 08:00 UTC to 2026-01-02 08:30 UTC', badge: 'DEPLOYED', tone: 'ok' }]);
  assert.equal(items(spec.links[0], 'Deployment').length, 1);
  execFileSync(process.execPath, [join(root, 'scripts/build.mjs'), join(spec.dir, 'spec.json'), spec.dir]);
  const html = readFileSync(join(spec.dir, 'index.html'), 'utf8');
  assert.ok(!html.includes('dash.internal'), 'the address of the details stays in the file');
  assert.ok(renderStep(bakedData(html), 1).includes('>DEPLOYED<'));
});

test('TASK-229 without applies-to a deployment is about the whole picture', () => {
  const spec = load({ 'd.json': deco('deployment', { 'start-time': '2026-01-01T08:00:00Z', status: 'pending' }) });
  assert.equal(items(spec, 'Deployment')[0].badge, 'PENDING');
  assert.ok(spec.steps.every((s) => !s.badges));
});

test('TASK-229 a control evaluation is a pill on its control, with the findings; what else it applies to names it', () => {
  const evaluation = (status, more) => deco('control-evaluation', { control: { 'unique-id': 'tls', 'requirement-url': 'https://x.example/r', 'attached-to': 'b' }, status, 'evaluated-at': '2026-01-01T08:00:00Z',
    findings: [{ subject: 'b', check: 'c', description: 'No certificate' }] }, { 'applies-to': ['a', 'b'], ...more });
  const spec = load({ 'e.json': evaluation('not-met') });
  assert.deepEqual(items(card(spec, 'b'), 'Controls'), [{ text: 'tls: Encrypts traffic', badge: 'NOT MET', tone: 'warn' }, 'Checked 2026-01-01 08:00 UTC', 'Not met: No certificate']);
  assert.deepEqual(items(card(spec, 'a'), 'Control results'), [{ text: 'tls', badge: 'NOT MET', tone: 'warn' }]);
  const whole = load({ 'e.json': deco('control-evaluation', { control: { 'unique-id': 'audit', 'requirement-url': 'https://x.example/r' }, status: 'met' }) });
  assert.equal(items(whole, 'Controls')[0].badge, 'MET');
  const lost = load({ 'e.json': deco('control-evaluation', { control: { 'unique-id': 'none', 'requirement-url': 'https://x.example/r' }, status: 'met' }) });
  assert.ok(notes(lost).some((p) => /the control "none" is not in the architecture/.test(p)));
});

test('TASK-229 other decorators and evidence are named; a wrong target or id is a warning', () => {
  const spec = load({ 't.json': deco('threat-model', { secret: 'do not show' }, { 'applies-to': ['a', 'zz'], target: ['other.json'] }), 'v.json': { evidence: { 'unique-id': 'pen-test', 'evidence-paths': ['a.pdf', 'b.pdf'], 'control-config-url': 'https://x.example' } } });
  assert.deepEqual(items(card(spec, 'a'), 'Decorators'), ['threat-model: threat-model-1']);
  assert.deepEqual(items(spec, 'Evidence'), ['pen-test: 2 files']);
  assert.ok(!JSON.stringify(spec).includes('do not show'));
  assert.ok(notes(spec).some((p) => /applies-to names "zz"/.test(p)) && notes(spec).some((p) => /belongs to "other\.json"/.test(p)));
});

test('TASK-229 decorators is a list of decorator files of one architecture', () => {
  assert.throws(() => load({ 'x.json': arch() }), /\$\.decorators\[0\]: "x\.json" is a CALM architecture/);
  assert.throws(() => load({}, { decorators: [] }), /\$\.decorators: must be a list/);
  assert.throws(() => load({}, { decorators: ['https://x.example/d.json'] }), /\$\.decorators\[0\]: .*is an address/);
  const dir = files({ 'd.json': deco('deployment', { status: 'failed' }) });
  assert.throws(() => parseSpec(join(dir, 'd.json')), /this is a CALM decorator.*list its file under decorators in a second file/);
});

test('TASK-231 a pattern passed alone is refused, and the message names both commands', () => {
  const dir = files({ 'p.json': { type: 'object', properties: { nodes: { type: 'array' }, relationships: { type: 'array' } } } });
  assert.throws(() => parseSpec(join(dir, 'p.json')), (e) => /this is a CALM pattern/.test(e.message) && e.message.includes('calm validate -p <pattern> -a <architecture>') && e.message.includes('calm generate -p <pattern>'));
});

// ---- TASK-233 ----
const second = { title: 'Mine', nodes: [{ id: 'a', title: 'Shop' }], steps: [{ title: 'S', transitions: [1] }] };
const ours = (data = second, more = {}) => ({ 'unique-id': 'pic', type: 'archteller', target: ['a.json'], data, ...more });

test('TASK-233 both forms of the second file give the same page', () => {
  const dir = files({ 'a.json': arch(), 'spec.json': { version: 1, calm: 'a.json', ...second }, 'deco.json': ours() });
  const [one, two] = ['spec', 'deco'].map((n) => { execFileSync(process.execPath, [join(root, 'scripts/build.mjs'), join(dir, `${n}.json`), join(dir, n)]); return readFileSync(join(dir, n, 'index.html'), 'utf8'); });
  assert.equal(one, two);
});

test('TASK-233 errors of the decorator form name their place in it', () => {
  const at = (json) => () => parseSpec(join(files({ 'a.json': arch(), 'deco.json': json }), 'deco.json'));
  assert.throws(at(ours({ nodes: [{ id: 'z' }] })), /^Error: Invalid spec at \$\.data\.nodes\[0\]\.id: unknown part "z"/);
  assert.throws(at(ours(second, { target: ['b.json'] })), /Invalid spec at \$\.target\[0\]: the file "b\.json" does not exist/);
  assert.throws(at(ours(second, { target: ['a.json', 'b.json'] })), /Invalid spec at \$\.target: must name one CALM file/);
  assert.throws(at(ours({ ...second, calm: 'a.json' })), /Invalid spec at \$\.data\.calm/);
});

test('TASK-233 the published schema is that of the spec, and checks the data', () => {
  assert.equal(readFileSync(join(root, 'assets/archteller.decorator.schema.json'), 'utf8').replace(/\r\n/g, '\n'), decoratorSchemaText(), 'run node scripts/decorator-schema.mjs');
  const { default: Ajv } = require('ajv/dist/2020.js');
  const ajv = new Ajv({ allErrors: true, strict: false });
  ajv.addSchema(JSON.parse(readFileSync(join(dirname(require.resolve('@finos/calm-schema/package.json')), 'schema/decorators.json'), 'utf8')));
  const check = ajv.compile(JSON.parse(decoratorSchemaText()));
  assert.equal(check(ours()), true, JSON.stringify(check.errors));
  assert.equal(check(ours({ ...second, parts: 'some' })), false);
  assert.equal(check(ours({ ...second, calm: 'x' })), false);
  assert.equal(check(ours(second, { target: ['https://x.example/a.json'] })), false);
});
