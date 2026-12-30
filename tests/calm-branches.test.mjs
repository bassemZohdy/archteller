// TASK-226 to TASK-228: a timeline that branches, the flows its moments play, and what counts as a change.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseSpec } from '../scripts/read-spec.mjs';
import { validate } from '../scripts/validate.mjs';
import { CALM } from '../scripts/calm.mjs';
import { bakedData, renderStep } from '../scripts/export.mjs';
import { launch, skip, url } from './helpers-browser.mjs';
import { part, wire, link, V, timeline, tmp } from './helpers-timeline.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const A = (nodes, relationships, more = {}) => ({ nodes, relationships, ...more });
const page = (file) => { const out = tmp(); execFileSync(process.execPath, [join(root, 'scripts/build.mjs'), file, out]); return join(out, 'index.html'); };
const load = (versions, more) => { const spec = parseSpec(timeline(versions, more)); validate(spec); return spec; };

const [web, db, queue, mail] = ['web', 'db', 'queue', 'mail'].map((id) => part(id));
const start = () => V('start', A([web, db], [link('web', 'db')]));
const withQueue = (more) => V('queue', A([web, db, queue], [link('web', 'db'), link('web', 'queue')]), { predecessor: 'start', ...more });
const withMail = (more) => V('mail', A([web, db, mail], [link('web', 'db'), link('web', 'mail')]), { predecessor: 'start', ...more });

test('TASK-226 alternatives are compared with the moment they follow; the way to the current moment comes last', () => {
  const spec = load([start(), withQueue({ 'decision-status': 'chosen', 'decision-reason': 'it copes with peaks' }), withMail({ 'decision-status': 'rejected', 'decision-reason': 'Too slow.' })], { current: 'queue' });
  assert.deepEqual(spec[CALM].moments, ['start', 'mail', 'queue']);
  assert.deepEqual(spec.steps.map((s) => s.badges ?? {}), [{}, { mail: 'rejected' }, { queue: 'new' }]);
  assert.match(spec.steps[1].caption, /^Rejected\..*Why: Too slow\.$/);
  assert.match(spec.steps[2].caption, /^Now\..*Why: it copes with peaks\.$/);
  assert.equal(spec.steps[2].ghost, undefined, 'mail belongs to the other branch, so it is not GONE');
});

test('TASK-226 a proposal marks its new, changed and removed parts PROPOSED and does not rename what is there', () => {
  const renamed = { ...web, name: 'Another name' };
  const spec = load([start(), V('idea', A([renamed, queue], [link('web', 'queue')]), { predecessor: 'start', 'decision-status': 'proposed' })], { current: 'start' });
  assert.deepEqual(spec.steps[1].badges, { web: 'proposed', queue: 'proposed', db: 'proposed' });
  assert.deepEqual(spec.steps[1].ghost, ['db']);
  assert.equal(spec.nodes.find((n) => n.id === 'web').title, web.name);
  assert.match(spec.steps[1].caption, /^Proposed\./);
});

test('TASK-226 the page and the export carry the label and the style of the badges they draw, and no others', () => {
  const html = readFileSync(page(timeline([start(), withQueue(), withMail({ 'decision-status': 'rejected' })], { current: 'queue' })), 'utf8'), data = bakedData(html);
  assert.equal(data.badgeLabels.rejected, 'REJECTED');
  assert.equal(data.badgeLabels.proposed, undefined);
  assert.ok(html.includes('.bdg.rejected') && !html.includes('.bdg.proposed'));
  assert.ok(renderStep(data, 2).includes('REJECTED') && renderStep(data, 2).includes('.bdg.rejected'));
  assert.ok(!renderStep(data, 3).includes('.bdg.rejected'));
});

test('TASK-226 the tree is checked: unknown, itself, two roots, a loop, an unknown status, a rejected way to now', () => {
  const at = (versions, more) => () => parseSpec(timeline(versions, more));
  assert.throws(at([start(), withQueue({ predecessor: 'stat' })]), /\$\.moments\[1\]\.predecessor: "stat" is not the unique-id of a moment.*use "start"/);
  assert.throws(at([start(), withQueue({ predecessor: 'queue' })]), /\$\.moments\[1\]\.predecessor: names the moment itself/);
  assert.throws(at([start(), withQueue(), withMail({ predecessor: undefined })]), /\$\.moments\[2\]\.predecessor: "mail" and "start" have no predecessor/);
  assert.throws(at([start(), withQueue({ predecessor: 'mail' }), withMail({ predecessor: 'queue' })]), /\$\.moments\[1\]\.predecessor: the moments follow each other in a loop/);
  assert.throws(at([start(), withQueue({ 'decision-status': 'maybe' })]), /\$\.moments\[1\]\.decision-status: unknown status "maybe"/);
  assert.throws(at([start(), withQueue({ 'decision-status': 'rejected' })], { current: 'queue' }), /\$\.moments\[1\]\.decision-status: "queue" is rejected, but current-moment follows from it/);
});

