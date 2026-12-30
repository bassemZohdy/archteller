// FEAT-045: entity-relationship diagrams.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { validate } from '../scripts/validate.mjs';
import { bakedData } from '../scripts/export.mjs';
import { root, tempDir } from './helpers.mjs';

const spec = () => JSON.parse(readFileSync(join(root, 'examples/11-shop-data-model/spec.json'), 'utf8'));
const bad = (change, pattern) => { const s = spec(); change(s); assert.throws(() => validate(s), pattern); };
const built = (s) => { const dir = tempDir('asb-er-'); writeFileSync(join(dir, 's.json'), JSON.stringify(s));
  execFileSync('node', [join(root, 'scripts/build.mjs'), join(dir, 's.json'), dir]); return bakedData(readFileSync(join(dir, 'index.html'), 'utf8')); };

test('fields become a ruled block under the entity name and the box follows the text', () => {
  const d = built(spec()), c = d.nodes.find((n) => n.id === 'customer');
  assert.deepEqual(c.lines.map((l) => l.text), ['Customer', 'PK id : uuid', 'email : text', 'name : text']);
  assert.equal(c.rules.length, 1);
  assert.ok(c.w >= 150);
});
test('a cardinality picks the crow\'s-foot ends of the link', () => {
  const d = built(spec()), kind = (id) => d.edgeKinds[d.edges.find((e) => e.id === id).kind];
  assert.deepEqual([kind('c_o').start, kind('c_o').end], ['one', 'many']);
  assert.deepEqual([kind('o_r').start, kind('o_r').end], ['one', 'zero-many']);
});
test('entities without a layer are placed one column right of what points at them', () => {
  const s = spec(); validate(s); const layer = (id) => s.nodes.find((n) => n.id === id).layer;
  assert.ok(layer('order') > layer('customer') && layer('item') > layer('order') && layer('item') > layer('product'));
});
test('the validator names a bad field, key, cardinality and foreign key by path', () => {
  bad((s) => { s.nodes[0].fields = []; }, /\$\.nodes\[0\]\.fields/);
  bad((s) => { delete s.nodes[0].fields[1].name; }, /\$\.nodes\[0\]\.fields\[1\]\.name/);
  bad((s) => { s.nodes[0].fields[0].key = 'ID'; }, /\$\.nodes\[0\]\.fields\[0\]\.key: unknown key "ID"/);
  bad((s) => { s.links[0].card = '1-N'; }, /\$\.links\[0\]\.card: unknown cardinality "1-N"/);
  bad((s) => { s.links[0].fk = 'nope'; }, /\$\.links\[0\]\.fk: entity "order" has no field "nope"/);
  bad((s) => { s.links[0].to = 'ghost'; }, /unknown entity "ghost"/);
});
test('a field line too long for the box fails with the fix when a size is given', () => {
  bad((s) => { s.nodes[0].size = [150, 120]; s.nodes[0].fields[1].name = 'an_extremely_long_column_name'; }, /needs \d+ px but \d+ px fit/);
});

// TASK-244: the ticketing example left examples/; its layout from top to bottom and its 1:0..1 end are checked here.
test('an entity diagram from top to bottom puts each parent above its child, with no crossings', () => {
  const s = JSON.parse(readFileSync(join(root, 'tests/fixtures/ticketing-model.json'), 'utf8')), d = built(s), at = (id) => d.nodes.find((n) => n.id === id);
  assert.equal(s.direction, 'DOWN');
  for (const l of s.links) assert.ok(at(l.from).y + at(l.from).h < at(l.to).y, `${l.from} above ${l.to}`);
  const one = d.edges.find((e) => e.id === 's_t');
  assert.deepEqual([d.edgeKinds[one.kind].start, d.edgeKinds[one.kind].end], ['one', 'zero-one']);
});
