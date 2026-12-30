// TASK-223 to TASK-225: the inside of a part as a page of its own, decisions as stories, and flow documents found beside an architecture.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { parseSpec } from '../scripts/read-spec.mjs';
import { validate } from '../scripts/validate.mjs';
import { runPython } from './helpers-python.mjs';
import { CALM } from '../scripts/values.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const node = (id, more = {}) => ({ 'unique-id': id, 'node-type': 'service', name: id.toUpperCase(), description: `What ${id} does`, ...more });
const wire = (id, from, to, more = {}) => ({ 'unique-id': id, 'relationship-type': { connects: { source: { node: from }, destination: { node: to } } }, ...more });
const flow = (id, rels, more = {}) => ({ 'unique-id': id, name: `Flow ${id}`, description: '', transitions: rels.map((r, i) => ({ 'relationship-unique-id': r, 'sequence-number': i + 1, description: `Uses ${r}` })), ...more });
const files = (all) => { const dir = mkdtempSync(join(tmpdir(), 'asb-parts-')); for (const [name, json] of Object.entries(all)) { mkdirSync(dirname(join(dir, name)), { recursive: true }); writeFileSync(join(dir, name), typeof json === 'string' ? json : JSON.stringify(json)); } return dir; };
const build = (dir, file, ...args) => spawnSync(process.execPath, [join(root, 'scripts/build.mjs'), join(dir, file), join(dir, 'out'), ...args], { encoding: 'utf8' });
const notesOf = (spec) => validate(spec).map((w) => w.problem);

// ---- TASK-223 ----
const inner = { nodes: [node('web', { interfaces: [{ 'unique-id': 'i', host: 'HOST-MARK', port: 81 }] }), node('store')], relationships: [wire('r', 'web', 'store')] };
const outer = (value, more = {}) => ({ nodes: [node('a'), node('b', { details: { 'detailed-architecture': value, 'required-pattern': 'https://p.example/x?key=1' } })], relationships: [wire('ab', 'a', 'b')], flows: [flow('f', ['ab'])], ...more });

test('TASK-223 a part with a local detailed architecture gets a page of its own, linked from its panel and back', (t) => {
  const dir = files({ 'a.json': outer('in/b.json'), 'in/b.json': inner });
  const r = build(dir, 'a.json');
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /page details\/b\/index\.html \| on that page: interfaces \(1\): port 81/);
  assert.match(r.stdout, /left out: "host" \(in in\/b\.json\)|left out: "host" \(in b\.json\)/);
  assert.equal(readFileSync(join(dir, 'out/details/b/index.html'), 'utf8').includes('HOST-MARK'), false);
  const out = runPython(t, { modules: ['playwright'], args: [join(dir, 'out/index.html')], source: `
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright
from page_browser import launch
with sync_playwright() as p:
    b = launch(p)
    pg = b.new_page(viewport={'width': 1280, 'height': 720})
    errors = []
    pg.on('pageerror', lambda e: errors.append(str(e)))
    pg.goto(Path(sys.argv[1]).as_uri() + '?paused', wait_until='load')
    assert pg.locator('#up').count() == 0
    pg.locator('g.node[data-id="b"]').click()
    assert 'Pattern: https://p.example/x' in pg.inner_text('#panel') and 'key=1' not in pg.inner_text('#panel')
    pg.click('#panel a')
    pg.wait_for_url('**/details/b/index.html')
    assert pg.locator('g.node').count() == 2
    assert not pg.locator('g.node.dim').count(), 'nothing is dimmed without a flow'
    pg.click('#up')
    pg.wait_for_url('**/out/index.html')
    assert not errors, errors
    print('ok')
` });
  if (out !== null) assert.equal(out.trim(), 'ok');
});

test('TASK-223 a second file passes its interfaces on to the page inside a part', () => {
  const dir = files({ 'a.json': outer('b.json'), 'b.json': inner, 'spec.json': { version: 1, calm: 'a.json', interfaces: 'none' } });
  assert.equal(build(dir, 'spec.json').status, 0);
  assert.equal(readFileSync(join(dir, 'out/details/b/index.html'), 'utf8').includes('port 81'), false);
});

