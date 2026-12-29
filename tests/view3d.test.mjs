// TASK-185, TASK-210: the 3D diagram, a scene of its own with solid parts, on layered and deployment pages (spec "features": ["3d"], or build --features 3d). Plain node
// tests build the pages; the page checks run in one browser through Python: Chrome by default, or the engine named by
// VIEW3D_BROWSER (chrome, firefox, webkit). VIEW3D_BROWSER_PATH names an engine executable of another Playwright build.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runPython } from './helpers-python.mjs';
import { solidOf } from '../scripts/scene3d.mjs';
import { validate } from '../scripts/validate.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const BUILD = join(root, 'scripts/build.mjs');
const example = (name) => JSON.parse(readFileSync(join(root, 'examples', name, 'spec.json'), 'utf8'));
const tmp = (name) => mkdtempSync(join(tmpdir(), `asb-185-${name}-`));
// Builds an example from its own folder, so a spec with calm finds its CALM file beside it.
const buildExample = (name, flags = []) => { const out = tmp('page'), r = spawnSync(process.execPath, [BUILD, join(root, 'examples', name, 'spec.json'), out, ...flags], { encoding: 'utf8' }); assert.equal(r.status, 0, r.stderr + r.stdout); return { out, html: readFileSync(join(out, 'index.html'), 'utf8') }; };
const pageOf = (name) => join(buildExample(name, ['--features', '3d']).out, 'index.html');
// Layered (the default) and deployment examples: the diagrams that have a 3D scene.
const LAYERED_OR_DEPLOYMENT = readdirSync(join(root, 'examples')).filter((d) => {
  const s = example(d);
  return s.diagram === undefined || s.diagram === 'layered' || s.diagram === 'deployment';
});

test('TASK-185 the feature is inlined only for "3d", and the page grows by at most 32 KB', () => {
  const plain = buildExample('01-monolith-to-services').html;
  const featured = buildExample('01-monolith-to-services', ['--features', '3d']).html;
  for (const word of ['view3d', 'L3-', '3D view', '"scene"', 'speechSynthesis']) assert.ok(!plain.includes(word), `plain page has ${word}`);
  assert.ok(featured.includes('L3-') && featured.includes('3D view') && featured.includes('"scene"'), 'the 3D page carries its scene and button');
  assert.ok(!featured.includes('speechSynthesis'), '3d alone adds no voice code');
  // A Windows checkout with core.autocrlf=true has CRLF sources: normalise to LF, so the measure is the same everywhere.
  const lf = (html) => html.replace(/\r\n/g, '\n');
  const growth = Buffer.byteLength(lf(featured)) - Buffer.byteLength(lf(plain));
  assert.ok(growth > 0 && growth <= 32 * 1024, `page grew by ${growth} bytes`);
});

test('TASK-185 every layered and deployment example builds with --features 3d', () => {
  for (const name of LAYERED_OR_DEPLOYMENT) buildExample(name, ['--features', '3d']);
});

const dataOf = (html) => { const s = html.indexOf('const DATA=') + 11; return JSON.parse(html.slice(s, html.indexOf(';\n', s))); };

test('TASK-210 the scene is a stack: the flow goes down through at least three floors, a floor holds six parts at most, and parts and boxes never share a place', () => {
  for (const name of LAYERED_OR_DEPLOYMENT) {
    const D = dataOf(buildExample(name, ['--features', '3d']).html), S = D.scene, ids = Object.keys(S.nodes), [x0, x1, depth, rise] = S.size;
    assert.equal(ids.length, D.nodes.length, name);
    assert.ok(S.floors.length >= (ids.length > 4 ? 3 : 2) && S.floors.length <= 8, `${name}: ${S.floors.length} floors`);
    assert.ok(rise > 100 && x1 > x0 && depth > 56, name);
    for (const r of S.floors.keys()) {
      const row = ids.filter((id) => S.nodes[id][0] === r).sort((a, b) => S.nodes[a][1] - S.nodes[b][1]);
      assert.ok(row.length >= 1 && row.length <= 6, `${name}: ${row.length} parts on floor ${r}`);
      row.slice(1).forEach((id, i) => assert.ok(S.nodes[id][1] - S.nodes[row[i]][1] >= 80, `${name}: ${row[i]} and ${id} stand too close`));
      for (const g of D.groups) {
        const own = row.filter((id) => g.members.includes(id)), box = (S.groups[g.id] || []).find((t) => t[0] === r);
        assert.equal(Boolean(box), own.length > 0, `${name}: ${g.id} has a box on each floor where it has parts, and only there (${r})`);
        if (box) for (const id of row) { const [, x, y, w] = S.nodes[id], within = x + w > box[1] && x < box[1] + box[3]; assert.equal(within, own.includes(id), `${name}: ${id} and the box ${g.id}`); if (within) assert.ok(x > box[1] && x + w < box[1] + box[3] && y > box[2] && y + w < box[2] + box[4], `${name}: ${id} stands in ${g.id}`); }
      }
    }
    assert.deepEqual(Object.keys(S.wires).sort(), D.edges.map((e) => e.id).sort(), name);
  }
});

