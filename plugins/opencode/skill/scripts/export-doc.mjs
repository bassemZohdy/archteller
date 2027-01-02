// Document profile: what a README, a wiki page or a design doc needs from a storyboard.
//   diagram.svg           a cropped still of the finished picture with the title, the caption and the flow written under it
//   summary.md            the flow in a few lines, one per step, with the checkpoints; embeds the still
//   diagram-animated.svg  (--animated) the whole loop as one self-contained SVG: CSS animation only, no script, so it plays
//                         as an ordinary Markdown image; prefers-reduced-motion and viewers that ignore CSS animation get
//                         the still (the finished picture, with its caption)
// Every piece of text is drawn inside the viewBox, wrapped to the picture's width, so nothing is clipped in a document.
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { bakeSpec, esc, read, renderStep, storyIndex, storyOf, symbols } from './export.mjs';
import { makeDir } from './main.mjs';
import { textWidth } from './metrics.mjs';
import { SVG_CSS, svgSide } from './rtl.mjs';
import { docWords } from './words.mjs';
import { stepTimeline } from './timing.mjs';
import { drawnPaths, hiddenIds, shownFolds } from './closed.mjs';
import { renderStep3d, scene3d } from './export-3d.mjs';

const rnd = (v) => Math.round(v * 100) / 100;
const FONT = 'Arial,Helvetica,sans-serif';

