// TASK-230: the C4 mapping standard, the levels it gives, and the node types' icons and colours copied from FINOS (ADR 0002).
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseSpec } from '../scripts/read-spec.mjs';
import { validate } from '../scripts/validate.mjs';
import { kindsOf, readMapping } from '../scripts/calm-c4.mjs';
import { finosSymbols, lookOfType } from '../scripts/finos.mjs';
import { bakedData, renderStep } from '../scripts/export.mjs';
import { CALM } from '../scripts/values.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const files = (map) => { const dir = mkdtempSync(join(tmpdir(), 'asb-c4-')); for (const [n, j] of Object.entries(map)) writeFileSync(join(dir, n), JSON.stringify(j)); return dir; };
const DEFAULT = 'https://calm.finos.org/standards/c4/1.1/calm-default.c4-mapping.json';
const mapping = (types, more = {}) => ({ 'unique-id': 'm', extends: DEFAULT, 'node-types': types, ...more });

// Parts as { id: [type, holder] }, and the kinds the rules give.
const kinds = (parts, value = true, dir) => {
  const conflicts = [], map = new Map(Object.entries(parts).map(([id, [type]]) => [id, { type, name: id }]));
  const holder = new Map(Object.entries(parts).filter(([, [, h]]) => h).map(([id, [, h]]) => [id, h]));
  const out = kindsOf(map, holder, readMapping(value, dir), (raw, what) => conflicts.push(`${raw} ${what}`));
  return { of: Object.fromEntries([...out].map(([k, v]) => [k, v.kind + (v.external ? ' external' : '')])), conflicts };
};

test('TASK-230 the default mapping, nesting and the structural rules of the standard give each part its kind', () => {
  assert.deepEqual(kinds({ a: ['actor'], s: ['system'], c: ['service', 's'], d: ['database', 's'], in: ['service', 'c'], net: ['network'], lone: ['x:y'], sub: ['system', 's'], u: ['x:y', 'c'] }).of,
    { a: 'person', s: 'software-system', c: 'container', d: 'container', in: 'component', net: 'deployment-node', lone: 'software-system', sub: 'container', u: 'component' });
  const deep = kinds({ s: ['system'], c: ['service', 's'], k: ['service', 'c'], x: ['service', 'k'], p: ['actor', 's'] });
  assert.equal(deep.of.x, 'component');
  assert.deepEqual(deep.conflicts, ['x is inside the component "k"', 'p is a person inside "s"']);
});

test('TASK-230 a part outside the enterprise, or of a type mapped external, is external', () => {
  assert.deepEqual(kinds({ e: ['ecosystem'], s: ['system', 'e'], o: ['system'], a: ['actor'] }).of, { e: 'enterprise-boundary', s: 'software-system', o: 'software-system external', a: 'person external' });
  const dir = files({ 'm.json': mapping({ 'my:vendor': { kind: 'software-system', external: true }, 'my:folder': 'hidden' }) });
  assert.deepEqual(kinds({ v: ['my:vendor'], f: ['my:folder'], c: ['service', 'f'] }, 'm.json', dir).of, { v: 'software-system external', f: 'hidden', c: 'container' });
});

test('TASK-230 a mapping extends the default or a file beside it; strict keeps the kind; anything else is refused', () => {
  const dir = files({ 'a.json': mapping({ 'my:x': 'component' }, { nesting: 'strict' }), 'b.json': mapping({}, { extends: 'a.json' }), 'alone.json': mapping({ service: 'component' }, { extends: undefined }),
    'web.json': mapping({}, { extends: 'https://x.example/m.json' }), 'l1.json': mapping({}, { extends: 'l2.json' }), 'l2.json': mapping({}, { extends: 'l1.json' }), 'bad.json': mapping({ q: 'box' }), 'net.json': mapping({ q: { kind: 'hidden', external: true } }), 'arch.json': { nodes: [] } });
  const strict = kinds({ c: ['service'], in: ['service', 'c'] }, 'b.json', dir);
  assert.equal(strict.of.in, 'container');
  assert.deepEqual(strict.conflicts, ['in is a container inside the container "c"']);
  assert.equal(readMapping('alone.json', dir).types.has('actor'), false);
  assert.throws(() => readMapping('web.json', dir), /at \$\.extends: .*cannot be loaded; ArchTeller follows no address/);
  assert.throws(() => readMapping('l1.json', dir), /extend each other in a loop/);
  assert.throws(() => readMapping('bad.json', dir), /\$\.node-types\.q: unknown C4 kind "box"/);
  assert.throws(() => readMapping('net.json', dir), /a hidden cannot be external/);
  assert.throws(() => readMapping('arch.json', dir), /this is not a C4 mapping/);
  assert.throws(() => readMapping('none.json', dir), /\$\.c4: the mapping "none\.json" does not exist/);
  assert.throws(() => readMapping('https://x.example/m.json', dir), /\$\.c4: .*is an address/);
});

const shop = JSON.parse(readFileSync(join(root, 'examples/45-calm-shop/shop.architecture.json'), 'utf8'));
const build = (dir, file = 'spec.json') => { execFileSync(process.execPath, [join(root, 'scripts/build.mjs'), join(dir, file), dir]); return readFileSync(join(dir, 'index.html'), 'utf8'); };

