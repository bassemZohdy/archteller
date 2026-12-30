// TASK-234: several flows as sequence diagrams on one page, chosen from the story menu.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseSpec } from '../scripts/read-spec.mjs';
import { validate } from '../scripts/validate.mjs';
import { layout } from '../scripts/layout.mjs';
import { expandStories } from '../scripts/stories.mjs';
import { bakedData, renderStep } from '../scripts/export.mjs';
import { launch, skip, url } from './helpers-browser.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const garage = join(root, 'examples/47-calm-sequence');
const shop = JSON.parse(readFileSync(join(root, 'examples/45-calm-shop/shop.architecture.json'), 'utf8'));
const put = (second, arch = shop) => { const dir = mkdtempSync(join(tmpdir(), 'asb-seqs-')); writeFileSync(join(dir, 'a.json'), JSON.stringify(arch)); writeFileSync(join(dir, 'spec.json'), JSON.stringify({ version: 1, calm: 'a.json', diagram: 'sequence', ...second })); return dir; };
const load = (second, arch) => parseSpec(join(put(second, arch), 'spec.json'));

test('TASK-234 without stories every flow plays, each message with an id of its own, over the shared participants', () => {
  const spec = load({});
  assert.deepEqual(spec.stories.map((s) => s.id), ['place-an-order', 'send-the-mail']);
  assert.equal(spec.title, shop.title ?? shop.name ?? spec.title);
  assert.ok(spec.links.every((l) => /^(place-an-order|send-the-mail)-t\d+(-\d+)?$/.test(l.id)));
  assert.equal(new Set(spec.nodes.map((n) => n.id)).size, spec.nodes.length);
  assert.doesNotThrow(() => validate(spec));
});

test('TASK-234 each story starts at the first row, and the picture is as high as its longest story', async () => {
  const spec = parseSpec(join(garage, 'spec.json')); validate(spec);
  const full = expandStories(spec), geo = await layout(full), row = (id) => geo.edges[id][0][1];
  assert.equal(row('enter-the-garage-t1'), row('leave-the-garage-t1'));
  assert.equal(row('enter-the-garage-t5') - row('enter-the-garage-t1'), 4 * 36);
  assert.equal(geo.life, row('leave-the-garage-t10') + 36 - 12 - Math.max(...full.nodes.map((n) => n.size[1])));
});

test('TASK-234 a story takes the short ids of its flow in its journeys; one story keeps the ids t<n>', () => {
  const steps = (id) => [{ title: 'S', caption: 'c.', journeys: [{ id: 'a', kind: 'request', at: 0.4, links: [id] }] }];
  for (const id of ['t1', 'send-the-mail-t1']) assert.deepEqual(load({ stories: [{ id: 'place-an-order' }, { id: 'send-the-mail', steps: steps(id) }] }).stories[1].steps[0].journeys[0].links, ['send-the-mail-t1']);
  assert.throws(() => load({ stories: [{ id: 'place-an-order' }, { id: 'send-the-mail', steps: steps('t99') }] }), /\$\.stories\[1\]\.steps\[0\]\.journeys\[0\]\.links\[0\]: unknown message "t99"/);
  const one = load({ stories: [{ id: 'send-the-mail' }] });
  assert.equal(one.stories, undefined);
  assert.ok(one.links.every((l) => /^t\d/.test(l.id)));
});

test('TASK-234 the texts of a story win over those of its flow', () => {
  const [a, b] = load({ stories: [{ id: 'send-the-mail', title: 'Mine', group: 'Later' }, { id: 'place-an-order' }] }).stories;
  assert.deepEqual([a.title, a.group, a.about], ['Mine', 'Later', shop.flows[1].description]);
  assert.equal(b.title, shop.flows[0].name);
});

test('TASK-234 what stands on the rows of one flow is refused with several, as is a message two stories play', () => {
  const check = (second) => () => validate(load(second));
  assert.throws(check({ frames: [{ id: 'f', kind: 'loop', messages: ['place-an-order-t1'] }] }), /\$\.frames: frames is not allowed with stories/);
  assert.throws(check({ phases: [{ id: 'f', title: 'P', messages: ['place-an-order-t1'] }] }), /\$\.phases: phases is not allowed with stories/);
  assert.throws(check({ links: [{ id: 'place-an-order-t1', activate: true }] }), /activate is not allowed with stories/);
  const node = (id) => ({ id, title: id, kind: 'k', size: [120, 50], sub: [] }), st = (id, link) => ({ id, title: id, steps: [{ title: 'S', caption: 'c.', journeys: [{ id: 'j', kind: 'r', at: 0.4, links: [link] }] }] });
  const plain = (links) => ({ version: 1, diagram: 'sequence', title: 'T', kinds: { k: { color: '#123456' } }, edgeKinds: { e: { color: '#123456' } }, traffic: { r: { color: '#123456', shape: 'circle', filled: true } }, legend: [], nodes: [node('a'), node('b')], links: [{ id: 'x', from: 'a', to: 'b', kind: 'e' }, { id: 'y', from: 'b', to: 'a', kind: 'e' }], stories: links.map((l, i) => st(`s${i}`, l)) });
  assert.doesNotThrow(() => validate(plain(['x', 'y'])));
  assert.throws(() => validate(plain(['x', 'x'])), /\$\.links\[0\]: message "x" is in 2 stories/);
});

test('TASK-234 a story too tall for the stage is named', () => {
  const long = { ...shop, flows: [shop.flows[1], { ...shop.flows[0], transitions: Array.from({ length: 16 }, (_, i) => ({ ...shop.flows[0].transitions[0], 'sequence-number': i + 1 })) }] };
  assert.ok(validate(load({}, long)).some((w) => /messages of story "place-an-order" need about \d+ px/.test(w.problem)));
});

test('TASK-234 the page shows the messages of the chosen story only, and has no view of all wires', async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'asb-seqs-'));
  execFileSync(process.execPath, [join(root, 'scripts/build.mjs'), join(garage, 'spec.json'), dir], { stdio: 'pipe' });
  const data = bakedData(readFileSync(join(dir, 'index.html'), 'utf8'));
  assert.equal(data.apart, true);
  assert.match(renderStep(data, 1), /<svg/);
  if (skip) { t.skip(skip); return; }
  const browser = await launch();
  try {
    const page = await browser.newPage(), errors = []; page.on('pageerror', (e) => errors.push(String(e)));
    for (const k of [0, 1]) {
      const id = data.stories[k].id;
      await page.goto(url(dir, `?story=${id}&paused=1`));
      const got = await page.evaluate(() => ({ menu: [...document.querySelectorAll('#story option')].map((o) => o.value), all: (window.__storyboard.showAll(), window.__storyboard.story()),
        drawn: DATA.edges.filter((e, i) => document.querySelectorAll('.edge')[i].dataset.state !== 'off').map((e) => e.id) }));
      assert.deepEqual(got.menu, data.stories.map((s) => s.id));
      assert.equal(got.all, k);
      assert.ok(got.drawn.length && got.drawn.every((e) => e.startsWith(`${id}-t`)), got.drawn.join());
    }
    await page.goto(url(dir, '?story=none&paused=1'));
    assert.equal(await page.evaluate(() => window.__storyboard.story()), 0);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});