// Greedy wrap by the same fixed advance widths the build uses for text fit.
export function wrap(text, px, width) {
  const lines = []; let line = '';
  for (const word of String(text).split(/\s+/).filter(Boolean)) {
    const next = line ? `${line} ${word}` : word;
    if (line && textWidth(next, px) > width) { lines.push(line); line = word; } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

const flowOf = (data, i) => {
  const cps = (data.steps[i].checkpoints || []);
  return cps.length ? cps.map((c) => c.label + (c.optional && !/\b(if|optional|maybe)\b/i.test(c.label) ? docWords(data.rtl).needed : '')).join(docWords(data.rtl).then) : '';
};

// The band under a picture: title, caption, flow. Returns the markup and its height for a picture `w` wide.
function band(data, i, w, vars, y0) {
  const st = data.steps[i], pad = 14, inner = w - 2 * pad;
  const rows = [], sy = storyOf(data, i); // with stories (TASK-182.4) the title names the story and numbers the step from 1
  const head = (sy ? [data.title, sy.title, `${docWords(data.rtl).step(i - sy.start + 1)}: ${st.title}`] : [data.title, st.title]).filter(Boolean).join(' – ');
  rows.push({ text: head, px: 14, weight: 700, fill: vars['--ink'], gap: 20, lines: wrap(head, 14, inner) });
  rows.push({ px: 12, weight: 400, fill: vars['--sub'], gap: 16, lines: wrap(st.caption, 12, inner) });
  const flow = flowOf(data, i);
  if (flow) rows.push({ px: 12, weight: 700, fill: vars['--mute'], gap: 16, lines: wrap(`${docWords(data.rtl).flow}: ${flow}`, 12, inner) });
  let y = y0 + pad, out = '';
  for (const r of rows) for (const l of r.lines) {
    y += r.gap;
    out += `<text x="${data.rtl ? w - pad : pad}" y="${rnd(y - 4)}" font-family="${FONT}" font-size="${r.px}" font-weight="${r.weight}" fill="${r.fill}">${esc(l)}</text>`;
    r.last = y;
  }
  return { markup: out, height: Math.ceil(y - y0 + pad - 2) };
}

// A still of step `i` (0-based): the picture exactly as renderStep draws it, plus the band, in one viewBox.
function still(data, i, theme, icons, scene = null) {
  const svg = scene ? renderStep3d(data, i + 1, icons, theme, scene) : renderStep(data, i + 1, icons, theme), vars = data.vars[theme];
  const [x, y, w, h] = scene ? scene.view : data.view, b = band(data, i, w, vars, 0);
  const open = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${w} ${h}" width="${w}" height="${h}" role="img"${svgSide(data)}>`;
  const body = svg.slice(open.length, svg.lastIndexOf('</svg>'));
  return { w, h: h + b.height, x, y, body, band: b, bandMarkup: `<rect x="${x}" y="${y + h}" width="${w}" height="${b.height}" fill="${vars['--bg']}"/><g transform="translate(${x} ${y + h})">${b.markup}</g>`, h0: h, title: `${data.title}` };
}

function renderStill(data, theme = 'light', icons = symbols(), step = data.steps.length - 1, scene = null) {
  const s = still(data, step, theme, icons, scene);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${s.x} ${s.y} ${s.w} ${s.h}" width="${s.w}" height="${s.h}" role="img"${svgSide(data)}>${s.body}${s.bandMarkup}</svg>\n`;
}

// ---- animated ----------------------------------------------------------------------------------------------------
// A packet is its shape, with the traffic kind's icon drawn over it as the page does (same size, the page's ink colour).
const packetShape = (t, ink) => {
  const r = 6.5, fill = t.filled ? t.color : 'var(--bg)', a = `fill="${fill}" stroke="${t.color}" stroke-width="2"`;
  const body = t.shape === 'circle' ? `<circle ${a} r="${r}"/>`
    : t.shape === 'square' ? `<rect ${a} x="${-1.4 * r}" y="${-1.4 * r}" width="${2.8 * r}" height="${2.8 * r}" rx="3"/>`
    : t.shape === 'diamond' ? `<path ${a} d="M0 ${-1.5 * r}L${1.5 * r} 0 0 ${1.5 * r} ${-1.5 * r} 0Z"/>`
    : `<path ${a} d="M0 ${-1.5 * r}L${1.4 * r} ${1.1 * r}H${-1.4 * r}Z"/>`;
  return body + (t.icon ? `<use href="#i-${esc(t.icon)}" x="${-r}" y="${-r}" width="${2 * r}" height="${2 * r}" color="${ink}"/>` : '');
};
const roundedPath = (pts, r = 8) => {
  let d = 'M' + pts[0].join(' ');
  for (let i = 1; i < pts.length - 1; i++) {
    const [p, q, s] = [pts[i - 1], pts[i], pts[i + 1]];
    const l1 = Math.hypot(q[0] - p[0], q[1] - p[1]), l2 = Math.hypot(s[0] - q[0], s[1] - q[1]), k = Math.min(r, l1 / 2, l2 / 2);
    d += ` L${rnd(q[0] - (q[0] - p[0]) / l1 * k)} ${rnd(q[1] - (q[1] - p[1]) / l1 * k)} Q${q[0]} ${q[1]} ${rnd(q[0] + (s[0] - q[0]) / l2 * k)} ${rnd(q[1] + (s[1] - q[1]) / l2 * k)}`;
  }
  return d + ' L' + pts[pts.length - 1].join(' ');
};

const chipCss = () => read('style.css').split('\n').filter((l) => /^\.chip/.test(l)).join('\n');
const stat = (vars) => `:root{${Object.entries(vars).map(([k, v]) => `${k}:${v}`).join(';')}}\n.pk,.chip{opacity:0}.pk{offset-rotate:0deg}\n${chipCss()}`;
// A viewer that ignores CSS animation, or a reader who asked for less motion, gets the finished still: later frames
// stack on top of earlier ones at full opacity, and packets and chips stay hidden.
const REDUCE = `@media (prefers-reduced-motion:reduce){.fr,.pk,.chip{animation:none!important}}`;

// What moves over the picture of the steps in [a0, a1), on the clock of each step: the packets and the chips. Adds its rules to css.
function moving(data, theme, [a0], lines, start, TOTAL, css, scene = null) {
  const nodes = new Map(data.nodes.map((n) => [n.id, n]));
  const over = [], packets = [], chips = [], [x, , w] = data.view, vars = data.vars[theme], pct = (t) => rnd(t / TOTAL * 100), anim = (name) => `animation:${name} ${rnd(TOTAL)}s linear infinite`;
  let pk = 0, ck = 0;
  lines.forEach((tl, i) => {
    // A closed box hides its cards, chips and wires: a hidden packet is not drawn, and a cut wire carries its packet on the part drawn.
    const closed = shownFolds(data.groups || [], a0 + i + 1, new Set((data.groups || []).filter((g) => (g.closed || []).includes(a0 + i + 1)).map((g) => g.id))), hid = hiddenIds(data.groups || [], closed), drawn = scene ? scene.paths(a0 + i + 1) : drawnPaths(data.groups || [], closed, data.edges);
    for (const hop of tl.hops) {
      const base = drawn.get(hop.edge); if (!base) continue;
      const pts = hop.dir === 1 ? base : [...base].reverse(), traffic = data.traffic[hop.kind];
      const t0 = start[i] + hop.start, t1 = t0 + hop.dur, top = hop.optional ? .6 : 1, name = `p${pk++}`;
      const end = hop.fizzle ? 72 : 100;
      const a = pct(t0), a2 = pct(t0 + .04), b = pct(t1), b2 = pct(t1 + .06);
      css.push(`@keyframes ${name}{0%,${a}%{opacity:0;offset-distance:0%}${a2}%{opacity:${top};offset-distance:0%}${b}%{opacity:${top};offset-distance:${end}%}${b2}%,100%{opacity:0;offset-distance:${end}%}}`);
      css.push(`.${name}{offset-path:path("${roundedPath(pts)}");${anim(name)}}`);
      packets.push(`<g class="pk ${name}">${packetShape(traffic, vars['--ink'])}</g>`); over.push(packets.at(-1));
    }
    // chips: first free row per node, like the page
    const rows = new Map();
    for (const c of [...tl.chips].sort((a, b) => a.at - b.at)) {
      const n = nodes.get(c.node), cw = data.chipW[c.text];
      if (!rows.has(c.node)) rows.set(c.node, []);
      const ends = rows.get(c.node);
      let slot = ends.findIndex((e) => e <= c.at); if (slot < 0) slot = ends.length;
      ends[slot] = c.at + c.dur;
      if (hid.nodes.has(c.node)) continue; // the slot is still taken, as on the page, so the visible chips keep their rows
      const [cx, cy] = scene ? scene.chipAt(c.node, cw, slot) : [Math.max(x + 4, Math.min(x + w - cw - 4, n.x + n.w / 2 - cw / 2)), n.y + n.h + 2 + slot * 21], name = `c${ck++}`;
      const t0 = start[i] + c.at, t1 = t0 + c.dur;
      css.push(`@keyframes ${name}{0%,${pct(t0)}%{opacity:0}${pct(t0 + .15)}%,${pct(t1 - .15)}%{opacity:1}${pct(t1)}%,100%{opacity:0}}.${name}{${anim(name)}}`);
      chips.push(`<g class="chip t-${esc(c.tone)} ${name}" transform="translate(${rnd(cx)} ${rnd(cy)})"><rect width="${cw}" height="19" rx="9"/><text x="${cw / 2}" y="13.5" font-family="${FONT}">${esc(c.text)}</text></g>`); over.push(chips.at(-1));
    }
  });
  return { packets, chips, over };
}

// The loop of the steps in [a0, a1): the whole diagram by default, or one story's steps with stories (TASK-182.4).
export function renderAnimated(data, theme = 'light', icons = symbols(), [a0, a1] = [0, data.steps.length], scene = null) {
  if (scene) return animated3d(data, theme, icons, [a0, a1], scene);
  const N = a1 - a0, story = storyOf(data, a0), stills = Array.from({ length: N }, (_, i) => still(data, a0 + i, theme, icons));
  const [x, y, w, h0] = data.view, vars = data.vars[theme];
  const bandH = Math.max(...stills.map((s) => s.band.height)), H = h0 + bandH;
  const lines = Array.from({ length: N }, (_, i) => stepTimeline(data, a0 + i));
  const start = lines.reduce((a, l, i) => (a.push(i ? a[i - 1] + lines[i - 1].total : 0), a), []);
  const TOTAL = start[N - 1] + lines[N - 1].total, pct = (t) => rnd(t / TOTAL * 100);
  const FADE = .3, css = [], parts = [];
  const anim = (name) => `animation:${name} ${rnd(TOTAL)}s linear infinite`;

  // defs: every marker and icon any step uses, once.
  const defs = new Map();
  for (const s of stills) for (const m of s.body.matchAll(/<(marker|symbol) id="([^"]+)"[\s\S]*?<\/\1>/g)) defs.set(m[2], m[0]);
  // Packet icons are drawn on every packet of their kind, so their symbols are defined here whether or not a card shows them.
  for (const t of Object.values(data.traffic)) if (t.icon && icons[`i-${t.icon}`]) defs.set(`i-${t.icon}`, icons[`i-${t.icon}`]);
  // The first step's picture is the base layer; each later step fades in over it (every frame paints its own background).
  const frame = (s) => s.body.slice(s.body.indexOf('</defs>') + 7).replace(/<title>[\s\S]*?<\/title>|<desc>[\s\S]*?<\/desc>/g, '');
  stills.forEach((s, i) => {
    const content = frame(s).replace(/<rect x="[^"]*" y="[^"]*" width="[^"]*" height="[^"]*" fill="[^"]*"\/>/, (m) => m) // keep the picture's own background
      + `<rect x="${x}" y="${y + h0}" width="${w}" height="${bandH}" fill="${vars['--bg']}"/><g transform="translate(${x} ${y + h0})">${s.band.markup}</g>`;
    if (i === 0) { parts.push(`<g class="fr" data-step="1">${content}</g>`); return; }
    const a = pct(start[i]), b = pct(start[i] + FADE);
    css.push(`@keyframes f${i}{0%{opacity:0}${a}%{opacity:0}${b}%{opacity:1}100%{opacity:1}}.f${i}{${anim('f' + i)}}`);
    parts.push(`<g class="fr f${i}" data-step="${i + 1}">${content}</g>`);
  });

  const { over } = moving(data, theme, [a0, a1], lines, start, TOTAL, css);
  const title = [data.title, ...(story ? [story.title] : []), docWords(data.rtl).animated].join(' – ');
  const desc = data.steps.slice(a0, a1).map((s, i) => `${i + 1}. ${s.title}: ${s.caption}`).join(' ');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${w} ${H}" width="${w}" height="${H}" role="img"${svgSide(data)}><title>${esc(title)}</title><desc>${esc(desc)}</desc>`
    + `<defs>${[...defs.values()].join('')}<style>${stat(vars)}\n${css.join('\n')}\n${REDUCE}</style></defs>`
    + parts.join('') + `<g class="over">${over.join('')}</g></svg>\n`;
}

// The 3D diagram (TASK-254): the parts stand still in it, so each is drawn once, and once more for every other look it has in a step
// (pale, marked, folded). A look fades in when its step starts and goes when the next one covers it.
function animated3d(data, theme, icons, [a0, a1], scene) {
  const N = a1 - a0, story = storyOf(data, a0), steps = Array.from({ length: N }, (_, i) => a0 + i), vars = data.vars[theme];
  const [x, y, w, h0] = scene.view, bands = steps.map((i) => band(data, i, w, vars, 0)), bandH = Math.max(...bands.map((b) => b.height)), H = h0 + bandH;
  const lines = steps.map((i) => stepTimeline(data, i, scene.paths(i + 1)));
  const start = lines.reduce((a, l, i) => (a.push(i ? a[i - 1] + lines[i - 1].total : 0), a), []), TOTAL = start[N - 1] + lines[N - 1].total;
  const FADE = .5, pct = (t) => rnd(t / TOTAL * 100), css = [], rules = new Map(), defs = [];
  // The looks of one slot, in the order they first appear; each with the steps that show it.
  const looks = (marks) => { const out = []; marks.forEach((m, i) => { if (m === null) return; const l = out.find((o) => o.m === m); if (l) l.on.push(i); else out.push({ m, on: [i] }); }); return out; };
  // A later look lies over an earlier one: it fades in over it, or fades out from it, and the one below is whole meanwhile.
  function fadeOf(all, k) {
    const at = (i) => all.findIndex((l) => l.on.includes(i)), on = (i) => at(i) === k, keys = [];
    for (let i = 1; i < N; i++) if (on(i) !== on(i - 1)) {
      const t0 = pct(start[i]), t1 = pct(start[i] + FADE), other = at(on(i) ? i - 1 : i), under = other >= 0 && other > k;
      if (on(i)) keys.push(`${t0}%{opacity:0}${under ? rnd(t0 + .01) : t1}%{opacity:1}`); else keys.push(other >= 0 && !under ? `${t0}%{opacity:1}${t1}%{opacity:0}` : other >= 0 ? `${t1}%{opacity:1}${rnd(t1 + .01)}%{opacity:0}` : `${t0}%{opacity:1}${t1}%{opacity:0}`);
    }
    return keys.length ? `0%{opacity:${on(0) ? 1 : 0}}${keys.join('')}100%{opacity:${on(N - 1) ? 1 : 0}}` : '';
  }
  const slot = (marks) => looks(marks).map((l, k, all) => {
    const keys = fadeOf(all, k);
    if (!keys) return l.m;
    if (!rules.has(keys)) { const name = `s${rules.size}`; rules.set(keys, name); css.push(`@keyframes ${name}{${keys}}.${name}{animation:${name} ${rnd(TOTAL)}s linear infinite}`); }
    return `<g class="fr ${rules.get(keys)}"${l.on.includes(N - 1) ? '' : ' opacity="0"'}>${l.m}</g>`; // without animation, the last step shows
  }).join('');
  // What the looks of a part share (its solid) is defined once: the same inside under another group.
  const SHARED = /^(<g[^>]*>)([\s\S]*)(<\/g>)$/;
  const shared = (marks) => { const kinds = [...new Set(marks.filter(Boolean))], count = new Map();
    for (const m of kinds) { const inner = SHARED.exec(m)?.[2]; count.set(inner, (count.get(inner) || 0) + 1); }
    const ids = new Map([...count].filter(([inner, n]) => inner && n > 1).map(([inner]) => { const id = `d${defs.length}`; defs.push(`<g id="${id}">${inner}</g>`); return [inner, id]; }));
    return marks.map((m) => { const p = m && SHARED.exec(m); return p && ids.has(p[2]) ? `${p[1]}<use href="#${ids.get(p[2])}"/>${p[3]}` : m; }); };
  const got = steps.map((i) => scene.slots(i + 1)), draw = (key) => got[0][key].map((_, k) => slot(shared(got.map((g) => g[key][k][1])))).join('');
  const back = draw('slots'), marks = draw('badges'), { packets, chips } = moving(data, theme, [a0, a1], lines, start, TOTAL, css, scene);
  // The dots run under the signs and solids, as on the page.
  const split = back.search(/(?:<g class="fr [^"]*"(?: opacity="0")?>)?<g class="node/);
  const captions = slot(bands.map((b) => `<rect x="${x}" y="${y + h0}" width="${w}" height="${bandH}" fill="${vars['--bg']}"/><g transform="translate(${x} ${y + h0})">${b.markup}</g>`));
  const traffic = [...new Set(Object.values(data.traffic).map((t) => t.icon && `i-${t.icon}`))].filter((id) => id && icons[id]), base = scene.defs();
  const title = [data.title, ...(story ? [story.title] : []), docWords(data.rtl).animated].join(' – '), desc = data.steps.slice(a0, a1).map((s, i) => `${i + 1}. ${s.title}: ${s.caption}`).join(' ');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${w} ${H}" width="${w}" height="${H}" role="img"${svgSide(data)}><title>${esc(title)}</title><desc>${esc(desc)}</desc>`
    + `<defs>${base}${traffic.filter((id) => !base.includes(`<symbol id="${id}"`)).map((id) => icons[id]).join('')}${defs.join('')}<style>${stat(vars)}${data.rtl ? SVG_CSS : ''}\n${css.join('\n')}\n${REDUCE}</style></defs>`
    + `<rect x="${x}" y="${y}" width="${w}" height="${H}" fill="${vars['--bg']}"/>${back.slice(0, split)}${packets.join('')}${back.slice(split)}${chips.join('')}${marks}${captions}</svg>\n`;
}

// ---- markdown summary --------------------------------------------------------------------------------------------
const md = (s) => String(s).replace(/([\\`*_{}\[\]<>#|])/g, '\\$1');
// The text list of the steps in [a0, a1), numbered from 1 (with stories, TASK-182.4, the title names the story).
function renderSummary(data, files, [a0, a1] = [0, data.steps.length]) {
  const story = storyOf(data, a0), title = [data.title, story?.title].filter(Boolean).join(' – ');
  const out = [`# ${md(title)}`, '', `![${md(title)}](${files.still})`, ''];
  if (files.animated) out.push(`${data.rtl ? docWords(data.rtl).animated : 'Animated'}: [${files.animated}](${files.animated}) (${docWords(data.rtl).note}).`, '');
  // A picture at rest (TASK-248) has no steps to list: its caption, then what the page says about the architecture.
  if (data.still) {
    out.push(md(data.steps[0].caption));
    for (const s of data.info || []) out.push('', ...(s.title ? [`## ${md(s.title)}`, ''] : []), ...s.items.map((it) => `- ${md(it.text || it)}${it.badge ? ` (${md(it.badge)})` : ''}`));
    return out.join('\n') + '\n';
  }
  out.push(docWords(data.rtl).takes(a1 - a0), '');
  for (let i = a0; i < a1; i++) {
    const s = data.steps[i], flow = flowOf(data, i);
    out.push(`${i - a0 + 1}. **${md(s.title)}** – ${md(s.caption)}${flow ? ` ${docWords(data.rtl).flow}: ${md(flow)}.` : ''}`);
  }
  return out.join('\n') + '\n';
}

// The document profile of one story (TASK-182.4): the first story when `story` is left out, the one it names otherwise. A
// diagram with stories given --story writes into a folder of that story's id, so two stories never overwrite each other; without
// --story the files of today go into outDir. Returns the files written.
export function exportDocument(specPath, outDir, { theme = 'light', animated = false, story = null, view = '2d' } = {}) {
  const data = bakeSpec(specPath), icons = symbols(), scene = view === '3d' ? scene3d(data, theme, icons) : null;
  const k = Array.isArray(data.stories) ? (story === null ? 0 : storyIndex(data, story)) : null;
  if (k === null && story !== null) throw new Error('export: --story needs a diagram with stories; this one has steps. Fix: drop --story');
  const range = k === null ? [0, data.steps.length] : [data.stories[k].start, data.stories[k].start + data.stories[k].count];
  const dest = k !== null && story !== null ? join(outDir, data.stories[k].id) : outDir;
  makeDir(dest);
  const files = { still: 'diagram.svg', ...(animated ? { animated: 'diagram-animated.svg' } : {}) };
  writeFileSync(join(dest, files.still), renderStill(data, theme, icons, range[1] - 1, scene));
  if (animated) writeFileSync(join(dest, files.animated), renderAnimated(data, theme, icons, range, scene));
  writeFileSync(join(dest, 'summary.md'), renderSummary(data, files, range));
  return [...Object.values(files), 'summary.md'].map((f) => join(dest, f));
}