test('TASK-230 the default mapping draws the C4 levels of the shop example', () => {
  const dir = files({ 'a.json': shop, 'spec.json': { version: 1, calm: 'a.json', c4: true } }), spec = parseSpec(join(dir, 'spec.json'));
  validate(spec);
  assert.deepEqual(spec.steps.map((s) => s.title), ['System context', 'Containers: The shop', ...shop.flows.map((f) => f.name)]);
  const box = spec.groups.find((g) => g.title === 'The shop');
  assert.equal(spec.pacing.tail, 5, 'a level can be read');
  assert.deepEqual([box.closed, box.sub, spec.steps[1].zoom], [[1], ['[Software system]'], box.id]);
  assert.deepEqual(spec.nodes.find((n) => n.id === 'customer').sub, ['[Person]']);
  const data = bakedData(build(dir));
  const cards = (k) => [...renderStep(data, k).matchAll(/<g class="node[^"]*" data-id="([^"]+)"/g)].map((m) => m[1]).sort();
  assert.deepEqual(cards(1), spec.nodes.filter((n) => !n.group).map((n) => n.id).sort(), 'the context shows the people and the systems');
  assert.equal(cards(2).length, spec.nodes.length);
});

test('TASK-230 containers without a system get the implicit one; components open their container; what C4 does not show is a warning', () => {
  const node = (id, type) => ({ 'unique-id': id, 'node-type': type, name: `The ${id}`, description: '' });
  const wire = (a, b) => ({ 'unique-id': `${a}-${b}`, 'relationship-type': { connects: { source: { node: a }, destination: { node: b } } } });
  const arch = { title: 'A long name for one small system', nodes: [node('u', 'actor'), node('api', 'service'), node('core', 'service'), node('rules', 'service'), node('net', 'network')],
    relationships: [wire('u', 'core'), wire('core', 'rules'), wire('rules', 'net'), { 'unique-id': 'h', 'relationship-type': { 'composed-of': { container: 'api', nodes: ['core', 'rules'] } } }] };
  const dir = files({ 'a.json': arch, 'spec.json': { version: 1, calm: 'a.json', c4: true } }), spec = parseSpec(join(dir, 'spec.json'));
  const notes = validate(spec).map((w) => w.problem);
  assert.deepEqual(spec.steps.map((s) => s.title), ['System context', 'Containers: A long name for one small system', 'Components: The api']);
  const [system, api] = ['A long name for one small system', 'The api'].map((t) => spec.groups.find((g) => g.title === t));
  assert.deepEqual([api.parent, system.closed, api.closed], [system.id, [1], [2]], 'a closed system hides the container inside it');
  assert.ok(notes.some((p) => /1 part with no place on a C4 level is not drawn, nor the wire to it: "The net"/.test(p)), notes.join('\n'));
  assert.ok(build(dir).includes('[Component]'), 'the closed box has room for its title');
});

test('TASK-230 c4 chooses the steps, so the second file writes none', () => {
  const at = (more) => () => parseSpec(join(files({ 'a.json': shop, 'spec.json': { version: 1, calm: 'a.json', c4: true, ...more } }), 'spec.json'));
  assert.throws(at({ steps: [] }), /\$\.steps: the steps of C4 levels come from the architecture/);
  assert.throws(at({ diagram: 'sequence' }), /\$\.c4: a sequence diagram has no C4 levels/);
  assert.throws(at({ c4: 1 }), /\$\.c4/);
  assert.ok(at({ c4: false })()[CALM]);
});

test('TASK-230 a page carries only the icons of the node types it draws, and an unknown type gets the grey of CALM Hub', () => {
  assert.equal(lookOfType('aws:lambda').icon, 'calm-aws-lambda');
  assert.deepEqual(lookOfType('my:own'), { color: '#64748b' });
  assert.ok(Object.values(finosSymbols()).every((s) => /^<symbol id="i-calm-[a-z0-9-]+" viewBox="[\d. ]+"><g [^>]+>.+<\/g><\/symbol>$/s.test(s) && !/<script|href=|\son\w+=/i.test(s)));
  const html = build(files({ 'spec.json': shop })), symbols = [...html.matchAll(/<symbol id="i-calm-([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(symbols.sort(), ['actor', 'service', 'system', 'webclient']);
});

test('ADR 0002 the copies stand with the license, the notice and their source, in the packages that draw with them', () => {
  for (const dir of ['assets/finos', 'plugins/opencode/skill/assets/finos'])
    for (const f of ['LICENSE', 'NOTICE', 'SOURCE.md', 'node-types.json', 'calm-default.c4-mapping.json']) assert.ok(existsSync(join(root, dir, f)), `${dir}/${f}`);
  assert.match(readFileSync(join(root, 'assets/finos/NOTICE'), 'utf8'), /This product includes software developed at the Fintech Open Source Foundation/);
  assert.match(readFileSync(join(root, 'assets/finos/LICENSE'), 'utf8'), /Apache License\s+Version 2\.0/);
  assert.ok(JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).files.includes('assets'));
});