test('TASK-239 a detailed architecture that is no path at all is a warning too, not a crash', () => {
  for (const value of [{}, 7, null, ' ']) {
    const dir = files({ 'a.json': outer(value) }), said = notesOf(parseSpec(join(dir, 'a.json')));
    assert.ok(said.some((p) => /^the detailed architecture of "B" is not opened: must be a non-blank text/.test(p)), `${JSON.stringify(value)}: ${JSON.stringify(said)}`);
  }
});

test('TASK-223 what cannot be opened is a warning that says why, and the picture is built without the link', () => {
  const cases = { 'https://hub.example/b.json': /is an address or a drive/, 'none.json': /"none\.json" does not exist/, 'bad.json': /is not valid JSON/, 'a.json': /is this architecture/,
    'flow.json': /is a CALM flow document/, 'plain.json': /no relationship that connects parts/, 'wrong.json': /unknown part "nope".*at \$\.relationships\[0\]/ };
  for (const [value, re] of Object.entries(cases)) {
    const dir = files({ 'a.json': outer(value), 'bad.json': '{', 'flow.json': flow('x', ['ab']), 'plain.json': { nodes: [node('z')], relationships: [] }, 'wrong.json': { nodes: [node('z')], relationships: [wire('q', 'z', 'nope')] } });
    const spec = parseSpec(join(dir, 'a.json')), said = notesOf(spec);
    assert.deepEqual(spec[CALM].pages, [], value);
    assert.ok(said.some((p) => /^the detailed architecture of "B" is not opened/.test(p) && re.test(p)), `${value}: ${JSON.stringify(said)}`);
  }
});

test('TASK-223 pages below pages: a loop ends, and each page is built once below its parent', () => {
  const dir = files({ 'a.json': outer('b.json'), 'b.json': outer('c.json', { flows: [] }), 'c.json': outer('a.json') });
  const r = build(dir, 'a.json');
  assert.equal(r.status, 0, r.stderr);
  assert.ok(existsSync(join(dir, 'out/details/b/details/b/index.html')));
  assert.equal(existsSync(join(dir, 'out/details/b/details/b/details')), false);
  assert.match(r.stdout, /"a\.json" is a page above this one/);
});

// ---- TASK-224 ----
const choice = (more = {}) => ({ nodes: ['shop', 'queue', 'mail', 'post'].map((id) => node(id)),
  relationships: [wire('sq', 'shop', 'queue'), wire('qm', 'queue', 'mail'), wire('sp', 'shop', 'post'),
    { 'unique-id': 'how-to-tell', description: 'How to tell the customer', controls: { cost: { description: 'Under a budget', requirements: [] } }, 'relationship-type': { options: [
      { description: 'A mail', nodes: ['shop', 'queue', 'mail'], relationships: ['sq', 'qm'], controls: ['gdpr'] },
      { description: 'A letter, which takes three days and needs a person to print, fold and post it every morning', nodes: ['shop', 'post'], relationships: ['sp'] }] } }], ...more });

test('TASK-224 a decision is a story with one step for each option, the parts of the others ghosted; it needs no flow', () => {
  const alone = parseSpec(join(files({ 'a.json': choice() }), 'a.json'));
  validate(alone);
  assert.deepEqual(alone.steps.map((s) => [s.title, s.ghost, s.journeys.map((j) => j.route)]), [['A mail', ['post'], [['shop', 'queue'], ['queue', 'mail']]], ['Option 2', ['queue', 'mail'], [['shop', 'post']]]]);
  assert.equal(alone.steps[0].caption, 'A mail.');
  assert.deepEqual(alone.steps[0].info, [{ title: 'Controls', items: ['gdpr'] }]);
  const both = parseSpec(join(files({ 'a.json': choice({ flows: [flow('f', ['sq'])] }) }), 'a.json'));
  validate(both);
  assert.deepEqual(both.stories.map((s) => [s.id, s.title]), [['f', 'Flow f'], ['how-to-tell', 'How to tell the customer']]);
  assert.equal(both.stories[1].info[0].items[0].text, 'cost: Under a budget');
});

