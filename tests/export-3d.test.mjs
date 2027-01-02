// TASK-254: `export --view 3d`. The 3D diagram as plain SVG, drawn by the page's own drawing code: the same parts, lines, labels and badges
// as the page shows in every step, and one animated picture that needs no script.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { colour } from '../scripts/export-3d.mjs';
import { launch, root, skip } from './helpers-browser.mjs';
import { tempDir } from './helpers.mjs';

const out = tempDir('at-3d-');
const run = (script, args) => execFileSync(process.execPath, [join(root, 'scripts', script), ...args], { encoding: 'utf8' });
// Examples turned to 3D, so that the hard cases are all here: closed boundaries, stories with a failure, pale cards, right to left, badges.
const CASES = { '04-smart-city-agent': null, '48-cloud-move': null, '41-agent-c4-levels': ['3d'], '54-lost-region': ['3d'], '40-chat-agent': ['3d'], '49-arabic-clinic': ['3d'], '50-event-contracts': ['3d'] };
const specs = Object.fromEntries(Object.entries(CASES).map(([name, features]) => {
  const file = join(root, 'examples', name, 'spec.json');
  if (!features) return [name, file];
  const copy = join(out, `${name}.json`);
  writeFileSync(copy, JSON.stringify({ ...JSON.parse(readFileSync(file, 'utf8')), features }));
  return [name, copy];
}));

test('colours are worked out: variables and color-mix() become plain colours', () => {
  const vars = { '--c': 'var(--k)', '--k': '#204060', '--card': '#fff' };
  assert.equal(colour('var(--c)', vars), '#204060');
  assert.equal(colour('color-mix(in srgb,var(--c) 50%,#000)', vars), '#102030');
  assert.equal(colour('color-mix(in srgb,var(--c) 100%,var(--card))', vars), '#204060');
  assert.equal(colour('none', vars), 'none');
});

test('--view 3d is refused without the 3D view, and for another word, and nothing is written', () => {
  const flat = join(root, 'examples/05-refund-process-flow/spec.json');
  for (const [spec, view, says] of [[flat, '3d', /needs a diagram with the 3D view[\s\S]*Fix: add "features"/], [flat, '4d', /unknown view "4d"[\s\S]*--view 2d or --view 3d/]]) for (const more of [[], ['--profile', 'document', '--animated']]) {
    const to = join(out, 'refused'), r = spawnSync(process.execPath, [join(root, 'scripts/export.mjs'), spec, to, '--view', view, ...more], { encoding: 'utf8' });
    assert.equal(r.status, 2); assert.match(r.stderr, says); assert.doesNotMatch(r.stderr, /\n\s+at /);
    assert.ok(!existsSync(join(to, 'step-1.svg')) && !existsSync(join(to, 'diagram.svg')));
  }
});

test('--view 2d is the export as it always was', () => {
  const spec = join(root, 'examples/48-cloud-move/spec.json'), [a, b] = [join(out, 'plain'), join(out, 'two')];
  run('export.mjs', [spec, a]); run('export.mjs', [spec, b, '--view', '2d']);
  assert.equal(readFileSync(join(a, 'step-3.svg'), 'utf8'), readFileSync(join(b, 'step-3.svg'), 'utf8'));
});

