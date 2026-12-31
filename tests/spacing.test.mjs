// TASK-249: the build gives the wires the widest room that costs nothing, turns a CALM picture when that is clearer, and scrolls only as a last resort.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cpSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { MARKERS, endsOf } from '../scripts/markers.mjs';
import { root, tempDir } from './helpers.mjs';

const dataOf = (out) => JSON.parse(/const DATA=(.*?);\r?\n/s.exec(readFileSync(join(out, 'index.html'), 'utf8'))[1]);
const build = (file) => {
  const out = tempDir('asb-sp-');
  const v = JSON.parse(execFileSync('node', [join(root, 'scripts/build.mjs'), file, out, '--json'], { encoding: 'utf8' }));
  const data = dataOf(out);
  return { v, data, layout: v.layout, html: readFileSync(join(out, 'index.html'), 'utf8'), fits: data.view[2] <= 1272 && data.view[3] <= 588 };
};
const example = (name) => join(root, 'examples', name, 'spec.json');
// A copy of an example's folder whose spec is changed.
const changed = (name, change) => {
  const dir = tempDir('asb-sc-');
  cpSync(join(root, 'examples', name), dir, { recursive: true });
  const f = join(dir, 'spec.json'), spec = JSON.parse(readFileSync(f, 'utf8'));
  change(spec);
  writeFileSync(f, JSON.stringify(spec));
  return f;
};
const labels = (data) => data.edges.filter((e) => e.label).length;
// Wires that show less than 10 px of line behind the arrowhead.
const cramped = (data) => data.edges.filter((e) => {
  const k = data.edgeKinds[e.kind], [p, q] = e.pts.slice(-2), { end } = endsOf(k);
  return Math.hypot(q[0] - p[0], q[1] - p[1]) - (end === 'none' ? 0 : 0.7 * MARKERS[end].w * (k.width || 2)) < 10;
}).map((e) => e.id);

test('a picture with room on the screen gets longer wires, and the verdict says so', () => {
  const { layout, data, fits } = build(example('01-monolith-to-services'));
  assert.equal(layout.layerGap, 72);
  assert.equal(layout.direction, 'RIGHT');
  assert.ok(fits);
  const last = data.edges.map((e) => Math.round(Math.hypot(e.pts.at(-1)[0] - e.pts.at(-2)[0], e.pts.at(-1)[1] - e.pts.at(-2)[1])));
  assert.equal(layout.shortestWire, Math.min(...last));
  assert.ok(layout.shortestWire >= 32, `${layout.shortestWire}`);
});

test('more room is refused when it costs a label', () => {
  const { layout, data } = build(example('46-calm-history'));
  assert.equal(layout.layerGap, 34);
  assert.equal(labels(data), 2);
});

test('a CALM picture turns when that gives clear wires on one screen, and keeps its label', () => {
  const { layout, data, fits } = build(example('45-calm-shop'));
  assert.equal(layout.direction, 'RIGHT');
  assert.ok(fits, `${data.view}`);
  assert.deepEqual(cramped(data), []);
  assert.equal(labels(data), 1);
});

test('a direction the author wrote stays; the page then scrolls as far as clear wires need, and no further', () => {
  const { layout, data, fits } = build(changed('45-calm-shop', (s) => { s.direction = 'DOWN'; }));
  assert.equal(layout.direction, 'DOWN');
  assert.deepEqual(cramped(data), []);
  assert.equal(fits, false, 'nothing that fits is clear downwards');
  assert.ok(data.view[3] < 588 * 1.1, `${data.view[3]} px high`);
});

test('a spec that is not from a CALM file keeps its direction', () => {
  for (const name of ['06-order-state-machine', '05-refund-process-flow']) {
    const spec = JSON.parse(readFileSync(example(name), 'utf8'));
    assert.equal(build(example(name)).layout.direction, spec.direction ?? 'RIGHT', name);
  }
});

test('the same spec gives the same page twice', () => {
  assert.equal(build(example('53-calm-c4')).html, build(example('53-calm-c4')).html);
});

test('a type with its own geometry has no such fields', () => {
  assert.equal(build(example('07-checkout-sequence')).layout.layerGap, undefined);
});
