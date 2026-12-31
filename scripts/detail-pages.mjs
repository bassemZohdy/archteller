// TASK-223: a part that names a detailed architecture opens it as a page of its own, at details/<id of the part>/index.html beside the main
// page. Each is built by build.mjs itself, before the main page, so that a card links only to a page that is there: one that cannot be
// built is a warning, never a broken link.
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { CALM } from './values.mjs';
import { docWords } from './words.mjs';

const inside = (id) => `details/${id}/index.html`;

// Builds the pages of the parts that are drawn and links them from the panels. builder: the path of build.mjs. Returns { warnings, shown }.
export function buildDetails(spec, outDir, builder) {
  const warnings = [], shown = [];
  for (const d of spec[CALM]?.pages ?? []) {
    const at = [...spec.nodes, ...(spec.groups ?? [])].find((x) => x.id === d.id);
    if (!at) { warnings.push({ path: '$.nodes', problem: `"${d.name}" is not drawn, so its detailed architecture is not opened`, fix: 'draw every part with "parts": "all" in a second file, or build that architecture on its own' }); continue; }
    const page = JSON.stringify({ chain: d.chain, interfaces: d.interfaces, up: spec.title, text: { lang: spec.lang, dir: spec.dir } });
    const r = spawnSync(process.execPath, [builder, d.path, join(outDir, 'details', d.id), '--json', '--page', page], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
    let out;
    try { out = JSON.parse(r.stdout); } catch { out = { ok: false, problems: [{ problem: 'the build ended without a message', fix: 'build that architecture on its own to see why' }] }; }
    if (!out.ok) {
      const { problem, fix, path } = out.problems[0];
      warnings.push({ path: d.at, problem: `the detailed architecture of "${d.name}" is not opened: ${problem}${path && path !== '$' ? ` (at ${path} in ${d.file})` : ` (in ${d.file})`}`, fix });
      continue;
    }
    for (const w of out.warnings) warnings.push({ ...w, problem: `${w.problem}${w.problem.includes(`in ${d.file})`) ? '' : ` (on the page inside "${d.name}")`}` });
    at.info = [{ title: docWords(spec.lang).inside, items: [{ text: docWords(spec.lang).open(d.name), href: inside(d.id) }] }, ...(at.info ?? [])];
    shown.push(`page ${inside(d.id)}`, ...(out.shown ?? []).map((s) => `on that page: ${s}`));
  }
  return { warnings, shown };
}