test('TASK-224 a second file names the decision as a story and gives its options their texts', () => {
  const second = (stories) => join(files({ 'a.json': choice({ flows: [flow('f', ['sq'])] }), 'spec.json': { version: 1, calm: 'a.json', stories } }), 'spec.json');
  const spec = parseSpec(second([{ id: 'how-to-tell', title: 'Mail or letter?', steps: [{}, { title: 'By post' }] }, { id: 'f' }]));
  validate(spec);
  assert.deepEqual(spec.stories.map((s) => s.title), ['Mail or letter?', 'Flow f']);
  assert.deepEqual(spec.stories[0].steps.map((s) => s.title), ['A mail', 'By post']);
  assert.throws(() => parseSpec(second([{ id: 'how-to-tell', steps: [{}, {}, {}] }])), /has 2 options, and this lists 3 steps/);
  assert.throws(() => parseSpec(second([{ id: 'how-to-tell', steps: [{ transitions: [1] }] }])), /an option has no transitions/);
});

test('TASK-224 an option that names an unknown part or relationship is refused with the closest name', () => {
  const broken = (o) => { const json = choice(); json.relationships[3]['relationship-type'].options[0] = { description: 'x', nodes: [], relationships: [], ...o }; return () => parseSpec(join(files({ 'a.json': json }), 'a.json')); };
  assert.throws(broken({ nodes: ['shopp'] }), /options\[0\]\.nodes\[0\]: unknown part "shopp".*use "shop"/);
  assert.throws(broken({ relationships: ['sqq'] }), /options\[0\]\.relationships\[0\]: unknown relationship "sqq"/);
  assert.throws(broken({ description: '' }), /options\[0\]\.description: must be a non-empty string/);
});

// ---- TASK-225 ----
const base = () => ({ nodes: [node('a'), node('b')], relationships: [wire('ab', 'a', 'b')] });

test('TASK-225 a flow document beside the architecture that names it plays without a second file; others are left alone', () => {
  const dir = files({ 'a.json': base(), 'one.flow.json': flow('one', ['ab'], { 'architecture-url': 'a.json' }), 'two.flow.json': flow('two', ['ab'], { 'architecture-url': './a.json' }),
    'web.flow.json': flow('web', ['ab'], { 'architecture-url': 'https://hub.example/a.json' }), 'other.flow.json': flow('other', ['zz'], { 'architecture-url': 'b.json' }), 'none.flow.json': flow('none', ['ab']), 'broken.json': '{' });
  const spec = parseSpec(join(dir, 'a.json'));
  assert.deepEqual(spec.stories.map((s) => s.id), ['one', 'two']);
  assert.match(build(dir, 'a.json').stdout, /flow files found beside it: one\.flow\.json, two\.flow\.json/);
  writeFileSync(join(dir, 'spec.json'), JSON.stringify({ version: 1, calm: 'a.json' }));
  assert.deepEqual(parseSpec(join(dir, 'spec.json')).stories.map((s) => s.id), ['one', 'two']);
});

test('TASK-225 flows in the second file decide alone, and a listed flow that names another architecture gets a warning', () => {
  const dir = files({ 'a.json': base(), 'one.flow.json': flow('one', ['ab'], { 'architecture-url': 'a.json' }), 'odd.flow.json': flow('odd', ['ab'], { 'architecture-url': 'b.json' }),
    'spec.json': { version: 1, calm: 'a.json', flows: ['odd.flow.json'] } });
  const spec = parseSpec(join(dir, 'spec.json'));
  assert.equal(spec.steps.length, 1);
  assert.ok(notesOf(spec).some((p) => /"odd\.flow\.json" says that it belongs to "b\.json", which is not the architecture of this file \(a\.json\)/.test(p)));
});

test('TASK-225 a flow inside the architecture and beside it plays once, with a warning', () => {
  const dir = files({ 'a.json': { ...base(), flows: [flow('one', ['ab'])] }, 'one.flow.json': flow('one', ['ab'], { 'architecture-url': 'a.json' }) });
  const spec = parseSpec(join(dir, 'a.json'));
  assert.equal(spec.steps.length, 1);
  assert.ok(notesOf(spec).some((p) => /the flow "one" is inside the architecture and in one\.flow\.json; the one inside plays/.test(p)));
});
