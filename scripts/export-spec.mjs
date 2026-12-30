// TASK-237: `export --spec` writes the spec a CALM file becomes on its way to the page, for someone who wants to edit it by hand. It is a
// copy: the CALM file stays the source, and a later change of it does not reach the copy.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseSpec } from './read-spec.mjs';
import { bakeSpec } from './export.mjs';
import { CALM } from './values.mjs';

const NAME = 'spec.json';

// Writes out/spec.json and returns { file, notes }. A file of that name with other content is never overwritten: it may be the second
// file of the CALM architecture, or an earlier copy that was edited.
export function exportSpec(source, outDir) {
  const spec = parseSpec(source), made = spec?.[CALM];
  if (!made) throw new Error(`export: --spec is for a CALM file, and ${source} is a spec already. Fix: drop --spec`);
  const notes = (made.pages ?? []).map((p) => `the page inside "${p.name}" is not part of it; export ${p.file} on its own for that`);
  // The build leaves out the labels it made itself where a wire has no room for them. In a spec a label is an order, and one without
  // room stops the build, so the copy holds only the labels the page shows.
  if (made.autoLabels?.size) {
    const shown = new Set(bakeSpec(source).edges.filter((e) => e.label).map((e) => e.id));
    for (const l of spec.links) if (made.autoLabels.has(l.id) && !shown.has(l.id)) delete l.label;
  }
  const file = join(outDir, NAME), text = `${JSON.stringify(spec, null, 2)}\n`;
  if (existsSync(file) && readFileSync(file, 'utf8').replace(/\r\n/g, '\n') !== text) throw new Error(`export: ${file} exists and is different, so it is not overwritten. Fix: give another folder, or move that file away`);
  mkdirSync(outDir, { recursive: true });
  writeFileSync(file, text);
  return { file, notes };
}