test('TASK-210 the stack goes down with the flow, and is narrower than the flat diagram is long', () => {
  let down = 0, up = 0, narrow = 0;
  for (const name of LAYERED_OR_DEPLOYMENT) {
    const D = dataOf(buildExample(name, ['--features', '3d']).html);
    for (const e of D.edges) { const d = D.scene.nodes[e.b][0] - D.scene.nodes[e.a][0]; if (d > 0) down++; if (d < 0) up++; }
    if (D.scene.size[1] - D.scene.size[0] < Math.max(D.view[2], D.view[3])) narrow++;
  }
  assert.ok(down > 8 * up, `${down} wires go down, ${up} up`);
  assert.ok(narrow >= LAYERED_OR_DEPLOYMENT.length * .9, `${narrow} of ${LAYERED_OR_DEPLOYMENT.length}`);
});

test('TASK-210 floors: the spec can name them; every part stands on one, and a wrong list is refused with a fix', () => {
  const spec = example('04-smart-city-agent'), S = dataOf(buildExample('04-smart-city-agent').html).scene;
  assert.deepEqual(S.floors.map((f) => f.title), spec.floors.map((f) => f.title));
  spec.floors.forEach((f, r) => f.nodes.forEach((id) => assert.equal(S.nodes[id][0], r, id)));
  const bad = (change, re) => { const s = example('04-smart-city-agent'); change(s); assert.throws(() => validate(s), re); };
  bad((s) => s.floors[0].nodes.push('nobody'), /\$\.floors\[0\]\.nodes\[4\]: unknown node "nobody"\. Fix: /);
  bad((s) => s.floors[1].nodes.push('web'), /"web" already stands on the floor "Channels"\. Fix: /);
  bad((s) => s.floors[0].nodes.pop(), /\$\.floors: no floor holds "deadline"\. Fix: /);
  bad((s) => { s.floors[2].title = ' '; }, /\$\.floors\[2\]\.title: must be a text\. Fix: /);
  bad((s) => { s.floors = {}; }, /\$\.floors: must be a list of 1 to 8 floors\. Fix: /);
});

test('TASK-210 each kind of part is a solid of its own: the shape says which, then the icon', () => {
  for (const [shape, icon, want] of [['database', 'robot', 'database'], ['queue', undefined, 'queue'], [undefined, 'server', 'server'], [undefined, 'user', 'person'], [undefined, 'globe', 'device'], [undefined, 'robot', 'robot'], [undefined, 'gear', 'crate'], ['card', undefined, 'crate'], [undefined, undefined, 'crate']]) {
    assert.equal(solidOf(shape, icon), want, `${shape} ${icon}`);
  }
});

// Python helpers shared by the page checks: the engine from VIEW3D_BROWSER, each page opened at 1280 x 720.
const PRE = `
import os, sys
from pathlib import Path
from playwright.sync_api import sync_playwright
import page_browser

ENGINE = os.environ.get('VIEW3D_BROWSER', 'chrome')

def open_page(pw, page_path, query=''):
    b = page_browser.launch_engine(pw, ENGINE)
    p = b.new_page(viewport={'width': 1280, 'height': 720})
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    p.goto(Path(page_path).resolve().as_uri() + query)
    p.wait_for_function('window.__storyboard !== undefined')
    return b, p, errors

def frame(p):
    p.evaluate('new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))')

def settle(p):
    p.wait_for_timeout(1300)
    frame(p)
`;

