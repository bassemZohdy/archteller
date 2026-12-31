// TASK-242, TASK-243: with a right-to-left language the whole diagram runs from the right, and an Arabic page speaks Arabic.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cpSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { bakedData } from '../scripts/export.mjs';
import { textWidth } from '../scripts/metrics.mjs';
import { badgeWords, pageWords } from '../scripts/words.mjs';
import { MORE_LABELS } from '../scripts/more-badges.mjs';
import { tempDir } from './helpers.mjs';
import { buildSpec, launch, root, skip, url } from './helpers-browser.mjs';

const example = (name) => JSON.parse(readFileSync(join(root, 'examples', name, 'spec.json'), 'utf8'));
const page = (dir) => readFileSync(join(dir, 'index.html'), 'utf8');
const both = (name, lang = 'ar') => [bakedData(page(buildSpec(example(name)))), bakedData(page(buildSpec({ ...example(name), lang })))];
const near = (a, b, what) => assert.ok(Math.abs(a - b) <= 0.21, `${what}: ${a} and ${b}`);

// One example of every diagram type, with frames, bars, boundaries, fields and an axis among them.
for (const name of ['04-smart-city-agent', '07-checkout-sequence', '05-refund-process-flow', '10-project-timeline', '11-shop-data-model', '12-payment-classes', '13-support-handoff', '16-mind-map', '25-org-chart-tree', '54-lost-region']) {
  test(`${name} in Arabic is the same picture, mirrored`, () => {
    const [a, b] = both(name), at = (x) => 2 * a.view[0] + a.view[2] - x;
    assert.deepEqual(b.view, a.view);
    for (const list of ['nodes', 'groups', 'frames', 'bars']) a[list].forEach((o, i) => { const m = b[list][i]; near(m.x, at(o.x + o.w), `${list} ${o.id}`); assert.deepEqual([m.y, m.w, m.h], [o.y, o.w, o.h]); });
    a.edges.forEach((e, i) => e.pts.forEach(([x, y], k) => { near(b.edges[i].pts[k][0], at(x), e.id); assert.equal(b.edges[i].pts[k][1], y); }));
    assert.deepEqual(b.nodes.map((n) => n.lines.map((l) => l.text)), a.nodes.map((n) => n.lines.map((l) => l.text)));
  });
}

