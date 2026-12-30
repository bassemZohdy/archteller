// TASK-237: export --spec writes the spec made from a CALM file. The copy must build to the page of the CALM file itself.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const run = (...args) => spawnSync(process.execPath, args, { cwd: root, encoding: 'utf8' });
const exp = (...args) => run('bin/archteller.mjs', 'export', ...args);
const tmp = () => mkdtempSync(join(tmpdir(), 'archteller-export-spec-'));
const page = (spec) => {
  const out = tmp(), r = run('scripts/build.mjs', spec, out);
  assert.equal(r.status, 0, r.stderr);
  return readFileSync(join(out, 'index.html'), 'utf8');
};

for (const source of ['45-calm-shop/shop.architecture.json', '46-calm-history/spec.json', '47-calm-sequence/spec.json', '53-calm-c4/spec.json']) {
  test(`TASK-237 the exported spec of ${source} builds to the same page`, () => {
    const out = tmp(), file = join('examples', source), r = exp(file, out, '--spec');
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /a copy: later changes of the CALM file do not reach it/);
    assert.ok(existsSync(join(out, 'spec.json')));
    assert.equal(run('scripts/validate.mjs', join(out, 'spec.json')).status, 0);
    assert.ok(page(join(out, 'spec.json')) === page(file), 'the pages differ');
  });
}

test('TASK-237 the steps are exported beside the spec, a second run is the same, and --story and --profile go with it', () => {
  const out = tmp(), file = 'examples/47-calm-sequence/spec.json';
  assert.equal(exp(file, out, '--spec', '--profile', 'document').status, 0);
  assert.ok(existsSync(join(out, 'diagram.svg')));
  const first = readFileSync(join(out, 'spec.json'), 'utf8'), r = exp(file, out, '--spec');
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /SVGs in/);
  assert.equal(readFileSync(join(out, 'spec.json'), 'utf8'), first);
});

test('TASK-237 the page of a detailed architecture is named as left out, and the copy still builds', () => {
  const out = tmp(), r = exp('examples/51-calm-clinic/spec.json', out, '--spec');
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /note: the page inside "Booking" is not part of it; export .+ on its own/);
  assert.doesNotMatch(page(join(out, 'spec.json')), /details\/booking/);
});

test('TASK-237 a different spec.json is never overwritten, and nothing else is written then', () => {
  const out = tmp();
  writeFileSync(join(out, 'spec.json'), '{"version":1,"calm":"x.json"}\n');
  const r = exp('examples/47-calm-sequence/spec.json', out, '--spec');
  assert.equal(r.status, 2);
  assert.match(r.stderr, /exists and is different, so it is not overwritten\. Fix:/);
  assert.equal(readFileSync(join(out, 'spec.json'), 'utf8'), '{"version":1,"calm":"x.json"}\n');
  assert.ok(!existsSync(join(out, 'step-1.svg')));
});

test('TASK-237 --spec on a spec is refused before anything is written', () => {
  const out = join(tmp(), 'new'), r = exp('examples/01-monolith-to-services/spec.json', out, '--spec');
  assert.equal(r.status, 2);
  assert.match(r.stderr, /--spec is for a CALM file/);
  assert.ok(!existsSync(out));
});

test('TASK-239 a failed export leaves no copy of the spec', () => {
  const out = join(tmp(), 'new'), r = exp('examples/47-calm-sequence/spec.json', out, '--spec', '--story', 'nobody');
  assert.equal(r.status, 2);
  assert.match(r.stderr, /unknown story "nobody"/);
  assert.ok(!existsSync(join(out, 'spec.json')));
});