// Every layered and deployment page at each of its steps: nothing flat is drawn, the parts, signs, badges and notes stay inside the
// picture, no sign is covered by a part, a sign or a wire, signs stand upright, and each arrow of a shown wire can be seen.
const GEOMETRY_PY = PRE + `
CHECK = r"""(() => {
const seen = (g) => g.style.display !== 'none' && +getComputedStyle(g).opacity > 0.3, bad = [];
for (const id of ['L-groups', 'L-edges', 'L-nodes']) if (document.getElementById(id)) bad.push('the flat layer ' + id + ' is in the page');
const v = document.querySelector('#svg').getScreenCTM().inverse(), box = window.__storyboard.view3dBox();
const inPicture = (e) => { const r = e.getBoundingClientRect(); return [[r.left, r.top], [r.right, r.bottom]].every(([x, y]) => { const q = new DOMPoint(x, y).matrixTransform(v); return q.x >= box[0] - 1 && q.x <= box[0] + box[2] + 1 && q.y >= box[1] - 1 && q.y <= box[1] + box[3] + 1; }); };
const nodes = [...document.querySelectorAll('#L3-nodes .node')].filter(seen);
for (const e of [...nodes, ...[...document.querySelectorAll('#L-badges .bdg,#L-chips .chip')].filter(seen)]) if (!inPicture(e)) bad.push('outside the picture: ' + (e.dataset.id || e.textContent));
const stage = document.querySelector('#stage').getBoundingClientRect();
const top = (x, y) => (x < stage.left || y < stage.top || x > stage.right || y > stage.bottom ? null : document.elementFromPoint(x, y));
for (const g of nodes) {
  const c = g.querySelector('.sign .card'), m = c.getScreenCTM(), r = c.getBoundingClientRect();
  if (Math.abs(m.b) > 1e-6 || Math.abs(m.c) > 1e-6) bad.push('the sign of ' + g.dataset.id + ' is slanted');
  for (const k of [0.15, 0.5, 0.85]) for (const j of [0.3, 0.7]) { const e = top(r.left + r.width * k, r.top + r.height * j); if (e && e.closest('.node') !== g) bad.push('the sign of ' + g.dataset.id + ' is covered by ' + (e.closest('.node')?.dataset.id || e.className.baseVal)); }
}
for (const e of document.querySelectorAll('#L3-edges .edge')) {
  const path = e.querySelector('path');
  if (!seen(e) || !path.hasAttribute('marker-end')) continue;
  const p = path.getPointAtLength(path.getTotalLength() - 6), q = new DOMPoint(p.x, p.y).matrixTransform(path.getScreenCTM()), hit = top(q.x, q.y), n = hit && hit.closest('.node');
  const ed = DATA.edges.find((x) => x.id === e.dataset.link);
  if (n && n.dataset.id !== ed.b) bad.push('the arrow of ' + ed.id + ' is hidden by ' + n.dataset.id);
}
return [...new Set(bad)];
})()"""
def run(pw, page_path, query):
    b, p, errors = open_page(pw, page_path, '?paused' + query)
    assert p.evaluate('window.__storyboard.view3d()') is True
    found = []
    for i in range(p.evaluate('window.__storyboard.total()')):
        p.evaluate('window.__storyboard.go(%d)' % i)
        frame(p)
        found += [x for x in p.evaluate(CHECK) if x not in found]
    b.close()
    return found + errors
with sync_playwright() as pw:
    bad = {page: run(pw, page, '') + ['spread: ' + x for x in run(pw, page, '&spread')] for page in sys.argv[1:]}
for k, page in enumerate(sys.argv[1:]):
    for line in bad[page]: print('BAD %d %s' % (k, line))
print('ok ' + ENGINE)
`;