// ---- TASK-227 ----
const flow = (id, rels, more = {}) => ({ 'unique-id': id, name: `Flow ${id}`, description: `How ${id} goes`, transitions: rels.map((r, i) => ({ 'relationship-unique-id': r, 'sequence-number': i + 1, description: `step ${i + 1}` })), ...more });
const ab = link('web', 'db'), aq = link('web', 'queue'), rid = (l) => l['unique-id'];
const flowing = () => [V('one', A([web, db], [ab], { flows: [flow('read', [rid(ab)])] })), V('two', A([web, db, queue], [ab, aq], { flows: [flow('read', [rid(ab)]), flow('send', [rid(aq), rid(ab)])] }))];

test('TASK-227 a moment plays the flows it adds or changes, each in one step after its own', () => {
  const spec = load(flowing());
  assert.deepEqual(spec.steps.map((s) => s.title), [spec.steps[0].title, 'Flow read', spec.steps[2].title, 'Flow send']);
  assert.deepEqual(spec.steps[3].journeys.map((j) => j.route), [['web', 'queue'], ['web', 'db']]);
  assert.equal(spec.steps[3].caption, 'How send goes.');
  const wire2 = spec.links.find((l) => l.to === 'queue');
  assert.deepEqual(wire2.hidden, [1, 2]);
  assert.deepEqual(spec.steps[3].appear, ['queue']);
  const data = bakedData(readFileSync(page(timeline(flowing())), 'utf8'));
  assert.ok(renderStep(data, 4).includes('data-id="queue"') && !renderStep(data, 2).includes('data-id="queue"'));
});

test('TASK-227 a second file writes the texts of a flow step by moment and flow, and flows [] plays none', () => {
  const tl = timeline(flowing()), second = (json) => { const f = join(dirname(tl), 'spec.json'); writeFileSync(f, JSON.stringify({ version: 1, calm: 'calm.timeline.json', ...json })); return f; };
  assert.equal(parseSpec(second({ steps: [{ moment: 'two', flow: 'send', title: 'Mine' }] })).steps[3].title, 'Mine');
  assert.equal(parseSpec(second({ flows: [] })).steps.length, 2);
  assert.throws(() => parseSpec(second({ steps: [{ moment: 'two', flow: 'read', title: 'x' }] })), /\$\.steps\[0\]\.flow: "read" is no flow that plays after the moment "two".*use "send"/);
  assert.throws(() => parseSpec(second({ steps: [{ moment: 'two', flow: 'send', title: 'x' }, { moment: 'two', flow: 'send', title: 'y' }] })), /written twice/);
});

// ---- TASK-228 ----
test('TASK-228 a changed interface or control makes a part CHANGED; a wire between old parts is NEW, and one with a new text CHANGED', () => {
  const host = (h) => ({ ...web, interfaces: [{ 'unique-id': 'http', port: h }] });
  const two = [V('one', A([host(80), db, queue], [ab, link('db', 'queue')])), V('two', A([host(443), db, queue], [{ ...ab, description: 'reads the orders' }, link('db', 'queue'), aq]))];
  const spec = load(two), idOf = (a, b) => spec.links.find((l) => l.from === a && l.to === b).id;
  assert.deepEqual(spec.steps[1].badges, { web: 'changed' });
  assert.deepEqual(spec.steps[1].linkBadges, { [idOf('web', 'db')]: 'changed', [idOf('web', 'queue')]: 'new' });
  assert.equal(spec.steps[0].linkBadges, undefined);
  const data = bakedData(readFileSync(page(timeline(two)), 'utf8')), svg = renderStep(data, 2);
  assert.equal((svg.match(/>NEW</g) || []).length, 1);
  assert.equal((svg.match(/>CHANGED</g) || []).length, 2);
});

test('TASK-226 TASK-228 the page shows the badge on a wire in its step only, without an error', async (t) => {
  if (skip) { t.skip(skip); return; }
  const browser = await launch();
  const file = page(timeline([V('one', A([web, db, queue], [ab, link('db', 'queue')])), V('two', A([web, db, queue], [ab, link('db', 'queue'), aq]))]));
  try {
    const p = await browser.newPage(), errors = [];
    p.on('pageerror', (e) => errors.push(String(e)));
    await p.goto(`${url(dirname(file))}?step=1`);
    const shown = () => p.evaluate(() => [...document.querySelectorAll('.edge .bdg')].filter((g) => g.style.display !== 'none').map((g) => g.textContent));
    assert.deepEqual(await shown(), []);
    await p.goto(`${url(dirname(file))}?step=2`);
    assert.deepEqual(await shown(), ['NEW']);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});
