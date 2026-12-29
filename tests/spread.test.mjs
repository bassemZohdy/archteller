// TASK-213: the Spread button gives the parts more room, in the flat diagram and in 3D, and takes it back. The page checks run in one
// browser through Python, as in view3d.test.mjs (VIEW3D_BROWSER names another engine).
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { root } from './helpers-browser.mjs';
import { runPython } from './helpers-python.mjs';

const SPREADS = ['layered', 'deployment', 'entity', 'class'];
const typeOf = (name) => JSON.parse(readFileSync(join(root, 'examples', name, 'spec.json'), 'utf8')).diagram ?? 'layered';
const names = readdirSync(join(root, 'examples')).filter((d) => /^\d\d-/.test(d));
const pageOf = (name, flags = []) => {
  const out = mkdtempSync(join(tmpdir(), 'asb-213-'));
  const r = spawnSync(process.execPath, [join(root, 'scripts/build.mjs'), join(root, 'examples', name, 'spec.json'), out, ...flags], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr + r.stdout);
  return join(out, 'index.html');
};

const PRE = `
import os, sys
from pathlib import Path
from playwright.sync_api import sync_playwright
import page_browser
ENGINE = os.environ.get('VIEW3D_BROWSER', 'chrome')
def open_page(b, page_path, query=''):
    p = b.new_page(viewport={'width': 1280, 'height': 720})
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.goto(Path(page_path).resolve().as_uri() + query)
    p.wait_for_function('window.__storyboard !== undefined')
    return p, errors
`;

test('TASK-213 the button is on the types whose cards may move freely, and on no other page', () => {
  const seen = new Set();
  for (const name of names) {
    const type = typeOf(name);
    if (seen.has(type)) continue;
    seen.add(type);
    assert.equal(readFileSync(pageOf(name), 'utf8').includes("id: 'spread'"), SPREADS.includes(type), `${name} (${type})`);
  }
  assert.ok(seen.size >= 8, [...seen].join());
});

// The flat diagram of every such example: more room, the same cards, no wire that leaves its card or loses its right angles, and the
// same picture, byte for byte, when the button is pressed again.
const FLAT_PY = `${PRE}
STATE = r"""(() => {
const box = (e) => { const b = e.getBBox(), m = e.getCTM(), s = document.querySelector('#svg').getCTM(), o = new DOMPoint(b.x, b.y).matrixTransform(s.inverse().multiply(m)); return [o.x, o.y, b.width, b.height]; };
return { view: DATA.view.slice(),
  nodes: Object.fromEntries(DATA.nodes.map((n) => [n.id, [n.x, n.y, n.w, n.h]])),
  drawn: Object.fromEntries([...document.querySelectorAll('#L-nodes .node')].map((g) => [g.dataset.id, g.getAttribute('transform')])),
  groups: Object.fromEntries(DATA.groups.map((g) => [g.id, { box: [g.x, g.y, g.w, g.h], members: g.members || [] }])),
  wires: DATA.edges.map((e) => ({ id: e.id, a: e.a, b: e.b, pts: e.pts, label: e.label && [e.label.x, e.label.y, e.label.w, e.label.h] })) };
})()"""
FRAME = 'new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))'
near = lambda a, b, e=0.2: abs(a - b) <= e
def straight(p, q): return near(p[0], q[0]) or near(p[1], q[1])
def check(name, was, now):
    bad = []
    v = now['view']
    if not (v[2] >= was['view'][2] * 1.3 and v[3] >= was['view'][3] * 1.3): bad.append('the picture did not grow')
    for i, n in now['nodes'].items():
        o = was['nodes'][i]
        if n[2:] != o[2:]: bad.append(i + ' changed its size')
        if now['drawn'][i] != 'translate(%s %s)' % tuple(('%g' % round(x, 4)) for x in n[:2]): bad.append(i + ' is drawn elsewhere: ' + now['drawn'][i])
        if n[0] < v[0] or n[1] < v[1] or n[0] + n[2] > v[0] + v[2] or n[1] + n[3] > v[1] + v[3]: bad.append(i + ' leaves the picture')
    ids = list(now['nodes'])
    for k, a in enumerate(ids):
        for b in ids[k + 1:]:
            A, B, P, Q = was['nodes'][a], was['nodes'][b], now['nodes'][a], now['nodes'][b]
            gap = lambda p, q: max(p[0] - q[0] - q[2], q[0] - p[0] - p[2], p[1] - q[1] - q[3], q[1] - p[1] - p[3])
            if gap(P, Q) < gap(A, B) - 0.2: bad.append(a + ' and ' + b + ' came closer')
    for g, o in now['groups'].items():
        x, y, w, h = o['box']
        for m in o['members']:
            n = now['nodes'][m]
            if n[0] < x or n[1] < y or n[0] + n[2] > x + w or n[1] + n[3] > y + h: bad.append(m + ' leaves the boundary ' + g)
    for e, o in zip(now['wires'], was['wires']):
        for card, end in ((e['a'], 0), (e['b'], -1)):
            for ax in (0, 1):
                if not near(e['pts'][end][ax] - now['nodes'][card][ax], o['pts'][end][ax] - was['nodes'][card][ax], 0.4): bad.append('the wire ' + e['id'] + ' left its place on ' + card)
        if all(straight(p, q) for p, q in zip(o['pts'], o['pts'][1:])) and not all(straight(p, q) for p, q in zip(e['pts'], e['pts'][1:])): bad.append('the wire ' + e['id'] + ' is slanted')
        if e['label']:
            x, y, w, h = e['label']
            far = lambda box, pts: min(max(max(min(p[0], q[0]) - box[0] - box[2], box[0] - max(p[0], q[0]), 0), max(min(p[1], q[1]) - box[1] - box[3], box[1] - max(p[1], q[1]), 0)) for p, q in zip(pts, pts[1:]))
            if far(e['label'], e['pts']) > far(o['label'], o['pts']) + 1: bad.append('the label of ' + e['id'] + ' lost its wire')
    return [name + ': ' + x for x in bad]
bad = []
with sync_playwright() as pw:
    b = page_browser.launch_engine(pw, ENGINE)
    for page in sys.argv[1:]:
        p, errors = open_page(b, page, '?paused&t=1&view=2d')
        p.evaluate('window.__storyboard.go(window.__storyboard.total() - 1)')
        p.evaluate(FRAME)
        was, flat = p.evaluate(STATE), p.evaluate("document.querySelector('#svg').outerHTML")
        p.click('#spread')
        p.evaluate(FRAME)
        bad += check(page, was, p.evaluate(STATE))
        p.click('#spread')
        p.evaluate(FRAME)
        if p.evaluate(STATE) != was: bad.append(page + ': the places did not come back')
        if p.evaluate("document.querySelector('#svg').outerHTML") != flat: bad.append(page + ': the picture did not come back')
        bad += [page + ': ' + e for e in errors]
        p.close()
    b.close()
for line in bad: print('BAD ' + line)
print('ok')
`;