test('TASK-210, TASK-213 scene: on every layered and deployment example, compact and spread, nothing leaves the picture, every sign can be read, and every arrow can be seen', (t) => {
  const out = runPython(t, { modules: ['playwright'], source: GEOMETRY_PY, args: LAYERED_OR_DEPLOYMENT.map((name) => pageOf(name)) });
  if (out === null) return;
  const bad = out.split(/\r?\n/).filter((l) => l.startsWith('BAD ')).map((l) => l.replace(/^BAD (\d+)/, (_, k) => LAYERED_OR_DEPLOYMENT[+k]));
  assert.deepEqual(bad, []);
  assert.match(out, /^ok /m);
});

// Restore, time and play state, focus and errors. The flat SVG is compared as text.
const RESTORE_PY = PRE + `
FLAT = "document.querySelector('#svg').outerHTML"
with sync_playwright() as pw:
    b, p, errors = open_page(pw, sys.argv[1], '?paused&t=5.2&step=2&view=2d')
    frame(p)
    p.focus('#next')
    before = p.evaluate(FLAT)
    clk = p.evaluate('document.querySelector("#clk").textContent')
    p.keyboard.press('3')
    p.wait_for_function('window.__storyboard.view3d() === true')
    assert p.get_attribute('#view3d', 'aria-pressed') == 'true'
    assert p.evaluate('document.querySelector("#clk").textContent') == clk, 'the time moved on 3D'
    assert p.evaluate('window.__storyboard.step()') == 2, 'the step changed on 3D'
    p.keyboard.press('3')
    p.wait_for_function('window.__storyboard.view3d() === false')
    after = p.evaluate(FLAT)
    assert before == after, 'the flat SVG changed after 3D on and off'
    assert p.evaluate('document.activeElement.id') == 'next', 'focus moved'
    assert not errors, errors
    b.close()
    print('ok ' + ENGINE)
`;

test('TASK-185 restore: 3D on and off gives back the flat SVG, keeps the time, the step and the focus, and logs no error', (t) => {
  const r = runPython(t, { modules: ['playwright'], source: RESTORE_PY, args: [pageOf('04-smart-city-agent')] });
  if (r === null) return;
  assert.match(r, /^ok /m);
});

// Playing stays playing across the switch, and the clock keeps running.
// Probe helpers for the play check: one "diag" line per view, printed on success and carried in the failure message.
const PROBE_PY = `
diag = []
STATE_JS = """() => { const m = document.getAnimations().find((a) => a.effect && a.effect.target && a.effect.target.id === 'clock');
  return { clk: document.querySelector('#clk').textContent, step: window.__storyboard.step(), t: m ? Math.round(m.currentTime) : null,
    ps: m ? m.playState : null, pending: m ? m.pending : null }; }"""
RAF_JS = """() => new Promise((res) => { let n = 0, last = null, gap = 0; const t0 = performance.now();
  const f = (now) => { n++; if (last !== null) gap = Math.max(gap, now - last); last = now;
    if (now - t0 < 3000) requestAnimationFrame(f); else res({ n: n, gap: Math.round(gap) }); };
  requestAnimationFrame(f); })"""
def probe(p, name):
    s0 = p.evaluate(STATE_JS)
    raf = p.evaluate(RAF_JS)
    s1 = p.evaluate(STATE_JS)
    line = ('%s: rAF %d in 3 s, longest gap %d ms; clk %s -> %s; step %s -> %s; master t %s -> %s, playState %s -> %s, pending %s -> %s'
            % (name, raf['n'], raf['gap'], s0['clk'], s1['clk'], s0['step'], s1['step'], s0['t'], s1['t'],
               s0['ps'], s1['ps'], s0['pending'], s1['pending']))
    print('diag ' + line)
    diag.append(line)
    return s1
def must_move(p, name, s1):
    try:
        p.wait_for_function("""(a) => {
            const c = parseFloat(document.querySelector('#clk').textContent);
            return window.__storyboard.step() !== a[0] || c > a[1]; }""", arg=[s1['step'], float(s1['clk'].split()[0])], timeout=15000)
    except Exception:
        raise AssertionError(name + ': the clock did not move on within 15 s\\n' + '\\n'.join(diag))
    assert p.evaluate('window.__storyboard.playing()') is True, name + ': playing stopped'
`;

