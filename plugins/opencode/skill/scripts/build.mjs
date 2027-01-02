// spec -> validate -> ELK once -> bake geometry -> one offline HTML file. ELK is never shipped.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { validate, BADGES, USUAL_BADGES } from './validate.mjs';
import { die } from './layout-checks.mjs';
import { finosSymbols } from './finos.mjs';
import { badgesUsed, moreCss } from './more-badges.mjs';
import { buildDetails } from './detail-pages.mjs';
import { said, storiesOf } from './picture.mjs';
import { clearPicture, roomOf } from './spacing.mjs';
import { textWidth } from './metrics.mjs';
import { movedTitle } from './room.mjs';
import { palettes, ref, css as themeCss } from './theme.mjs';
import { NODE_SHAPES } from './shapes.mjs';
import { typeOf } from './types.mjs';
import { scene3d } from './scene3d.mjs';
import { layoutNode } from './sections.mjs';
import { layoutQuality } from './quality.mjs';
import { chainOf } from './deployment.mjs';
import { verdict, failure, expected } from './verdict.mjs';
import { parseSpec } from './read-spec.mjs';
import { timelineFix } from './calm.mjs';
import { shownList } from './calm-info.mjs';
import { esc, read as text } from './export.mjs';
import { expandStories, isApart, tooLargeFix, storyFooterHeight } from './stories.mjs';
import { makeDir } from './main.mjs';
import { CALM, atRest } from './values.mjs';
import { isRtl, mirror, turnPage } from './rtl.mjs';

// --features 3d,voice adds features to the spec for this build only (TASK-184); its value is required.
const argv = process.argv.slice(2), fi = argv.indexOf('--features');
// --page is for detail-pages.mjs only: what the page above this one passes on, as JSON.
const pi = argv.indexOf('--page'), above = pi >= 0 ? JSON.parse(argv[pi + 1]) : null;
const json = argv.includes('--json'), pos = argv.filter((a, i) => a !== '--json' && [fi, pi].every((k) => k < 0 || (i !== k && i !== k + 1)));
const badFlag = fi >= 0 && (argv[fi + 1] === undefined || argv[fi + 1].startsWith('--'));
const flags = fi >= 0 && !badFlag ? argv[fi + 1].split(',') : [];
// An expected error (a bad spec, a failed build check, an unreadable file) prints its message only; anything else prints its stack.
// With --json the verdict is printed instead.
process.on('uncaughtException', (e) => { if (json) console.log(JSON.stringify(failure(e), null, 2)); else console.error(expected(e) ? e.message : e.stack); process.exit(1); });
if (badFlag || pos.length !== 2 || pos.some((v) => v.startsWith('--'))) {
  const usage = 'Usage: archteller build <spec.json|architecture.json|timeline.json> <out-dir> [--json] [--features 3d,voice]';
  if (json) console.log(JSON.stringify(failure(new Error(usage))));
  else console.error(usage);
  process.exit(2);
}
const [specPath, outDir] = pos;
const t0 = performance.now();
let spec = Object.assign(parseSpec(specPath, undefined, above ? { chain: above.chain, interfaces: above.interfaces } : {}), above?.text); // text: the language and direction of the page above
// A flag adds to the spec's own list without repeating a name it already has; a list that is not an array is left for the validator.
if (flags.length && (spec.features === undefined || Array.isArray(spec.features))) spec.features = [...(spec.features || []), ...flags.filter((f) => !(spec.features || []).includes(f))];
const warnings = validate(spec);
spec = expandStories(spec); // one list of steps for the rest of the build; the author's object keeps its stories
// The pages inside parts (TASK-223) come first, so that a card links only to a page that is there.
const inside = buildDetails(spec, outDir, fileURLToPath(import.meta.url));
warnings.push(...inside.warnings);
const features = spec.features || [];
const type = typeOf(spec);
type.expand?.(spec);
if ((spec.legend || []).length > 6) die(`legend has ${spec.legend.length} entries but the 88 px footer fits 6 (3 rows x 2)`, 'keep at most 6 legend keys, preferring traffic kinds over edge kinds');
const rnd = (v) => Math.round(v * 10) / 10;
// One layout for the page (picture.mjs); the spec it returns is the one that was drawn, less the labels that found no room (TASK-219).
const picture = await clearPicture(spec), { geo, edges, use, chipW, badgeW, view } = picture;
spec = picture.spec;
warnings.push(...picture.warnings);

