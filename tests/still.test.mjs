// TASK-248: a CALM file without a flow or a decision is a page at rest: every part with its texts, and no player.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { bakedData } from '../scripts/export.mjs';
import { parseSpec } from '../scripts/read-spec.mjs';
import { tempDir } from './helpers.mjs';
import { launch, root, skip, url } from './helpers-browser.mjs';

const part = (id, type, name, description) => ({ 'unique-id': id, 'node-type': type, name, description });
const wire = (id, a, b, description) => ({ 'unique-id': id, description, 'relationship-type': { connects: { source: { node: a }, destination: { node: b } } } });
const SHOP = { 'unique-id': 'shop', name: 'Shop platform',
  nodes: [part('web', 'webclient', 'Web shop', 'The page customers buy on'), part('orders', 'service', 'Order service', 'Takes orders\nand checks stock'), part('db', 'database', 'Orders', '')],
  relationships: [wire('w', 'web', 'orders', 'Places an order'), wire('d', 'orders', 'db', 'Stores it')] };
const files = (arch, second) => { const dir = tempDir('asb-still-'), file = join(dir, 'shop.architecture.json'); writeFileSync(file, JSON.stringify(arch));
  if (!second) return { dir, file }; const over = join(dir, 'spec.json'); writeFileSync(over, JSON.stringify({ calm: 'shop.architecture.json', ...second })); return { dir, file: over }; };
const build = (file, out) => execFileSync(process.execPath, [join(root, 'scripts/build.mjs'), file, out], { encoding: 'utf8' });
const dataOf = (out) => bakedData(readFileSync(join(out, 'index.html'), 'utf8'));

test('a CALM file without a flow draws every part, and its texts are in the Details', () => {
  const { dir, file } = files(SHOP), out = join(dir, 'out');
  build(file, out);
  const d = dataOf(out);
  assert.equal(d.still, true);
  assert.deepEqual([d.nodes.length, d.edges.length, d.steps.length], [3, 2, 1]);
  assert.equal(d.steps[0].caption, 'The parts of Shop platform and how they connect.');
  assert.deepEqual(d.info, [{ title: 'Parts', items: ['Web shop: The page customers buy on', 'Order service: Takes orders and checks stock'] }]);
  assert.equal(d.nodes.find((n) => n.id === 'web').about, 'The page customers buy on');
});

test('parts without a wire are drawn too, from the CALM file and from its copy as a spec', () => {
  const { dir, file } = files({ ...SHOP, relationships: [] }), out = join(dir, 'out');
  build(file, out);
  assert.deepEqual([dataOf(out).nodes.length, dataOf(out).edges.length], [3, 0]);
  assert.equal(dataOf(out).steps[0].caption, 'The parts of Shop platform.');
  execFileSync(process.execPath, [join(root, 'scripts/export.mjs'), file, join(dir, 'copy'), '--spec']);
  build(join(dir, 'copy', 'spec.json'), join(dir, 'again'));
  assert.equal(dataOf(join(dir, 'again')).still, true);
});

test('a large file without a flow keeps every part, and says nothing of parts no step plays', () => {
  const nodes = Array.from({ length: 45 }, (_, i) => part(`p${i}`, 'service', `Part ${i}`, '')), rel = Array.from({ length: 40 }, (_, i) => wire(`w${i}`, `p${i}`, `p${i + 5}`, ''));
  const { dir, file } = files({ ...SHOP, nodes, relationships: rel });
  const r = spawnSync(process.execPath, [join(root, 'scripts/build.mjs'), file, join(dir, 'out')], { encoding: 'utf8' });
  if (r.status === 0) { assert.equal(dataOf(join(dir, 'out')).nodes.length, 45); assert.doesNotMatch(r.stdout, /no step/); } else assert.match(r.stderr, /Fix: /);
});

test('a second file dresses the picture, its steps give it a player, and "parts": "used" is refused', () => {
  const look = files(SHOP, { title: 'The shop', direction: 'RIGHT', nodes: [{ id: 'web', title: 'Shop page' }] });
  build(look.file, join(look.dir, 'out'));
  const d = dataOf(join(look.dir, 'out'));
  assert.deepEqual([d.title, d.still, d.nodes.length], ['The shop', true, 3]);
  const played = files(SHOP, { steps: [{ title: 'Buy', caption: 'Someone buys.', journeys: [{ id: 'j', kind: 'request', at: 0.4, route: ['web', 'orders'] }] }] });
  build(played.file, join(played.dir, 'out'));
  assert.equal(dataOf(join(played.dir, 'out')).still, undefined);
  assert.throws(() => parseSpec(files(SHOP, { parts: 'used' }).file), /at \$\.parts: the CALM file has no flow .*Fix: remove parts/);
});

test('the document export lists the parts in place of steps', () => {
  const { dir, file } = files(SHOP), out = join(dir, 'doc');
  execFileSync(process.execPath, [join(root, 'scripts/export.mjs'), file, out, '--profile', 'document']);
  const md = readFileSync(join(out, 'summary.md'), 'utf8');
  assert.match(md, /## Parts\n\n- Web shop: The page customers buy on\n/);
  assert.doesNotMatch(md, /takes 1 step/);
});

test('the page has no player, stands still, and passes verify', { skip }, async () => {
  const { dir, file } = files(SHOP), out = join(dir, 'out');
  build(file, out);
  const browser = await launch();
  try {
    const p = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    await p.goto(url(out));
    for (const id of ['pp', 'next', 'back', 'loop', 'rate', 'dots', 'seek', 'route', 'capmeta']) assert.equal(await p.locator(`#${id}`).isVisible(), false, id);
    for (const id of ['theme', 'fit', 'more']) assert.equal(await p.locator(`#${id}`).isVisible(), true, id);
    assert.deepEqual(await p.evaluate(() => [__storyboard.playing(), __storyboard.animations()]), [false, 0]);
    await p.keyboard.press(' ');
    assert.equal(await p.evaluate(() => __storyboard.playing()), false);
    assert.equal(await p.locator('#svg').getAttribute('aria-label'), 'Shop platform');
    await p.locator('#more').click();
    assert.match(await p.locator('#panel').innerText(), /Takes orders and checks stock/);
  } finally { await browser.close(); }
  const r = spawnSync(process.env.PYTHON || 'python3', [join(root, 'scripts/verify.py'), file, out], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  const v = JSON.parse(readFileSync(join(out, 'verify.json'), 'utf8'));
  assert.deepEqual([v.ok, v.still, v.failed], [true, true, []]);
});
