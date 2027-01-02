#!/usr/bin/env node
// Writes the animated SVGs of the examples (TASK-253, TASK-254): examples/NN-name/animation-3d.svg for every example with the 3D view, and
// animation.svg, the flat diagram, for the ones the README shows. Usage: node scripts/svgs-all.mjs [examples-dir]
import { copyFileSync, existsSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { exportDocument } from './export-doc.mjs';
import { parseSpec } from './read-spec.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..'), to = process.argv[2] || join(root, 'examples');
const FLAT = ['01-monolith-to-services', '05-refund-process-flow', '07-checkout-sequence', '14-deployment-regions', '16-mind-map'];
for (const d of readdirSync(join(root, 'examples')).sort()) {
  const spec = join(root, 'examples', d, 'spec.json');
  if (!existsSync(spec)) continue;
  const views = [...(FLAT.includes(d) ? ['2d'] : []), ...((parseSpec(spec).features || []).includes('3d') ? ['3d'] : [])];
  for (const view of views) {
    const tmp = mkdtempSync(join(tmpdir(), 'archteller-svgs-')), file = join(to, d, view === '3d' ? 'animation-3d.svg' : 'animation.svg');
    try { exportDocument(spec, tmp, { animated: true, view }); copyFileSync(join(tmp, 'diagram-animated.svg'), file); } finally { rmSync(tmp, { recursive: true, force: true }); }
    console.log(file);
  }
}