// A closed box's text is centred in it: the icon (24 px), the title as written (16 px bold) and the sub lines (13 px). The
// page's CSS (.group .lab) sets those sizes and the export reads them from there; only the fit check uses them here, since the
// box is known only after layout. A text that does not fit fails the build.
const closedLabel = (g, r) => {
  const sub = g.sub || [], iconH = g.icon ? 24 : 0, title = String(g.title ?? '');
  const block = iconH + 16 + (sub.length ? 18 + 17 * (sub.length - 1) : 0) + 4;
  const widest = Math.max(textWidth(title, 16), ...sub.map((t) => textWidth(t, 13)));
  if (widest > r.w - 24) die(`group ${g.id}: closed box text is ${Math.ceil(widest)} px wide but the box is ${r.w} px`, 'shorten the title or the sub lines, or widen the group with another member');
  if (block + 8 > r.h) die(`group ${g.id}: closed box text needs ${block + 8} px of height but the box is ${r.h} px`, 'shorten the sub lines, or give the group more room');
  const top = r.y + (r.h - block) / 2;
  return { x: rnd(r.x + r.w / 2), icon: iconH, iconY: rnd(top), title, titleY: rnd(top + iconH + 16), lines: sub.map((text, k) => ({ text, y: rnd(top + iconH + 34 + 17 * k) })) };
};
// The stage at 1280x720 is 588 px high with the usual 88 px footer; a page with stories sizes it to the footer its stories can
// reach (storyFooterHeight), so the fit scale holds for every step.
const stageH = spec.stories ? 676 - storyFooterHeight(spec) : 588; // 676 = 720 less the 36 px header and the stage's 8 px padding
const scale = Math.min(1272 / view[2], stageH / view[3]);
// The refusal asks a different question: how many 1280x720 screens the picture itself takes, so it keeps the 588 px stage for
// every spec. The start mode (DATA.scale, below) uses the stage the page really has.
const screensScale = Math.min(1272 / view[2], 588 / view[3]);
// A picture that does not fit 1280x720 at readable size opens at natural size (12 px text, scrolling on both axes), and the Fit button
// gives the scaled overview. Only one that would need excessive scrolling fails: split it instead of shipping an unreadable sprawl.
if (screensScale < 0.6) die(`the picture draws ${view[2]}x${view[3]}; even at natural size it takes ${(1 / screensScale).toFixed(1)} screens at 1280x720`,
  tooLargeFix(spec));