test('Persian, Hebrew and Urdu turn too, with a region or without; every other language stays', () => {
  for (const lang of ['fa', 'he', 'ur', 'ar-EG']) assert.match(page(buildSpec({ ...example('01-monolith-to-services'), lang })), new RegExp(`<html lang="${lang}" dir="rtl"`));
  for (const lang of [undefined, 'en', 'de', 'arn']) { const p = page(buildSpec({ ...example('01-monolith-to-services'), lang })); assert.doesNotMatch(p, /dir="rtl"/); assert.equal(bakedData(p).rtl, undefined); }
  const own = (o) => page(buildSpec({ ...example('01-monolith-to-services'), ...o })); // dir wins over the language
  assert.doesNotMatch(own({ lang: 'ar', dir: 'ltr' }), /dir="rtl"/);
  assert.match(own({ dir: 'rtl' }), /<html lang="en" dir="rtl"/);
  assert.throws(() => own({ dir: 'right' }), /Invalid spec at \$\.dir: must be "rtl" or "ltr"/);
  assert.match(own({ dir: 'rtl' }), /&#9654; Back</); // no words for the language: the English ones, with the arrows turned
  assert.match(page(buildSpec({ ...example('01-monolith-to-services'), lang: 'fa' })), /&#9654; قبلی</);
});

test('TASK-245 the words are whole in every language: no Arabic word is left on a Hebrew page, and the headings of a CALM file are translated', () => {
  const all = pageWords('ar');
  for (const lang of ['fa', 'he', 'ur-PK']) { const own = pageWords(lang); assert.equal(own.length, all.length); assert.deepEqual(own.map((r) => r[0]), all.map((r) => r[0])); assert.ok(own.every((r) => !/[\u0001\u0002]/.test(r[1]))); }
  assert.ok(pageWords('he').every((r) => !/[\u0600-\u06ff]/.test(r[1])));
  const dir = tempDir('asb-rtl-words-');
  cpSync(join(root, 'examples/51-calm-clinic'), dir, { recursive: true });
  for (const lang of ['ar', 'fa', 'he', 'ur']) {
    writeFileSync(join(dir, 'spec.json'), JSON.stringify({ ...JSON.parse(readFileSync(join(dir, 'spec.json'), 'utf8')), lang }));
    execFileSync(process.execPath, [join(root, 'scripts/build.mjs'), join(dir, 'spec.json'), join(dir, 'out')]);
    const titles = [], walk = (o) => { if (o && typeof o === 'object') { if (Array.isArray(o.info)) titles.push(...o.info.map((s) => s.title)); Object.values(o).forEach(walk); } };
    walk(bakedData(page(join(dir, 'out'))));
    assert.ok(titles.length > 5);
    assert.deepEqual(titles.filter((x) => /[A-Za-z]/.test(x)), [], lang);
  }
});

test('TASK-245 when a moment of a CALM timeline was, and why it was decided, is said in the language of the page', () => {
  const dir = tempDir('asb-rtl-moments-'), open = { ar: 'من ', fa: 'از ', he: 'החל מ-', ur: 'آغاز ' };
  cpSync(join(root, 'examples/52-calm-branches'), dir, { recursive: true });
  const spec = JSON.parse(readFileSync(join(dir, 'spec.json'), 'utf8'));
  const captions = (lang) => {
    writeFileSync(join(dir, 'spec.json'), JSON.stringify({ ...spec, lang }));
    execFileSync(process.execPath, [join(root, 'scripts/build.mjs'), join(dir, 'spec.json'), join(dir, 'out')]);
    const data = bakedData(page(join(dir, 'out')));
    assert.deepEqual(data.legend.filter((k) => /[A-Za-z]/.test(k.label)).length, lang === 'en' ? 4 : 0, `${lang}: the key`);
    return data.steps.map((s) => s.caption);
  };
  assert.equal(captions('en')[0], 'From 2024-03-01. Every reader waits for the desk.');
  for (const [lang, from] of Object.entries(open)) {
    const said = captions(lang);
    assert.equal(said[0], `${from}\u20662024-03-01\u2069. Every reader waits for the desk.`);
    assert.equal(said[1], 'What a reader waits for.', 'the words of the author stay');
    assert.deepEqual(said.filter((c) => /^(Now|Planned|Proposed|Rejected|From|An alternative)\b|Why: /.test(c)), [], lang);
  }
});

test('no badge of another language is wider than the room the layout kept for the English one', { skip }, async () => {
  const english = { new: 'NEW', changed: 'CHANGED', unchanged: 'UNCHANGED', ghost: 'NOT YET', failed: 'FAILED', gone: 'GONE', ...MORE_LABELS };
  const browser = await launch(); // measured as drawn: letters that join are narrower than the build's estimate
  try {
    const p = await browser.newPage();
    for (const lang of ['ar', 'fa', 'he', 'ur']) {
    const words = badgeWords(lang);
    assert.deepEqual(Object.keys(words).sort(), Object.keys(english).sort());
    const wide = await p.evaluate((ws) => { const c = document.createElement('canvas').getContext('2d'); c.font = '700 12px Arial,Helvetica,sans-serif'; return ws.map((w) => c.measureText(w).width); }, Object.values(words));
    Object.keys(words).forEach((k, i) => assert.ok(wide[i] <= textWidth(english[k], 12) + 6, `${lang} ${k}: ${wide[i]} in ${textWidth(english[k], 12) + 14}`));
    }
  } finally { await browser.close(); }
});

test('in 3D the parts of a floor run from the right as well', () => {
  const [a, b] = both('48-cloud-move'), order = (d) => Object.entries(d.scene.nodes).filter(([, n]) => n[0] === 0).sort((x, y) => x[1][1] - y[1][1]).map(([id]) => id);
  assert.ok(order(a).length > 1);
  assert.deepEqual(order(b), order(a).reverse());
});

test('the exports draw the same sides, with the direction on the picture and no letter flipped', () => {
  const dir = buildSpec(example('49-arabic-clinic')), out = join(dir, 'x');
  execFileSync(process.execPath, [join(root, 'scripts/export.mjs'), join(dir, 'spec.json'), out]);
  execFileSync(process.execPath, [join(root, 'scripts/export.mjs'), join(dir, 'spec.json'), out, '--profile', 'document', '--animated']);
  for (const f of ['step-1.svg', 'diagram.svg', 'diagram-animated.svg']) {
    const svg = readFileSync(join(out, f), 'utf8');
    assert.match(svg.slice(0, 200), / direction="rtl"/, f);
    assert.doesNotMatch(svg, /scale\(-1/, f);
    assert.match(svg, /<rect class="bar" x="156"/, f); // the patient's card is 160 wide
  }
  assert.match(readFileSync(join(out, 'summary.md'), 'utf8'), /عدد خطوات القصة: 3/);
  assert.ok(readdirSync(out).length >= 6);
});

// Every text of the spec becomes Arabic, so any Latin word left on the page is one of the page's own.
const TEXT = new Set(['title', 'caption', 'label', 'about', 'text', 'watch', 'group']);
const arabic = (v, key) => (Array.isArray(v) ? v.map((x) => arabic(x, key === 'sub' || key === 'labels' ? 'title' : null))
  : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, arabic(x, k)])) : typeof v === 'string' && TEXT.has(key) ? 'نص' : v);