const PLAY_PY = PRE + PROBE_PY + `
with sync_playwright() as pw:
    b, p, errors = open_page(pw, sys.argv[1], '?step=2&view=2d')
    # Each view is probed the same way: frames drawn in 3 s, the longest gap, and the clock and master animation at both ends.
    # The clock text is written once per drawn frame, so a fixed wait can span no frame on a slow machine; instead the clock is
    # waited for (15 s): later in the same step, or another step reached. A clock that really stopped times out and fails.
    assert p.evaluate('window.__storyboard.playing()') is True, 'playing stopped in the flat view'
    s1 = probe(p, 'flat')
    must_move(p, 'flat', s1)
    p.keyboard.press('3')
    p.wait_for_function('window.__storyboard.view3d() === true')
    assert p.evaluate('window.__storyboard.playing()') is True, 'playing stopped on 3D'
    s1 = probe(p, '3d')
    must_move(p, '3d', s1)
    assert p.evaluate('window.__storyboard.view3d()') is True, 'the view left 3D'
    assert not errors, errors
    b.close()
    print('ok')
`;

test('TASK-185 play: a playing story stays playing in 3D and its clock keeps running', (t) => {
  const r = runPython(t, { modules: ['playwright'], source: PLAY_PY, args: [pageOf('04-smart-city-agent')] });
  if (r === null) return;
  for (const line of r.split(/\r?\n/).filter((l) => l.startsWith('diag '))) t.diagnostic(line.slice(5));
  assert.match(r, /^ok$/m);
});

// The page opens in 3D; 3 switches (not with Ctrl), ?view=2d opens the flat diagram, and the button and aria-pressed follow.
const KEYS_PY = PRE + `
with sync_playwright() as pw:
    on = 'window.__storyboard.view3d()'
    b, p, errors = open_page(pw, sys.argv[1], '?paused')
    assert p.evaluate(on) is True, 'the page did not open in 3D'
    assert p.evaluate('window.__storyboard.mode()') == 'fit', 'the scene does not open whole'
    assert p.get_attribute('#view3d', 'aria-pressed') == 'true' and p.inner_text('#view3d') == '2D view'
    p.keyboard.press('Control+3')
    assert p.evaluate(on) is True, 'Ctrl+3 switched the view'
    p.keyboard.press('3')
    assert p.evaluate(on) is False and p.get_attribute('#view3d', 'aria-pressed') == 'false' and p.inner_text('#view3d') == '3D view'
    p.click('#view3d')
    assert p.evaluate(on) is True and p.get_attribute('#view3d', 'aria-pressed') == 'true'
    b.close()
    b, p, errors = open_page(pw, sys.argv[1], '?view=2d')
    assert p.evaluate(on) is False, '?view=2d did not open the flat diagram'
    assert not errors, errors
    b.close()
    print('ok')
`;

test('TASK-210 keys: the page opens in 3D, 3 switches and Ctrl+3 does not, and ?view=2d opens the flat diagram', (t) => {
  const r = runPython(t, { modules: ['playwright'], source: KEYS_PY, args: [pageOf('04-smart-city-agent')] });
  if (r === null) return;
  assert.match(r, /^ok$/m);
});

// A packet runs along its wire: at the same fraction of the wire's length as its offset-distance, on screen (3 px).
const PACKET_PY = PRE + `
PK = r"""(() => {
const all = [...document.querySelectorAll('#L-packets .pk')], pk = all.find((g) => g.style.display !== 'none' && +getComputedStyle(g).opacity > 0.8);
if (!pk) return null;
const trail = document.querySelectorAll('#L-trail path')[all.indexOf(pk)], d = trail.getAttribute('d');
const onWire = [...document.querySelectorAll('#L3-edges .edge')].some((e) => { const w = e.querySelector('path'), a = w.getPointAtLength(0), b = trail.getPointAtLength(0), c = trail.getPointAtLength(trail.getTotalLength()); return Math.min(Math.hypot(a.x - b.x, a.y - b.y), Math.hypot(a.x - c.x, a.y - c.y)) < 0.5; });
const pt = trail.getPointAtLength(parseFloat(getComputedStyle(pk).offsetDistance) / 100 * trail.getTotalLength()), q = new DOMPoint(pt.x, pt.y).matrixTransform(trail.getScreenCTM()), r = pk.getBoundingClientRect();
return onWire ? Math.hypot(q.x - (r.left + r.width / 2), q.y - (r.top + r.height / 2)) : 999;
})()"""
with sync_playwright() as pw:
    b, p, errors = open_page(pw, sys.argv[1])
    worst = 0
    for i in range(p.evaluate('window.__storyboard.total()')):
        p.evaluate('window.__storyboard.go(%d)' % i)
        p.wait_for_timeout(450)
        p.evaluate('window.__storyboard.pause()')
        frame(p)
        dist = p.evaluate(PK)
        if dist is not None:
            worst = max(worst, dist)
            assert dist <= 3, 'packet %.1f px off its wire at step %d' % (dist, i + 1)
        p.evaluate('window.__storyboard.play()')
    assert not errors, errors
    b.close()
    print('ok worst %.2f' % worst)
`;