const vars = palettes(spec), refs = (p, o) => Object.fromEntries(Object.entries(o || {}).map(([k, v]) => [k, { ...v, color: ref(p, k) }]));
// The page picks its start mode from this: under 1 the picture cannot fit 1280x720 at readable size, so it
// opens at natural size with two-axis scrolling and the Fit button gives the scaled overview.
const pageScale = scale;
const kinds = refs('k', spec.kinds);
// A page carries the usual badges and those of more-badges.mjs that it draws.
const drawn = badgesUsed(spec), baked = (map) => Object.fromEntries(Object.entries(map).filter(([k]) => Object.hasOwn(USUAL_BADGES, k) || drawn.has(k)));
const data = {
  title: spec.title, vars, kinds, edgeKinds: refs('e', spec.edgeKinds), traffic: refs('t', spec.traffic), legend: spec.legend || [], badgeRules: spec.badgeRules || [],
  pacing: spec.pacing || {}, steps: spec.steps, checklist: spec.checklist || [], view, scale: pageScale,
  badgeW: baked(badgeW), chipW, badgeLabels: baked(BADGES),
  groups: (spec.groups || []).map((g) => {
    const r = geo.groups[g.id];
    // members: the cards the boundary holds, its nested groups' cards included; kids: the nested groups themselves —
    // both let the page fold the boundary (hide the cards and the wires that end inside, shrink the box to its title).
    const members = spec.nodes.filter((n) => chainOf(spec.groups, n.group).includes(g.id)).map((n) => n.id);
    const kids = spec.groups.filter((c) => c.id !== g.id && chainOf(spec.groups, c.id).includes(g.id)).map((c) => c.id);
    const last = Math.max(r.y, ...spec.nodes.filter((n) => n.group === g.id).map((n) => geo.nodes[n.id].y + geo.nodes[n.id].h));
    // Tight bottom padding would hide the title under the last card: move it below the card and grow the box to hold it.
    const titleY = g.phase ? r.y + 13 : g.spanLayers || g.titleTop ? r.y + 18 : // a phase title sits 5 px higher so the first message's label (15 px below the band top) clears it
       Math.max(r.y + r.h - 6, last + 14);
    const box = { ...r, h: Math.max(r.h, titleY + 5 - r.y) };
    // A boundary the spec closes carries its steps and its box text (label); the page reads nothing else of it.
    const closed = g.closed || [];
    return { id: g.id, title: g.title ?? '', icon: g.icon, from: g.from || 1, ...(g.hidden !== undefined ? { hidden: g.hidden } : {}), spanLayers: !!g.spanLayers, titleY: rnd(titleY), ...movedTitle(g, titleY, r, geo.edges), members, kids, ...said(g),
      ...(closed.length ? { closed, label: closedLabel(g, box) } : {}), ...Object.fromEntries(Object.entries(box).map(([k, v]) => [k, rnd(v)])) };
  }),
  nodes: spec.nodes.map((n) => {
    const shape = n.shape || kinds[n.kind]?.shape, sx = NODE_SHAPES[shape] || {};
    const icon = sx.mid ? undefined : n.icon || kinds[n.kind]?.icon, left = sx.mid ? n.size[0] / 2 : 14 + (icon ? 20 : 0);
    const { lines: raw, rules } = layoutNode(n, n.size[1], left, sx.dy || 0);
    const lines = raw.map((l) => ({ ...l, y: rnd(l.y) }));
    // The card panel's text (about, watch, source): baked only when the spec sets it, so other pages do not grow.
    const panel = Object.fromEntries(['about', 'watch', 'source', 'info'].filter((k) => n[k] !== undefined).map((k) => [k, n[k]]));
    return { id: n.id, kind: n.kind, icon, ...storiesOf(use, 'cards', n.id), ...(NODE_SHAPES[shape] ? { shape, mid: sx.mid } : {}), ...(geo.life ? { life: rnd(geo.life) } : {}), title: n.title, from: n.from || 1, ghost: n.ghost || [], newAt: n.newAt || 0, ...panel,
      badges: n.badges || {}, lines, ...(rules.length ? { rules: rules.map(rnd) } : {}), color: kinds[n.kind]?.color || 'var(--k0)',
      cx: rnd(geo.nodes[n.id].x + geo.nodes[n.id].w / 2), ...Object.fromEntries(Object.entries(geo.nodes[n.id]).map(([k, v]) => [k, rnd(v)])) };
  }),
  edges,
  // Sequence frames and activation bars: geometry comes from layout.mjs; a frame is visible from its
  // own from_step (default: its earliest message's), a bar from the message that activates it.
  frames: Object.entries(geo.frames || {}).map(([id, g]) => {
    const f = spec.frames.find((x) => x.id === id);
    return { id, kind: f.kind, label: f.label || '', msgs: f.messages,
      from: f.from_step || Math.min(...f.messages.map((mid) => spec.links.find((l) => l.id === mid).from_step || 1)),
      ...Object.fromEntries(Object.entries(g).map(([k, v]) => [k, rnd(v)])) };
  }),
  bars: (geo.bars || []).map((b) => {
    const l = spec.links.find((x) => x.id === b.at);
    return { id: `${b.at}.${b.of}`, node: b.of, from: l.from_step || 1, x: rnd(b.x), y: rnd(b.y), w: rnd(b.w), h: rnd(b.h) };
  }),
};
if (spec.info?.length) data.info = spec.info;
Object.assign(data, above ? { up: above.up } : {}, atRest(spec) ? { still: true } : {});
if (isApart(spec)) data.apart = true; // no view of all wires: the stories of a sequence share their rows
if (spec.stories) data.stories = spec.stories; // the story menu: id, title, group, about, and where the story's steps start and how many there are
// The 3D diagram has a layout of its own (TASK-210); the flat one stays as it is.
if (features.includes('3d')) data.scene = scene3d(spec, (n) => [n.shape || kinds[n.kind]?.shape, n.icon || kinds[n.kind]?.icon]);
const rtl = isRtl(spec);
if (rtl) mirror(data, spec.lang, !!spec[CALM]); // rtl.mjs (TASK-242)
// A feature file (scripts/voice.js) goes where the runtime's marker stands, and only when the spec asks for it (TASK-184).
const FEATURE_FILES = { voice: 'voice.js', '3d': ['draw3d.mjs', 'view3d.js'] };
// route.js (TASK-187, TASK-188) is on every page and comes first; the story code (TASK-182.2) comes only with stories: the menu, the step list, the links of the chosen story.
// spread.js (TASK-213) comes before view3d.js, on the types whose cards may move freely.
const SPREADS = ['layered', 'deployment', 'entity', 'class'];
// info-page.js (TASK-220) comes after stories-page.js, only when there is something to show beside the cards' own texts.
const hasInfo = above || [spec, ...spec.nodes, ...spec.steps, ...(spec.stories || [])].some((x) => x.info?.length) || [...spec.links, ...(spec.groups || [])].some((x) => x.about || x.info?.length);
const featureCode = text('route.js') + (edges.some((e) => e.badgeAt !== undefined) ? text('link-badges.js') : '') + (SPREADS.includes(spec.diagram ?? 'layered') ? text('spread.js') : '') + features.flatMap((f) => FEATURE_FILES[f]).filter(Boolean).map((f) => text(f)).join('') + (spec.stories ? text('stories-page.js') : '') + (hasInfo ? text('info-page.js') : '') + (data.still ? text('still-page.js') : ''); // still-page.js (TASK-248): nothing moves
// The page carries no comments and no indentation, only the code (TASK-190): full-line comments, then a comment at the end of a line
// whose text holds no quote, backtick or slash (so it cannot be inside a string, a template or a pattern), then the indentation.
const strip = (code) => code.replace(/^[ \t]*\/\/[^\n]*\n/gm, '').replace(/[ \t]*\/\/ [^\r\n'"`\/]*(?=\r?$)/gm, '').replace(/^[ \t]+/gm, '');
const inlined = (f, extra = '') => strip(text(f).replace('/*FEATURES*/', () => extra)).replace(/^export /gm, '');
// Page size limits in KB: a feature that needs more room raises the limit of its page (TASK-184). A warning, not a failure.
const SIZE_LIMIT_KB = { page: 100, '3d': 250, stories: 150 };
const limitOf = (list, stories) => Math.max(list.includes('3d') ? SIZE_LIMIT_KB['3d'] : SIZE_LIMIT_KB.page, stories ? SIZE_LIMIT_KB.stories : 0);
// The icons of CALM node types come from FINOS (TASK-230): a page carries those it draws.
const namesDrawn = new Set([...data.nodes, ...data.groups, ...Object.values(data.traffic)].map((x) => x.icon).filter(Boolean));
const finosIcons = Object.entries(finosSymbols()).filter(([id]) => namesDrawn.has(id.slice(2))).map(([, s]) => s).join('\n');
// Spec text is data: `<` is written as \u003c so a caption can never close the inline script or open a comment.
const shell = text('template.html').replace('<html lang="en">', () => `<html lang="${spec.lang || 'en'}">`).replace('/*THEME*/', () => themeCss(vars)).replace('/*CSS*/', () => text('style.css').replace(/\/\*[\s\S]*?\*\//g, '') + moreCss(drawn))
  .replace('<!--ICONS-->', () => text('../assets/icons.txt') + finosIcons)
  .replace('/*JS*/', () => ['shapes.mjs', 'markers.mjs', 'closed.mjs'].map((f) => inlined(f)).join('') + inlined('runtime.js', featureCode));
const html = (rtl ? turnPage(shell, spec.lang) : shell)
  // Spec text goes in last, from the bottom of the page up: each placeholder is then the first match, so a caption or a title
  // that itself contains one (`/*JS*/`) is never filled in. The title is escaped, so markup in it stays text.
  .replace('/*DATA*/', () => 'const DATA=' + JSON.stringify(data).replace(/</g, '\\u003c') + ';')
  .replace('/*TITLE*/', () => esc(spec.title));
const TOO_HEAVY = 'shorten the long texts (captions, card details) or split the story into two diagrams';
const kb = +(Buffer.byteLength(html) / 1024).toFixed(1), limit = limitOf(features, spec.stories);
if (kb > limit) warnings.push({ path: '$', problem: `the page is ${kb} KB, over its ${limit} KB limit`, fix: spec[CALM]?.timeline ? timelineFix(TOO_HEAVY) : TOO_HEAVY });
makeDir(outDir);
const page = join(outDir, 'index.html');
const changed = !existsSync(page) || readFileSync(page, 'utf8').replace(/\r\n/g, '\n') !== html; // a CRLF checkout holds the same page
writeFileSync(page, html);
const quality = { ...layoutQuality({ edges, direction: spec.direction, flow: typeOf(spec).flow && spec.side !== 'both', groups: typeOf(spec).bands ? [] : geo.groups,
  nodeGroup: Object.fromEntries(spec.nodes.map((n) => [n.id, n.group])) }), ...roomOf(picture) };
// A verdict describes specific page bytes. Never carry a previous pass into a changed build.
const vj = join(outDir, 'verify.json'), prior = !changed && existsSync(vj) ? JSON.parse(readFileSync(vj, 'utf8')) : {};
// Unchanged counts leave the file alone, so a rebuild does not reformat what verify.py wrote.
if (JSON.stringify(prior.layout) !== JSON.stringify(quality)) writeFileSync(vj, JSON.stringify({ ...prior, layout: quality }, null, 2));
const shown = spec[CALM] ? shownList(spec, spec[CALM].beside, inside.shown) : null; // read it before the page is shared
if (json) console.log(JSON.stringify(verdict({ warnings, ...(shown ? { shown } : {}), out: join(outDir, 'index.html'), kb: +(Buffer.byteLength(html) / 1024).toFixed(1), layout: quality }), null, 2));
else for (const w of warnings) console.log(`Warning at ${w.path}: ${w.problem}. Fix: ${w.fix}`);
if (!json && shown) console.log(`On the page from the CALM file, beside names and descriptions: ${shown.join(' | ')}`);
if (!json) console.log(`${specPath} -> ${join(outDir, 'index.html')}: ${(Buffer.byteLength(html) / 1024).toFixed(1)} KB, view ${view[2]}x${view[3]}, scale ${scale.toFixed(2)}, layout ${quality.crossings} crossings / ${quality.againstFlow} against flow / ${quality.bends} bends / ${quality.groupPass} through groups, ${(performance.now() - t0).toFixed(0)} ms`);