for (const lang of ['ar', 'fa', 'he', 'ur']) test(`a page in ${lang} has no English word of its own, and its keys, cards and panel are turned`, { skip }, async () => {
  const browser = await launch();
  try {
    for (const [name, features] of [['44-shop-stories', ['voice']], ['04-smart-city-agent', ['3d']], ['07-checkout-sequence', []], ['55-nightly-data', []]]) {
      const src = example(name), spec = { ...arabic(src), nodes: src.nodes.map((n) => ({ ...arabic(n), group: n.group })), lang, features };
      const p = await browser.newPage({ viewport: { width: 1280, height: 720 } }), errors = [];
      p.on('pageerror', (e) => errors.push(e.message));
      await p.goto(url(buildSpec(spec), '?paused'));
      const left = () => p.evaluate(() => [...document.body.querySelectorAll('*')].filter((e) => !e.closest('script,style,symbol'))
        .flatMap((e) => [e.getAttribute('title'), e.getAttribute('aria-label'), ...[...e.childNodes].filter((c) => c.nodeType === 3).map((c) => c.data)]).filter((t) => t && /[A-Za-z]{2,}/.test(t)));
      assert.deepEqual(await left(), [], name);
      await p.keyboard.press('ArrowLeft');
      assert.equal(await p.evaluate(() => __storyboard.step()), 2, `${name}: the left arrow goes on`);
      await p.keyboard.press('ArrowRight');
      assert.equal(await p.evaluate(() => __storyboard.step()), 1, `${name}: the right arrow goes back`);
      await p.keyboard.press('r');
      assert.deepEqual(await left(), [], `${name}: route`);
      await p.evaluate((id) => __storyboard.showCard(id), spec.nodes[0].id);
      assert.deepEqual(await left(), [], `${name}: card`);
      if (await p.locator('#spread').count()) { await p.locator('#spread').click(); assert.deepEqual(await left(), [], `${name}: spread`); }
      const flipped = await p.evaluate(() => [...document.querySelectorAll('#svg text')].filter((t) => { const m = t.getScreenCTM(); return m && m.a <= 0; }).length);
      assert.equal(flipped, 0, `${name}: a text is mirrored`);
      assert.deepEqual(errors, [], name);
      await p.close();
    }
  } finally { await browser.close(); }
});

test('a wide Arabic picture at natural size opens at its right side', { skip }, async () => {
  const browser = await launch();
  try {
    const p = await browser.newPage({ viewport: { width: 420, height: 800 } });
    await p.goto(url(buildSpec(example('49-arabic-clinic')), '?paused'));
    const [card, stage] = await p.evaluate(() => [document.querySelector('.node[data-id=patient] .card'), document.querySelector('#stage')].map((e) => { const r = e.getBoundingClientRect(); return [r.left, r.right]; }));
    assert.ok(card[0] >= stage[0] && card[1] <= stage[1], `${card} in ${stage}`);
  } finally { await browser.close(); }
});

test('a page inside a part speaks the language of the page above it, and the titles CALM gives point left between Arabic names', () => {
  const dir = tempDir('asb-rtl-calm-'), out = join(dir, 'out');
  cpSync(join(root, 'examples/51-calm-clinic'), dir, { recursive: true });
  const file = join(dir, 'clinic.architecture.json'), arch = JSON.parse(readFileSync(file, 'utf8')), names = { patient: 'المريض', portal: 'صفحة الحجز' };
  for (const n of arch.nodes) n.name = names[n['unique-id']] ?? n.name;
  writeFileSync(file, JSON.stringify(arch));
  writeFileSync(join(dir, 'spec.json'), JSON.stringify({ ...JSON.parse(readFileSync(join(dir, 'spec.json'), 'utf8')), lang: 'ar' }));
  execFileSync(process.execPath, [join(root, 'scripts/build.mjs'), join(dir, 'spec.json'), out]);
  const inner = readdirSync(join(out, 'details'));
  assert.ok(inner.length);
  for (const d of inner) assert.match(page(join(out, 'details', d)), /<html lang="ar" dir="rtl"/);
  const titles = bakedData(page(out)).steps.map((s) => s.title);
  assert.ok(titles.includes('\u200fالمريض \u200f←\u200f صفحة الحجز'), titles.join(' | '));
  assert.ok(titles.includes('\u200fBooking \u200f←\u200f Calendar'), titles.join(' | '));
  assert.ok(!titles.some((x) => x.includes('→')));
  assert.match(page(out), /#panel :is\([^)]*\.inf li[^)]*\)\{unicode-bidi:plaintext/, 'an English fact or date in the panel keeps its own order');
});