test('TASK-213 flat: spread gives every card more room, keeps the wires on their cards, and the second press brings the same picture back', (t) => {
  const pages = names.filter((n) => SPREADS.includes(typeOf(n))).map((n) => [n, pageOf(n)]);
  let out = runPython(t, { modules: ['playwright'], source: FLAT_PY, args: pages.map((x) => x[1]) });
  if (out === null) return;
  for (const [n, page] of pages) out = out.replaceAll(page, n);
  assert.deepEqual(out.split(/\r?\n/).filter((l) => l.startsWith('BAD ')), []);
  assert.match(out, /^ok/m);
});

// Keys, address, step, clock, folds and the open card; then the same button in 3D.
const USE_PY = `${PRE}
with sync_playwright() as pw:
    b = page_browser.launch_engine(pw, ENGINE)
    p, errors = open_page(b, sys.argv[1], '?paused&t=2.4&step=3&view=2d')
    on = lambda: p.evaluate('window.__storyboard.spread()')
    state = lambda: p.evaluate("[window.__storyboard.step(), document.querySelector('#clk').textContent, window.__storyboard.playing()]")
    assert on() is False and p.get_attribute('#spread', 'aria-pressed') == 'false' and p.inner_text('#spread') == 'Spread'
    s = state()
    p.keyboard.press('Control+s')
    assert on() is False, 'Ctrl+S spreads'
    p.keyboard.press('s')
    assert on() is True and p.get_attribute('#spread', 'aria-pressed') == 'true' and p.inner_text('#spread') == 'Compact'
    assert state() == s, 'the step or the clock moved'
    flat = p.evaluate('DATA.view.slice()')
    # A fold works on the wide picture and is kept when it gets compact again.
    p.locator('#L-groups .group .hit').first.focus()
    p.keyboard.press('Enter')
    folds = "[...document.querySelectorAll('#L-nodes .node')].filter((e) => e.style.display === 'none').length"
    n = p.evaluate(folds)
    assert n > 0
    arrow = p.evaluate("(() => { const g = document.querySelector('#L-groups .group:has(.hit)'), f = g.querySelector('.fold').getBoundingClientRect(), r = g.querySelector('.box').getBoundingClientRect(); return f.left > r.left && f.right < r.right && f.top >= r.top - 1 && f.bottom <= r.bottom + 1; })()")
    assert arrow, 'the fold arrow left its boundary'
    p.keyboard.press('s')
    assert p.evaluate(folds) == n and on() is False
    # 3D: the floors and the columns move apart, and both choices are kept when the view changes.
    p.keyboard.press('3')
    small = p.evaluate('window.__storyboard.view3dBox()')
    p.click('#spread')
    big = p.evaluate('window.__storyboard.view3dBox()')
    assert p.evaluate('window.__storyboard.view3d()') is True and on() is True
    assert big[2] > small[2] * 1.1 and big[3] > small[3] * 1.1, [small, big]
    assert state() == s, 'the step or the clock moved in 3D'
    p.keyboard.press('3')
    assert on() is True and p.evaluate('DATA.view.slice()') == flat, 'the flat diagram is not spread after 3D'
    p.keyboard.press('3')
    p.keyboard.press('s')
    assert p.evaluate('window.__storyboard.view3dBox()') == small
    assert not errors, errors
    p.close()
    # The address opens it, in both views.
    for view in ('2d', '3d'):
        p, errors = open_page(b, sys.argv[1], '?paused&spread&view=' + view)
        assert p.evaluate('window.__storyboard.spread()') is True and p.evaluate('window.__storyboard.view3d()') is (view == '3d')
        got = p.evaluate('DATA.view.slice()' if view == '2d' else 'window.__storyboard.view3dBox()')
        assert got == (flat if view == '2d' else big), [view, got]
        assert not errors, errors
        p.close()
    b.close()
print('ok')
`;

test('TASK-213 use: button, key S and ?spread work in 2D and 3D and keep the step, the clock and the folds', (t) => {
  const out = runPython(t, { modules: ['playwright'], source: USE_PY, args: [pageOf('04-smart-city-agent')] });
  if (out !== null) assert.match(out, /^ok/m);
});
