// The files beside a CALM architecture that it names, or that name it: the flow documents of CALM 1.4 whose architecture-url is this
// architecture (TASK-225), and the detailed architectures of its parts (TASK-223). Only paths on this disk are read, never an address, and
// nothing here stops a build: a file that cannot be used is a note, and the picture of the architecture itself stands without it.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { calmKind, OTHER_DOCUMENTS, readCalm } from './calm.mjs';
import { clean } from './calm-info.mjs';
import { text } from './values.mjs';

// The problem with a path a CALM document names (not blank, not an address or a drive, not absolute, no backslash): [problem, fix], or null.
export function pathProblem(value, what = 'the path of a CALM architecture file', example = 'shop.architecture.json') {
  if (!text(value)) return [`must be a non-blank text: ${what}`, `write the file name, such as "${example}", or a path from this file's folder`];
  if (String(value).includes(':')) return [`"${value}" is an address or a drive, not a path in this folder`, `write a path inside this folder, such as "${example}" or "../shared/${example}"`];
  if (String(value).includes('\\')) return [`"${value}" has a backslash`, `write the path with / between folders, such as "shared/${example}"`];
  if (String(value).startsWith('/')) return [`"${value}" starts with /, which is not a path in this folder`, `write a path from this file's folder, such as "${example}"`];
  return null;
}
const isFile = (full) => { try { return existsSync(full) && statSync(full).isFile(); } catch { return false; } };
const quietJson = (full) => { try { return JSON.parse(readFileSync(full, 'utf8').replace(/^\uFEFF/, '')); } catch { return null; } };

// ---- flow documents (TASK-225) -----------------------------------------------------------------------------------------
const MAX_BYTES = 1024 * 1024, MAX_FILES = 500; // a folder is searched, so a large one stays quick
const namesArch = (json, folder, full) => text(json['architecture-url']) && !pathProblem(json['architecture-url']) && resolve(folder, json['architecture-url']) === full;

// The flow documents in the architecture's own folder that name it, as { json, file }, by file name. A flow that is written inside the
// architecture too plays once, from there. full: the architecture's resolved path; notes: what is said about them.
export function flowsBeside(arch, full, notes) {
  const folder = dirname(full), inside = new Set((Array.isArray(arch.flows) ? arch.flows : []).map((f) => f?.['unique-id'])), out = [];
  let names;
  try { names = readdirSync(folder).filter((n) => n.toLowerCase().endsWith('.json')).sort().slice(0, MAX_FILES); } catch { return []; }
  for (const name of names) {
    const file = join(folder, name);
    if (file === full || !isFile(file) || statSync(file).size > MAX_BYTES) continue;
    const json = quietJson(file);
    if (calmKind(json) !== 'flow' || !namesArch(json, folder, full)) continue;
    if (inside.has(json['unique-id'])) notes.push({ path: '$.flows', problem: `the flow "${json['unique-id']}" is inside the architecture and in ${name}; the one inside plays`, fix: 'keep the flow in one place' });
    else out.push({ json, file: name });
  }
  return out;
}

// A flow file the second file lists that names another architecture on this disk is most likely in the wrong list.
export function flowNotes(flowFiles, folder, full) {
  return flowFiles.flatMap((x, i) => {
    const url = x.json['architecture-url'], at = dirname(resolve(folder, x.file));
    if (!text(url) || pathProblem(url) || resolve(at, url) === full) return [];
    return [{ path: `$.flows[${i}]`, problem: `"${x.file}" says that it belongs to "${url}", which is not the architecture of this file (${basename(full)})`, fix: 'list it beside its own architecture, or correct its architecture-url' }];
  });
}

// ---- detailed architectures (TASK-223) -----------------------------------------------------------------------------------
const DEPTH = 4; // pages below the first one

// The pages to build for the parts that name a detailed architecture, as { id, name, file, at, path, chain, interfaces }, and the notes of those that cannot be
// opened. arch: the architecture as read; full: its resolved path; chain: the paths of the pages above this one, so that none opens itself.
export function openDetails(arch, full, chain, opts) {
  const pages = [];
  for (const d of arch.details) {
    const up = [...chain, full];
    const skip = (why, fix) => arch.notes.push({ path: d.path, problem: `the detailed architecture of "${d.name}" is not opened: ${why} (in ${arch.file})`, fix });
    const bad = pathProblem(d.value);
    if (bad) { skip(clean(bad[0]), 'none needed; to open it from the card, save the file beside this one and write its path'); continue; }
    const path = resolve(dirname(full), d.value);
    if (up.includes(path)) { skip(`"${d.value}" is ${path === full ? 'this architecture' : 'a page above this one'}`, 'name an architecture of the inside of the part'); continue; }
    if (up.length > DEPTH) { skip(`it is more than ${DEPTH} pages below the first one`, 'none needed; build that architecture on its own'); continue; }
    if (!isFile(path)) { skip(`the file "${d.value}" does not exist`, 'write its path from the folder of the architecture'); continue; }
    const json = quietJson(path), kind = calmKind(json);
    if (kind !== 'architecture') { skip(json === null ? `"${d.value}" is not valid JSON` : `"${d.value}" is ${kind ? OTHER_DOCUMENTS[kind] : 'not a CALM document'}`, 'name the CALM architecture of the inside of the part'); continue; }
    try {
      if (!readCalm(json, d.value, [], opts).wires.length) { skip(`"${d.value}" has no relationship that connects parts`, 'add a connects or interacts relationship to it'); continue; }
    } catch (e) { const m = /^Invalid CALM file .+? at (\S+): (.*)\. Fix: (.*)$/s.exec(e.message); skip(m ? `${m[2]} (at ${m[1]} in ${d.value})` : e.message, m ? m[3] : 'correct that file'); continue; }
    pages.push({ id: d.id, name: d.name, file: d.value, at: d.path, path, chain: up, interfaces: opts.interfaces });
  }
  return pages;
}