test('TASK-185 packets: in 3D a packet is on its wire, within 3 px, at each step of example 04', (t) => {
  const r = runPython(t, { modules: ['playwright'], source: PACKET_PY, args: [pageOf('04-smart-city-agent')] });
  if (r === null) return;
  assert.match(r, /^ok worst/m);
});

// Boundaries: a zoom step frames its platform; a click on a closed block opens it and a click on its title closes it; a folded
// boundary hides what is in it, and the wires end at its block. Then the flat diagram has the same boxes open and closed.
const BOX_PY = PRE + `
import json
GROUP = r"""(() => { const g = document.querySelector('#L3-groups .group[data-group="%s"]'), s = document.querySelector('#stage').getBoundingClientRect();
const r = [...g.querySelectorAll('.ftp')].map((e) => e.getBoundingClientRect()).find((x) => x.width), h = g.querySelector('.hit'), ps = h.getAttribute('d').split('Z')[0].slice(1).split('L').map((p) => p.split(' ').map(Number)), m = h.getScreenCTM(), q = new DOMPoint(ps.reduce((s, p) => s + p[0], 0) / ps.length, ps.reduce((s, p) => s + p[1], 0) / ps.length).matrixTransform(m);
return { shut: g.classList.contains('shut3'), inside: r.left >= s.left - 1 && r.right <= s.right + 1 && r.top >= s.top - 1 && r.bottom <= s.bottom + 1, at: [q.x, q.y], label: g.querySelector('.hit').getAttribute('aria-label') }; })()"""
with sync_playwright() as pw:
    b, p, errors = open_page(pw, sys.argv[1], '?step=1&paused')
    state = lambda gid: p.evaluate(GROUP % gid)
    for pair in sys.argv[3:]:
        i, gid = pair.split(':')
        p.evaluate('window.__storyboard.go(%d)' % int(i))
        frame(p)
        assert state(gid)['inside'], 'the platform %s is cut off at zoom step %d' % (gid, int(i) + 1)
    p.evaluate('window.__storyboard.go(0)')
    frame(p)
    assert state('system')['shut'], 'system is not one block at step 1'
    p.mouse.click(*state('system')['at']); settle(p)
    s = state('system')
    assert not s['shut'] and s['inside'], 'a click did not open system, or its platform is cut off: %r' % s
    assert s['label'].startswith('Collapse'), s['label']
    p.mouse.click(*s['at']); settle(p)
    assert state('system')['shut'], 'a click on the title did not close system'
    p.mouse.click(*state('system')['at']); settle(p)
    p.keyboard.press('3')
    frame(p)
    assert p.evaluate("document.querySelector('#L-groups .group[data-group=system]').dataset.closed") == 'false', 'the flat diagram lost the open box'
    assert not errors, errors
    b.close()

    b, p, errors = open_page(pw, sys.argv[2], '?paused&step=3')
    INSIDE = r"""(() => { const g = DATA.groups.find((x) => x.id === 'proxies'), q = (m) => document.querySelector('#L3-nodes .node[data-id="' + m + '"]');
    const wires = [...document.querySelectorAll('#L3-edges .edge')].filter((e) => e.style.display !== 'none').length;
    return { hidden: g.members.every((m) => q(m).style.display === 'none'), badges: [...document.querySelectorAll('#L-badges .bdg')].filter((e) => e.style.display !== 'none' && +getComputedStyle(e).opacity > 0.3).length, wires, ends: [...document.querySelectorAll('#L3-edges .edge path')].map((e) => e.getAttribute('d')).join() }; })()"""
    before = p.evaluate(INSIDE)
    p.mouse.click(*state('proxies')['at']); frame(p)
    folded = p.evaluate(INSIDE)
    assert folded['hidden'] and folded['badges'] < before['badges'], 'the parts or badges of a folded boundary are still shown'
    assert folded['ends'] != before['ends'], 'the wires do not end at the folded block'
    p.mouse.click(*state('proxies')['at']); frame(p)
    assert p.evaluate(INSIDE) == before, 'unfolding did not bring everything back'
    assert not errors, errors
    b.close()
    print('ok')
`;

