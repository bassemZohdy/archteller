// TASK-216: runs FINOS's `calm validate -f junit` on every CALM architecture and timeline under examples/, then on a broken copy of the
// first one, which must fail. CI's calm job runs it: `node tests/calm-validate.mjs <report-dir>`. The tool comes through npx at the
// version below and is no dependency of the package. CALM_CLI names an installed `calm` to use in place of npx.
// Beside an architecture, <name>.pattern.json is the pattern it must keep (calm 1.78.1 reads an architecture with a decision only with one)
// and url-map.json says which files stand for the addresses in it. The tool reads other paths from the folder it runs in, so it runs there.
// Flow files and decorators have no command of their own; tests/calm-coverage.test.mjs checks them against the schema.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { calmKind } from '../scripts/calm.mjs';

const VERSION = '1.78.1';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = process.argv[2];
if (!out) { console.error('Usage: node tests/calm-validate.mjs <report-dir>'); process.exit(2); }
mkdirSync(out, { recursive: true });
const FLAG = { architecture: '--architecture', timeline: '--timeline' };

// Runs the tool on one file. ok is true only when it exits 0 and its report has no failure.
function check(file, kind, report) {
  const [cmd, ...pre] = process.env.CALM_CLI ? [process.env.CALM_CLI] : ['npx', '--yes', '--ignore-scripts', `@finos/calm-cli@${VERSION}`];
  const path = resolve(out, report), pattern = file.replace(/\.architecture\.json$/, '.pattern.json'), map = join(dirname(file), 'url-map.json');
  const more = [...(pattern !== file && existsSync(pattern) ? ['--pattern', pattern] : []), ...(existsSync(map) ? ['--url-to-local-file-mapping', map] : [])];
  const r = spawnSync(cmd, [...pre, 'validate', FLAG[kind], resolve(file), ...more, '--format', 'junit', '--output', path], { cwd: dirname(resolve(file)), encoding: 'utf8', shell: process.platform === 'win32' });
  if (r.error) throw r.error;
  let xml = '';
  try { xml = readFileSync(path, 'utf8'); } catch { /* no report: the tool did not get that far */ }
  if (!/<testsuites/.test(xml)) throw new Error(`calm validate wrote no report for ${file}:\n${r.stdout}${r.stderr}`);
  return { ok: r.status === 0 && !/<failure/.test(xml), failures: [...xml.matchAll(/<testcase name="([^"]*)">\s*<failure/g)].map((m) => m[1]) };
}

const files = readdirSync(join(root, 'examples'), { recursive: true }).filter((f) => f.endsWith('.json')).sort()
  .map((f) => join(root, 'examples', f))
  .map((file) => { const json = JSON.parse(readFileSync(file, 'utf8')); return { file, json, kind: calmKind(json) }; })
  .filter((x) => FLAG[x.kind]);
let bad = 0;
for (const { file, kind } of files) {
  const name = relative(root, file), r = check(file, kind, `${name.replace(/[^A-Za-z0-9.-]/g, '-')}.xml`);
  console.log(`${r.ok ? 'ok  ' : 'FAIL'} ${name}${r.ok ? '' : `: ${r.failures.join('; ')}`}`);
  if (!r.ok) bad++;
}
// The gate itself: a wire to a part that does not exist breaks a rule of CALM, so the tool must refuse it.
const first = files.find((x) => x.kind === 'architecture');
if (!first) { console.error('no CALM architecture under examples/'); process.exit(1); }
const broken = structuredClone(first.json);
broken.relationships.find((r) => r['relationship-type'].connects)['relationship-type'].connects.destination.node = 'no-such-part';
const file = join(out, 'broken.architecture.json');
writeFileSync(file, JSON.stringify(broken));
const r = check(file, 'architecture', 'broken.xml');
console.log(r.ok ? 'FAIL the broken copy passed: the check catches nothing' : `ok   the broken copy fails: ${r.failures.join('; ')}`);
process.exit(bad || r.ok ? 1 : 0);