// What one step shows: the parts with their state, the lines, the texts and the badges, read from the page or from the file.
const READ = (scope) => {
  const seen = (e) => { for (let p = e; p && p.nodeType === 1; p = p.parentNode) { const c = getComputedStyle(p); if (c.display === 'none' || c.opacity === '0' || p.getAttribute('opacity') === '0') return false; } return true; };
  const all = (s) => [...document.querySelectorAll(scope.map((x) => `${x} ${s}`).join(','))].filter(seen);
  return { nodes: all('.node').map((e) => `${e.dataset.id} ${e.dataset.state} ${['dim', 'changed', 'failed'].filter((c) => e.classList.contains(c))} ${getComputedStyle(e.querySelector('.card')).stroke} ${getComputedStyle(e.querySelector('.ft,.ftp')).fill.startsWith('color')}`.replace(/ (true|false)$/, '')).sort(),
    wires: all('.edge > path').map((e) => e.getAttribute('d')).sort(), groups: all('.group').map((e) => `${e.dataset.group} ${e.classList.contains('shut3')}`).sort(),
    texts: all('text').filter((t) => !t.closest('.chip')).map((t) => t.textContent.toUpperCase()).sort() };
};
// The page writes a line to the last digit, the file to a tenth: the same commands, and every number within a tenth.
function same(got, want, where) {
  const numbers = (list) => list.join(' ').match(/-?\d+(\.\d+)?/g).map(Number), shape = (list) => list.map((d) => d.replace(/-?\d+(\.\d+)?/g, '#'));
  assert.deepEqual({ ...got, wires: shape(got.wires) }, { ...want, wires: shape(want.wires) }, where);
  const a = numbers(got.wires), far = numbers(want.wires).filter((v, i) => Math.abs(v - a[i]) > .11);
  assert.deepEqual(far, [], `${where}: the lines`);
}
test('every step shows what the page shows in 3D: the same parts, lines, boundaries, texts and badges', { skip }, async () => {
  const b = await launch();
  try {
    await Promise.all(Object.entries(specs).map(async ([name, spec]) => {
      const page = join(out, `page-${name}`), svgs = join(out, `svg-${name}`), p = await b.newPage({ viewport: { width: 1400, height: 900 } });
      run('build.mjs', [spec, page]); run('export.mjs', [spec, svgs, '--view', '3d', '--theme', 'light']);
      await p.goto(`${pathToFileURL(join(page, 'index.html')).href}?view=3d&theme=light&paused&step=1`);
      const steps = await p.evaluate(() => { const s = window.__storyboard.stories?.(); return Array.from({ length: window.__storyboard.total() }, (_, i) => { const st = s?.find((x) => i >= x.start && i < x.start + x.count); return st ? [st.id, i - st.start + 1] : ['', i + 1]; }); });
      for (let i = 0; i < steps.length; i++) {
        await p.goto(`${pathToFileURL(join(page, 'index.html')).href}?view=3d&theme=light&paused&step=1`);
        await p.evaluate((k) => { window.__storyboard.go(k); window.__storyboard.pause?.(); for (const a of document.getAnimations()) a.currentTime = window.__storyboard.duration() - 1; }, i);
        const want = await p.evaluate(READ, ['#L3-groups', '#L3-edges', '#L3-nodes', '#L-badges']);
        await p.goto(pathToFileURL(join(svgs, steps[i][0], `step-${steps[i][1]}.svg`)).href);
        same(await p.evaluate(READ, ['svg']), want, `${name} step ${i + 1}`);
      }
      await p.close();
    }));
  } finally { await b.close(); }
});