test('TASK-210 boundaries: a zoom step frames its platform, a closed one opens and closes by click, and a folded one hides what it holds', (t) => {
  const pairs = example('41-agent-c4-levels').steps.map((s, i) => (s.zoom ? `${i}:${s.zoom}` : null)).filter(Boolean);
  assert.ok(pairs.length >= 1, 'example 41 has a zoom step');
  const r = runPython(t, { modules: ['playwright'], source: BOX_PY, args: [pageOf('41-agent-c4-levels'), pageOf('04-smart-city-agent'), ...pairs] });
  if (r === null) return;
  assert.match(r, /^ok$/m);
});

// The step's states and the card panel on the solids: changed and selected signs have their own outline, a part that is off is not
// drawn, the panel opens by click and by Enter beside the part and never covers it, and the open card stays open across a switch.
const PARTS_PY = PRE + `
with sync_playwright() as pw:
    b, p, errors = open_page(pw, sys.argv[1], '?paused')
    LOOK = r"""(() => { const all = [...document.querySelectorAll('#L3-nodes .node')], line = (g) => g && getComputedStyle(g.querySelector('.card')).stroke;
    const off = all.find((g) => g.dataset.state === 'off');
    return { changed: line(all.find((g) => g.classList.contains('changed'))), off: off ? getComputedStyle(off).opacity : null, focus: off ? off.hasAttribute('tabindex') : null }; })()"""
    looks = []
    for i in range(p.evaluate('window.__storyboard.total()')):
        p.evaluate('window.__storyboard.go(%d)' % i); frame(p)
        looks.append(p.evaluate(LOOK))
    assert any(l['changed'] for l in looks), 'no step shows a changed part'
    assert any(l['off'] is not None for l in looks) and all(l['off'] in (None, '0') and not l['focus'] for l in looks), 'a part that is off can be seen or reached: %r' % looks
    ids = p.evaluate("DATA.nodes.map((n) => n.id)")
    for cid in ids:
        r = p.evaluate("""(id) => { window.__storyboard.showCard(id); const c = document.querySelector('#L3-nodes .node[data-id="' + id + '"]').getBoundingClientRect(), s = document.querySelector('#L3-nodes .node[data-id="' + id + '"] .card').getBoundingClientRect(), a = document.querySelector('#panel').getBoundingClientRect(); return [window.__storyboard.card(), s.right <= a.left + 1 || s.left >= a.right - 1]; }""", cid)
        assert r[0] == cid and r[1], 'the panel of %s did not open beside it' % cid
    p.keyboard.press('3'); frame(p)
    assert p.evaluate('window.__storyboard.card()') == cid and p.evaluate("document.querySelector('#L-nodes .node.sel').dataset.id") == cid, 'the open card was lost on the switch'
    p.keyboard.press('3'); frame(p)
    p.keyboard.press('Escape')
    assert p.evaluate("document.activeElement.closest('#L3-nodes .node')?.dataset.id") == cid, 'focus did not go back to the part'
    p.keyboard.press('Enter')
    assert p.evaluate('window.__storyboard.card()') == cid, 'Enter on a part did not open its card'
    assert not errors, errors
    b.close()
    print('ok')
`;

test('TASK-210 parts: states, focus and the card panel work on the solids, and the open card survives a switch', (t) => {
  const r = runPython(t, { modules: ['playwright'], source: PARTS_PY, args: [pageOf('04-smart-city-agent')] });
  if (r === null) return;
  assert.match(r, /^ok$/m);
});
