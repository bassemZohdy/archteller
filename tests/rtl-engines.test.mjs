// TASK-242: engines differ in how they place right-to-left text in SVG, so every text of an Arabic picture has to stand in its box, on
// the page, in 3D and in the exports. CI runs this in Firefox and WebKit too (VIEW3D_BROWSER, as in view3d.test.mjs).
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { root, tempDir } from './helpers.mjs';
import { runPython } from './helpers-python.mjs';

const PY = `
import json, os, sys
from pathlib import Path
from playwright.sync_api import sync_playwright
import page_browser
INSIDE = """() => { const bad = [], at = (e) => e.getBoundingClientRect(), n = (r) => [r.left, r.right].map(Math.round);
  const check = (texts, box, tol) => { const b = at(box); if (b.width) for (const t of texts) { const r = at(t); if (r.width && (r.left < b.left - tol || r.right > b.right + tol)) bad.push(t.textContent + ' ' + n(r) + ' outside ' + n(b)); } };
  for (const g of document.querySelectorAll('.node')) check(g.querySelectorAll('.sign text').length ? g.querySelectorAll('.sign text') : g.querySelectorAll('text'), g.querySelector('.card'), 1);
  for (const g of document.querySelectorAll('.bdg')) check(g.querySelectorAll('text'), g.querySelector('rect'), 0);
  for (const g of document.querySelectorAll('#L-groups .group')) check(g.querySelectorAll('.head text, :scope > text'), g.querySelector('rect'), 0);
  for (const g of document.querySelectorAll('.frame')) check(g.querySelectorAll('text'), g.querySelector('.ftab'), 0);
  const svg = document.querySelector('svg#svg') ? null : document.querySelector('svg'); // an export: nothing leaves the picture
  if (svg) check(document.querySelectorAll('text'), svg, 0);
  return { bad, texts: document.querySelectorAll('svg text').length }; }"""
out = []
with sync_playwright() as pw:
    b = page_browser.launch_engine(pw, os.environ.get('VIEW3D_BROWSER', 'chrome'))
    for path in sys.argv[1:]:
        p = b.new_page(viewport={'width': 1280, 'height': 720})
        errors = []
        p.on('pageerror', lambda e: errors.append(str(e)))
        p.goto(Path(path).as_uri() + ('' if path.endswith('.svg') else '?paused&step=2'))
        p.wait_for_timeout(300)
        out.append([path, p.evaluate(INSIDE), errors])
        p.close()
    b.close()
print(json.dumps(out))
`;

test('every text of an Arabic page, its 3D view and its exports stands inside its own box', (t) => {
  const files = [];
  for (const [name, features] of [['57-arabic-checkout'], ['49-arabic-clinic'], ['49-arabic-clinic', ['3d']], ['54-lost-region'], ['11-shop-data-model'], ['44-shop-stories']]) {
    const dir = tempDir('asb-rtl-'), spec = join(dir, 'spec.json');
    writeFileSync(spec, JSON.stringify({ ...JSON.parse(readFileSync(join(root, 'examples', name, 'spec.json'), 'utf8')), lang: 'ar', ...(features ? { features } : {}) }));
    execFileSync(process.execPath, [join(root, 'scripts/build.mjs'), spec, dir]);
    files.push(join(dir, 'index.html'));
    if (features) continue;
    execFileSync(process.execPath, [join(root, 'scripts/export.mjs'), spec, dir, '--profile', 'document']);
    files.push(join(dir, 'diagram.svg'));
  }
  const out = runPython(t, { modules: ['playwright'], source: PY, args: files });
  if (out === null) return;
  for (const [file, { bad, texts }, errors] of JSON.parse(out)) { assert.ok(texts > 5, file); assert.deepEqual(bad, [], file); assert.deepEqual(errors, [], file); }
});