test('the animated 3D picture has no script and no outside address, draws a solid once, and stays small', { skip }, async () => {
  const b = await launch();
  try {
    for (const [name, spec] of Object.entries(specs)) {
      const to = join(out, `doc-${name}`); mkdirSync(to, { recursive: true });
      run('export.mjs', [spec, to, '--view', '3d', '--profile', 'document', '--animated']);
      const svg = readFileSync(join(to, 'diagram-animated.svg'), 'utf8');
      assert.doesNotMatch(svg, /<script|href="https?:|url\(https?:|<foreignObject|undefined|NaN|color-mix|onload=/i, name);
      assert.ok(svg.length < 220 * 1024, `${name}: ${svg.length}`);
      const p = await b.newPage({ viewport: { width: 1400, height: 1000 } });
      await p.goto(pathToFileURL(join(to, 'diagram-animated.svg')).href); // a file that is not well formed shows an error and has no animation
      const got = await p.evaluate(() => {
        const svgE = document.documentElement, box = svgE.getBoundingClientRect(), anims = document.getAnimations(), T = anims[0].effect.getTiming().duration;
        anims.forEach((a) => a.pause());
        const ids = new Set([...svgE.querySelectorAll('[id]')].map((e) => e.id)), lost = [...svgE.querySelectorAll('use')].map((u) => u.getAttribute('href').slice(1)).filter((i) => !ids.has(i));
        const outside = [...svgE.querySelectorAll('text')].filter((t) => { const r = t.getBoundingClientRect(); return r.width && (r.left < box.left - 1 || r.right > box.right + 1 || r.top < box.top - 1 || r.bottom > box.bottom + 1); }).map((t) => t.textContent);
        // At every moment one look of a caption is whole, so the picture never goes blank.
        const caps = [...svgE.children].filter((g) => g.classList.contains('fr') && g.firstElementChild?.tagName === 'rect'), blank = [];
        for (let k = 0; k < 200 && caps.length; k++) { anims.forEach((a) => { a.currentTime = T * k / 200; }); if (!caps.some((c) => getComputedStyle(c).opacity > .99)) blank.push(k); }
        return { lost, outside, blank, moves: svgE.querySelectorAll('.pk').length };
      });
      assert.deepEqual([got.lost, got.outside, got.blank], [[], [], []], name);
      assert.ok(got.moves > 0, `${name}: dots move`);
      await p.close();
    }
  } finally { await b.close(); }
});

test('with reduced motion the 3D picture rests on the still', { skip }, async () => {
  const to = join(out, 'rest'); run('export.mjs', [specs['48-cloud-move'], to, '--view', '3d', '--profile', 'document', '--animated']);
  const b = await launch(), p = await b.newPage({ viewport: { width: 700, height: 900 }, reducedMotion: 'reduce' });
  try {
    const look = async (f) => { await p.goto(pathToFileURL(join(to, f)).href);
      return p.evaluate(() => { const on = (e) => { for (let q = e; q?.nodeType === 1; q = q.parentNode) if (getComputedStyle(q).opacity === '0') return false; return !e.closest('defs'); };
        return { runs: document.getAnimations().length, dots: [...document.querySelectorAll('.pk,.chip')].filter(on).length, nodes: [...document.querySelectorAll('.node')].filter(on).map((e) => `${e.dataset.id} ${e.dataset.state}`), texts: [...document.querySelectorAll('text')].filter(on).map((t) => t.textContent).sort().join('|').length }; }); };
    const a = await look('diagram-animated.svg'), s = await look('diagram.svg');
    assert.deepEqual([a.runs, a.dots, a.nodes], [0, 0, s.nodes]);
  } finally { await b.close(); }
});

test('the animated SVGs in examples/ are what the specs give now, and the gallery shows the 3D ones first', () => {
  const to = join(out, 'again'), made = ['01-monolith-to-services', '04-smart-city-agent', '05-refund-process-flow', '07-checkout-sequence', '14-deployment-regions', '16-mind-map', '46-calm-history', '48-cloud-move'];
  made.forEach((d) => mkdirSync(join(to, d), { recursive: true }));
  const files = run('svgs-all.mjs', [to]).trim().split('\n');
  assert.equal(files.length, 9);
  const text = (f) => readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
  for (const f of files) assert.equal(text(f), text(f.replace(to, join(root, 'examples'))), `${f}: run node scripts/svgs-all.mjs`);
  const html = readFileSync(join(root, 'docs/gallery.html'), 'utf8'), first = html.slice(html.indexOf('<h2>'), html.indexOf('<h2>', html.indexOf('<h2>') + 4));
  assert.match(first, /In 3D <small>\(4\)/);
  assert.deepEqual([...html.matchAll(/<img src="\.\.\/examples\/([^/]+)\/animation-3d\.svg"/g)].map((m) => m[1]), ['04-smart-city-agent', '14-deployment-regions', '46-calm-history', '48-cloud-move']);
});
