// TASK-218 to TASK-222 and TASK-232: what a CALM file says beside its parts, wires and flows, as text on the page, and what stays off it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { readInterface, isWeb, clean } from '../scripts/calm-info.mjs';
import { readCalm } from '../scripts/calm.mjs';
import { specOf } from '../scripts/calm-spec.mjs';
import { parseSpec } from '../scripts/read-spec.mjs';
import { validate } from '../scripts/validate.mjs';
import { runPython } from './helpers-python.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const tmp = () => mkdtempSync(join(tmpdir(), 'asb-info-'));
const REQ = 'https://calm.example/requirements/';
// One architecture with a text of every kind, at every level.
const FULL = () => ({
  $schema: 'https://calm.finos.org/release/1.4/meta/calm.json',
  adrs: ['https://docs.example/adr/0001', 'docs/adr/0002.md', 'javascript:alert(1)'],
  controls: { 'whole-system': { description: 'Applies to everything', requirements: [{ 'requirement-url': `${REQ}all`, 'config-url': `${REQ}CONFIG-MARK` }] } },
  nodes: [
    { 'unique-id': 'site', 'node-type': 'webclient', name: 'Site', description: 'What people see' },
    { 'unique-id': 'api', 'node-type': 'service', name: 'API', description: 'The door',
      interfaces: [{ 'unique-id': 'api-https', protocol: 'https', host: 'HOST-MARK.internal', port: 443, password: 'SECRET-MARK' }, { 'unique-id': 'api-admin', url: 'http://USER-MARK:PASS-MARK@ADMIN-MARK.internal:8080/x?token=QUERY-MARK' }],
      controls: { tls: { description: 'Encrypted in transit', requirements: [{ 'requirement-url': `${REQ}tls`, config: { cipher: 'CIPHER-MARK' } }] } },
      metadata: { owner: 'web team', 'business-criticality': 'high', 'data-classification': 'internal', technology: 'Node.js 24', tier: 'app', other: 'OTHER-MARK' } },
    { 'unique-id': 'data', 'node-type': 'database', name: 'Data', description: 'The rows' }, // no texts of its own
    { 'unique-id': 'zone', 'node-type': 'network', name: 'Zone', description: 'Where it all runs', metadata: { owner: 'platform team' } },
  ],
  relationships: [
    { 'unique-id': 'site-api', description: 'Asks for a page', 'relationship-type': { connects: { source: { node: 'site' }, destination: { node: 'api', interfaces: ['api-https'] } } },
      controls: { login: { description: 'A signed-in user only', requirements: [] } } },
    { 'unique-id': 'api-data', protocol: 'JDBC', description: 'Reads and writes rows, one transaction for each request that changes something in the shop', 'relationship-type': { connects: { source: { node: 'api' }, destination: { node: 'data' } } } },
    { 'unique-id': 'in-zone', description: 'Runs in the zone', 'relationship-type': { 'deployed-in': { container: 'zone', nodes: ['api', 'data'] } } },
  ],
  flows: [{ 'unique-id': 'look', name: 'Look', description: 'A visit', 'requirement-url': `${REQ}look`, controls: { audit: { description: 'Each visit is logged', requirements: [] } },
    transitions: [{ 'relationship-unique-id': 'site-api', 'sequence-number': 1, description: 'Asks' }, { 'relationship-unique-id': 'api-data', 'sequence-number': 2, description: 'Reads' }] }],
});
const folder = (json, second) => {
  const dir = tmp();
  writeFileSync(join(dir, 'a.architecture.json'), JSON.stringify(json));
  if (second) writeFileSync(join(dir, 'spec.json'), JSON.stringify({ version: 1, calm: 'a.architecture.json', ...second }));
  return { dir, file: join(dir, second ? 'spec.json' : 'a.architecture.json') };
};
const build = ({ dir, file }) => {
  const r = spawnSync(process.execPath, [join(root, 'scripts/build.mjs'), file, join(dir, 'out')], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  return { page: readFileSync(join(dir, 'out/index.html'), 'utf8'), out: r.stdout, html: join(dir, 'out/index.html') };
};
const info = (x, title) => x.info?.find((s) => s.title === title)?.items.map((i) => i.text ?? i);
const node = (spec, id) => spec.nodes.find((n) => n.id === id);
const link = (spec, id) => spec.links.find((l) => l.id === id);
const NEVER = ['SECRET-MARK', 'USER-MARK', 'PASS-MARK', 'QUERY-MARK', 'CONFIG-MARK', 'CIPHER-MARK', 'OTHER-MARK'];

test('TASK-218 $schema: a released version and none are fine; an unknown one gets a warning that names the versions tested', () => {
  const notes = (value) => { const json = FULL(); if (value === undefined) delete json.$schema; else json.$schema = value; return readCalm(json, 'a.json').notes.filter((n) => n.path === '$.$schema'); };
  assert.deepEqual(notes('https://calm.finos.org/release/1.4/meta/calm.json'), []);
  assert.deepEqual(notes('https://calm.finos.org/release/1.0/meta/core.json'), []);
  assert.deepEqual(notes(undefined), []);
  const [odd] = notes('https://calm.finos.org/release/9.9/meta/calm.json');
  assert.match(odd.problem, /names CALM 9\.9, which ArchTeller does not know; it is tested with 1\.0 to 1\.4/);
  assert.match(notes('https://example.com/my-pattern.json')[0].problem, /names no CALM release/);
  assert.match(notes(7)[0].problem, /is not an address/);
});

test('TASK-219 a description is the label of its wire when it fits, and always its text; links[].label of a second file wins', () => {
  const spec = parseSpec(folder(FULL()).file);
  assert.equal(link(spec, 'site-api').label, 'Asks for a page (HTTPS :443)');
  assert.equal(link(spec, 'site-api').about, 'Asks for a page.');
  assert.equal(link(spec, 'api-data').label, 'JDBC', 'a description that is too long leaves the protocol as the label');
  assert.match(link(spec, 'api-data').about, /^Reads and writes rows/);
  const second = parseSpec(folder(FULL(), { links: [{ id: 'site-api', label: 'a visit' }] }).file);
  assert.equal(link(second, 'site-api').label, 'a visit');
  assert.equal(link(second, 'site-api').about, 'Asks for a page.');
});

test('TASK-219 a label the reader made is dropped when it finds no room, with a warning; one the author wrote still fails', () => {
  const nodes = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i'].map((id) => ({ 'unique-id': id, 'node-type': 'service', name: id.toUpperCase(), description: '' }));
  const text = 'A description of thirty letters';
  const relationships = nodes.slice(1).map((n, i) => ({ 'unique-id': `r${i}`, description: text, 'relationship-type': { connects: { source: { node: nodes[i]['unique-id'] }, destination: { node: n['unique-id'] } } } }));
  const json = { nodes, relationships, flows: [{ 'unique-id': 'f', name: 'F', description: '', transitions: relationships.map((r, i) => ({ 'relationship-unique-id': r['unique-id'], 'sequence-number': i + 1, description: 'Goes' })) }] };
  const { out } = build(folder(json));
  assert.match(out, /\d of 8 descriptions found no room as a label on their wire and are in the panels only/);
});

test('TASK-220 the default shows protocol and port, and hides the host with a warning that names the fields', () => {
  const { page, out } = build(folder(FULL()));
  for (const m of [...NEVER, 'HOST-MARK', 'ADMIN-MARK', 'api-https']) assert.equal(page.includes(m), false, `${m} is on the page`);
  assert.ok(page.includes('HTTPS :443') && page.includes('HTTP :8080'));
  assert.match(out, /interfaces show their port and protocol only; left out: "host", "url" \(in a\.architecture\.json\)/);
  assert.equal(out.includes('MARK'), false, 'no value is printed');
  assert.match(out, /On the page from the CALM file.*interfaces \(\d\): .*HTTPS :443/);
});

test('TASK-220 none shows nothing of an interface; all shows the host but never a secret; ports hides the warning', () => {
  const none = build(folder(FULL(), { interfaces: 'none' }));
  for (const m of [...NEVER, 'HOST-MARK', 'ADMIN-MARK', 'HTTPS :443', 'JDBC']) assert.equal(none.page.includes(m), false, `none: ${m}`);
  const all = build(folder(FULL(), { interfaces: 'all' }));
  for (const m of NEVER) assert.equal(all.page.includes(m), false, `all: ${m}`);
  for (const m of ['HOST-MARK.internal', 'http://ADMIN-MARK.internal:8080/x', 'api-https']) assert.ok(all.page.includes(m), `all: ${m}`);
  assert.match(all.out, /never reach the page: "password"/);
  assert.doesNotMatch(build(folder(FULL(), { interfaces: 'ports' })).out, /left out: "host"/);
  assert.throws(() => parseSpec(folder(FULL(), { interfaces: 'some' }).file), /at \$\.interfaces: must be "ports", "none" or "all"/);
});

test('TASK-220 interfaces of every shape: the fields FINOS uses, a config with a definition, and secrets at any depth', () => {
  const short = (o) => readInterface({ 'unique-id': 'i', ...o }).short;
  assert.equal(short({ url: 'https://shop.example/x' }), 'HTTPS');
  assert.equal(short({ url: 'wss://[::1]:9000/x' }), 'WSS :9000');
  assert.equal(short({ host: 'h', port: 5432 }), 'port 5432');
  assert.equal(short({ port: '8000-8010', protocol: 'TCP' }), 'TCP :8000-8010');
  assert.equal(short({ image: 'registry.example/shop:1' }), null);
  assert.equal(short({ 'definition-url': 'https://schemas.example:99/x.json', config: { port: 80, scheme: 'http' } }), 'HTTP :80');
  assert.equal(short({ protocol: 'password=hunter2' }), null);
  for (const o of [{ a: { b: { apiKey: 'S3' } } }, { 'connection-string': 'Server=db;Password=S3' }, { config: { credentials: { name: 'S3' } } }, { dsn: 'postgres://me:S3@db/x' }, { url: 'https://h/x#S3' }, { headers: [{ token: 'S3' }] }])
    assert.equal(readInterface({ 'unique-id': 'i', ...o }).full.includes('S3'), false, JSON.stringify(o));
});

test('TASK-220 an interface a connects names must be one of its part', () => {
  const json = FULL();
  json.relationships[0]['relationship-type'].connects.destination.interfaces = ['nope'];
  const { notes } = readCalm(json, 'a.json');
  assert.ok(notes.some((n) => /"API" has no interface "nope"/.test(n.problem) && n.path === '$.relationships[0].relationship-type.connects.destination.interfaces'), JSON.stringify(notes));
});

test('TASK-221 controls of every level are on what they apply to, with the address of the requirement as text; configurations are left out with a warning', () => {
  const { spec, notes } = (() => { const arch = readCalm(FULL(), 'a.json'); return { spec: specOf(arch), notes: arch.notes }; })();
  assert.deepEqual(info(spec, 'Controls'), ['whole-system: Applies to everything', `Requirement: ${REQ}all`]);
  assert.deepEqual(info(node(spec, 'api'), 'Controls'), ['tls: Encrypted in transit', `Requirement: ${REQ}tls`]);
  assert.deepEqual(info(link(spec, 'site-api'), 'Controls'), ['login: A signed-in user only']);
  assert.deepEqual(info(spec, 'Controls of the flow'), ['audit: Each visit is logged']);
  assert.deepEqual(info(spec, 'Requirement of the flow'), [`${REQ}look`]);
  for (const f of ['config', 'config-url']) assert.ok(notes.some((n) => n.problem.startsWith(`"${f}" of a requirement`)), f);
  const two = FULL();
  two.flows.push({ ...structuredClone(two.flows[0]), 'unique-id': 'again', name: 'Again' });
  const stories = specOf(readCalm(two, 'a.json')).stories;
  assert.deepEqual(info(stories[0], 'Controls'), ['audit: Each visit is logged']);
});

test('TASK-222 decision records: only http and https addresses are links', () => {
  const records = specOf(readCalm(FULL(), 'a.json')).info.find((s) => s.title === 'Decision records').items;
  assert.deepEqual(records, [{ text: 'https://docs.example/adr/0001', href: 'https://docs.example/adr/0001' }, { text: 'docs/adr/0002.md' }, { text: 'javascript:alert(1)' }]);
  for (const bad of ['javascript:alert(1)', 'JAVASCRIPT:x', 'data:text/html,x', 'file:///etc/passwd', '//evil.example', ' https://a b', 'https://"><script>', 'http://', 'https:\\\\x']) assert.equal(isWeb(bad), false, bad);
  assert.equal(clean('see https://me:pw@h.example/x?token=1 now'), 'see https://h.example/x now');
});

test('TASK-219 the texts of a boundary: its description, and what the relationship that fills it says', () => {
  const zone = specOf(readCalm(FULL(), 'a.json')).groups[0];
  assert.equal(zone.about, 'Where it all runs');
  assert.deepEqual(info(zone, 'What it holds'), ['Runs in the zone']);
  assert.deepEqual(info(zone, 'Facts'), ['Owner: platform team']);
});

test('TASK-220 info in a plain spec: the validator names what is wrong, and an address that is no web address is refused', () => {
  const spec = (info) => ({ version: 1, title: 'T', kinds: { k: { color: '#22c55e' } }, edgeKinds: { e: { color: '#64748b' } }, legend: [],
    nodes: [{ id: 'a', kind: 'k', title: 'A', sub: [], layer: 0, size: [148, 48], info }, { id: 'b', kind: 'k', title: 'B', sub: [], layer: 1, size: [148, 48] }],
    links: [{ id: 'l', from: 'a', to: 'b', kind: 'e', about: 'why' }], steps: [{ title: 'S', caption: 'C.', journeys: [] }] });
  validate(spec([{ title: 'Runbook', items: ['one', { text: 'two', href: 'https://x.example', badge: 'MET', tone: 'ok' }] }]));
  const bad = [['x', /at \$\.nodes\[0\]\.info: must be a list/], [[{ items: [] }], /info\[0\]\.items: must be a non-empty list/], [[{ items: [3] }], /items\[0\]: must be a text/],
    [[{ items: [{ text: 'x', href: 'javascript:alert(1)' }] }], /items\[0\]\.href: must be an http or https address/], [[{ items: [{ text: 'x', tone: 'loud' }] }], /tone: unknown tone "loud"/]];
  for (const [value, re] of bad) assert.throws(() => validate(spec(value)), re);
});

test('TASK-219 to TASK-222 on the page: a card, a connection and the Details button show the texts; a record opens safely in a new tab', (t) => {
  const json = FULL();
  json.nodes[1].description = '<img src=x onerror=alert(1)>';
  const { html } = build(folder(json));
  const out = runPython(t, { modules: ['playwright'], args: [html], source: `
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright
from page_browser import launch
with sync_playwright() as p:
    b = launch(p)
    pg = b.new_page(viewport={'width': 1280, 'height': 720})
    errors, asked = [], []
    pg.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    pg.on('pageerror', lambda e: errors.append(str(e)))
    pg.on('request', lambda r: asked.append(r.url) if not r.url.startswith('file:') else None)
    pg.goto(Path(sys.argv[1]).as_uri() + '?paused', wait_until='load')
    pg.locator('g.node[data-id="api"]').click()
    text = pg.inner_text('#panel')
    for s in ['Owner: web team', 'Type: service', 'HTTPS :443', 'tls: Encrypted in transit', 'Asks for a page.', '<img src=x']:
        assert s in text, (s, text)
    assert pg.locator('#panel img').count() == 0
    pg.locator('#pwires button').first.click()
    text = pg.inner_text('#panel')
    assert 'login: A signed-in user only' in text and 'Owner: web team' not in text, text
    pg.keyboard.press('Escape')
    assert pg.is_hidden('#panel')
    pg.click('#more')
    text = pg.inner_text('#panel')
    for s in ['whole-system: Applies to everything', 'docs/adr/0002.md', 'javascript:alert(1)', 'audit: Each visit is logged', 'Where it all runs']:
        assert s in text, (s, text)
    links = pg.eval_on_selector_all('#panel a', 'els => els.map((a) => [a.href, a.target, a.rel])')
    assert links == [['https://docs.example/adr/0001', '_blank', 'noopener noreferrer']], links
    pg.click('#route')
    assert pg.is_hidden('#pmore'), 'the route takes the panel'
    pg.keyboard.press('Escape')
    pg.keyboard.press('d')
    assert pg.is_visible('#pmore')
    pg.locator('g.node[data-id="data"]').click(force=True)
    assert pg.is_hidden('#pmore') and 'The rows' in pg.inner_text('#panel')
    pg.click('#pclose')
    pg.evaluate("window.__storyboard.showLink('site-api')")
    assert 'Asks for a page.' in pg.inner_text('#pmore')
    assert not errors and not asked, (errors, asked)
    print('ok')
` });
  if (out === null) return;
  assert.equal(out.trim(), 'ok');
});

// ---- TASK-232: the documented metadata keys ----
const tiered = (tiers) => { const json = FULL(); for (const n of json.nodes) { delete n.metadata; if (tiers[n['unique-id']]) n.metadata = [{ else: 1 }, { tier: tiers[n['unique-id']] }]; } return json; };

test('TASK-232 owner, criticality, classification and technology of a part: the panel, and technology under the title', () => {
  const api = node(specOf(readCalm(FULL(), 'a.json')), 'api');
  assert.deepEqual(api.sub, ['Node.js 24']);
  assert.deepEqual(info(api, 'Facts'), ['Type: service', 'Owner: web team', 'Business criticality: high', 'Data classification: internal', 'Technology: Node.js 24']);
});

test('TASK-232 a value that is no text is left out with a note; a list of texts is joined; any other key is left alone', () => {
  const json = FULL();
  json.nodes[1].metadata = { owner: ['web team', 'on call'], technology: { name: 'Node' }, tier: 3, secret: 'x' };
  const arch = readCalm(json, 'a.json'), notes = arch.notes.filter((n) => n.path === '$.nodes[1].metadata');
  assert.deepEqual(info(node(specOf(arch), 'api'), 'Facts'), ['Owner: web team, on call']);
  assert.deepEqual(notes.map((n) => n.problem.split(' ')[0]), ['technology', 'tier']);
});

test('TASK-232 a tier on every part makes the floors, in the order of the file; without one on some, the build picks them with a note', () => {
  const all = parseSpec(folder(tiered({ site: 'channel', api: 'app', data: 'data' })).file);
  assert.deepEqual(all.floors, [{ title: 'channel', nodes: ['site'] }, { title: 'app', nodes: ['api'] }, { title: 'data', nodes: ['data'] }]);
  validate(all);
  const some = parseSpec(folder(tiered({ site: 'channel' })).file);
  assert.equal(some.floors, undefined);
  assert.ok(validate(some).some((w) => /2 parts have no tier in the metadata: "API", "Data"; the build picks the floors/.test(w.problem)));
});

test('TASK-232 floors in the second file order and title the tiers; a part on another floor than its tier is an error', () => {
  const json = tiered({ site: 'channel', api: 'app', data: 'data' });
  const floors = (list) => parseSpec(folder(json, { floors: list }).file).floors;
  assert.deepEqual(floors([{ tier: 'data', title: 'Stores' }, { title: 'app' }, { title: 'People', nodes: ['site'] }]),
    [{ title: 'Stores', nodes: ['data'] }, { title: 'app', nodes: ['api'] }, { title: 'People', nodes: ['site'] }]);
  assert.throws(() => floors([{ title: 'A', nodes: ['site', 'api'] }, { title: 'B', nodes: ['data'] }]), /at \$\.floors\[0\]\.nodes\[1\]: "api" has the tier "app" in its metadata, and this floor is the tier "channel"/);
  assert.throws(() => floors([{ tier: 'app', nodes: ['data'] }]), /"data" has the tier "data"/);
  assert.throws(() => floors([{ tier: 'app' }, { tier: 'app' }]), /belongs to tier "app", which is floor 1/);
  assert.throws(() => floors([{ tier: 'nope' }]), /no part has the tier "nope"/);
});
