// The 3D diagram as plain SVG (TASK-254): `export --view 3d`. The scene is the one the page draws (draw3d.mjs), here on a small tree of
// plain objects instead of the browser's. The page's own style rules are worked out into attributes, so a viewer without color-mix() or
// variables shows the same colours. Each step is a list of slots, back to front: [key, markup], or [key, null] for what the step hides.
// A step picture joins them (renderStep3d); the animated one draws each different markup of a slot once (export-doc.mjs).
import { drawer3d } from './draw3d.mjs';
import { badgeAt } from './badges.mjs';
import { moreCss, pointAt } from './more-badges.mjs';
import { foldedIn, groupShown, hiddenEdge, hiddenIds, shownFolds } from './closed.mjs';
import { endsOf, markerMarkup } from './markers.mjs';
import { textWidth } from './metrics.mjs';
import { SVG_CSS, svgSide } from './rtl.mjs';
import { esc, nodeState, read, rounded, stateOf, storyOf, symbols } from './export.mjs';

const FONT = 'Arial,Helvetica,sans-serif';
const rnd = (v) => Math.round(v * 10) / 10;

// ---- a tree that draw3d.mjs can draw on ----
class El {
  constructor(tag, attrs = {}, parent = null, text = null) {
    Object.assign(this, { tag, attrs: {}, kids: [], parent, text, vars: {}, dataset: {} });
    for (const k in attrs) this.setAttribute(k, attrs[k]);
    this.style = { setProperty: (k, v) => { this.vars[k] = v; } };
    parent?.kids.push(this);
  }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  get classes() { return (this.attrs.class || '').split(/\s+/).filter(Boolean); }
  toggle(name, on) { this.attrs.class = [...this.classes.filter((c) => c !== name), ...(on ? [name] : [])].join(' '); }
  querySelectorAll(tags) { const want = tags.split(','); return this.kids.flatMap((k) => [...(want.includes(k.tag) ? [k] : []), ...k.querySelectorAll(tags)]); }
  querySelector(tags) { return this.querySelectorAll(tags)[0]; }
  // Only the title painted on a boundary is measured: 12 px bold capitals, .06em apart.
  getComputedTextLength() { const t = String(this.text ?? ''); return textWidth(t.toUpperCase(), 12) + t.length * .72; }
}

// ---- the page's style rules ----
// A selector is a list of compounds, each a tag, classes and attributes; a rule with anything else (:focus, >) never applies here.
function rulesOf(css) {
  const plain = css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/@media[^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, '');
  return [...plain.matchAll(/([^{}]+)\{([^{}]*)\}/g)].flatMap(([, sels, body], at) => {
    const decls = body.split(';').filter((d) => d.includes(':')).map((d) => [d.slice(0, d.indexOf(':')).trim(), d.slice(d.indexOf(':') + 1).trim()]);
    return sels.split(',').map((s) => s.trim()).filter((s) => s && !/[:>+~*#]/.test(s)).map((s) => {
      const parts = s.split(/\s+/).map((p) => ({ tag: /^[\w-]+/.exec(p)?.[0], classes: [...p.matchAll(/\.([\w-]+)/g)].map((m) => m[1]), attrs: [...p.matchAll(/\[([\w-]+)(?:=([^\]]*))?\]/g)].map((m) => [m[1], m[2]]) }));
      return { parts, decls, at, weight: parts.reduce((w, p) => w + 100 * (p.classes.length + p.attrs.length) + (p.tag ? 1 : 0), 0) };
    });
  }).sort((a, b) => a.weight - b.weight || a.at - b.at);
}
const fits = (e, p) => (!p.tag || p.tag === e.tag) && p.classes.every((c) => e.classes.includes(c)) && p.attrs.every(([k, v]) => (v === undefined ? k in e.attrs : e.attrs[k] === v));
function applies(e, parts) {
  if (!fits(e, parts.at(-1))) return false;
  let i = parts.length - 2;
  for (let p = e.parent; p && i >= 0; p = p.parent) if (fits(p, parts[i])) i--;
  return i < 0;
}
// A colour with its variables filled in and color-mix(in srgb, A n%, B) worked out.
export function colour(v, vars) {
  let out = String(v);
  for (let i = 0; i < 9 && out.includes('var('); i++) out = out.replace(/var\((--[\w-]+)\)/g, (_, k) => vars[k] ?? 'none');
  const rgb = (c) => { const h = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(c.trim())?.[1]; return h && (h.length === 3 ? [...h].map((x) => x + x) : h.match(/../g)).map((x) => parseInt(x, 16)); };
  for (let i = 0; i < 9; i++) {
    const next = out.replace(/color-mix\(in srgb,\s*([^(),]+?) ([\d.]+)%,\s*([^(),]+)\)/, (all, a, n, b) => { const [p, q] = [rgb(a), rgb(b)]; return p && q ? '#' + p.map((x, k) => Math.round(x * n / 100 + q[k] * (1 - n / 100)).toString(16).padStart(2, '0')).join('') : all; });
    if (next === out) break;
    out = next;
  }
  return out;
}

const PRESENTATION = new Set(['fill', 'stroke', 'stroke-width', 'stroke-dasharray', 'opacity', 'color', 'font-size', 'font-weight', 'text-anchor', 'letter-spacing', 'stroke-linecap', 'stroke-linejoin']);
const KEPT = new Set(['class', 'data-id', 'data-kind', 'data-group', 'data-floor', 'data-link', 'data-state']);
const SKIP = new Set(['glow', 'hit', 'fold']); // what only answers the reader
function writer(rules, themeVars, rtl, useIcon) {
  const varsOf = (e) => { const own = {}; for (let p = e; p; p = p.parent) for (const k in p.vars) own[k] ??= p.vars[k]; return own; };
  return function write(e) {
    if (e.classes.some((c) => SKIP.has(c))) return '';
    const css = {}, own = {};
    for (const r of rules) if (applies(e, r.parts)) for (const [k, v] of r.decls) {
      if (k.startsWith('--')) e.vars[k] = v;
      else if (k === 'font') Object.assign(css, { 'font-weight': /^\d+/.exec(v)?.[0], 'font-size': /([\d.]+)px/.exec(v)?.[1] });
      else css[k] = v;
    }
    if (css.display === 'none') return '';
    const vars = { ...themeVars, ...varsOf(e) };
    for (const [k, v] of Object.entries(e.attrs)) if (v !== '' && (!k.startsWith('data-') || KEPT.has(k)) && !/^(role|tabindex|aria-)/.test(k)) own[k] = /^(fill|stroke)$/.test(k) ? colour(v, vars) : v;
    for (const [k, v] of Object.entries(css)) if (PRESENTATION.has(k)) own[k] = colour(v, vars).replace(/(\d)px$/, '$1');
    // A filter that only fades is an opacity; the others stay filters.
    const fade = /^opacity\(([\d.]+)\)$/.exec(css.filter || '');
    if (fade) own.opacity = rnd((own.opacity ?? 1) * fade[1] * 10) / 10; else if (css.filter && css.filter !== 'none') own.style = `filter:${css.filter}`;
    if (rtl) delete own['letter-spacing'];
    if (e.tag === 'text') own['font-family'] = FONT;
    if (e.tag === 'use' && !useIcon(own.href.slice(1))) return '';
    const text = e.text === null ? '' : esc(css['text-transform'] === 'uppercase' ? String(e.text).toUpperCase() : e.text);
    return `<${e.tag}${Object.entries(own).map(([k, v]) => ` ${k}="${esc(v)}"`).join('')}>${text}${e.kids.map(write).join('')}</${e.tag}>`.replace(/><\/(?:path|rect|circle|ellipse|use)>$/, '/>');
  };
}

// The scene of a page's baked data: its view, the slots of a step, the line each wire runs on in a step, and the place of a chip.
export function scene3d(data, theme = 'light', icons = symbols()) {
  if (!data.scene) throw new Error('export: --view 3d needs a diagram with the 3D view. Fix: add "features": ["3d"] to the spec (layered and deployment diagrams)');
  const vars = data.vars[theme], rtl = !!data.rtl, usedIcons = new Set();
  const useIcon = (id) => !!icons[id] && !!usedIcons.add(id);
  const root = new El('html', { class: 'v3', 'data-theme': theme }), el = (tag, a, parent, text) => new El(tag, a, parent || root, text ?? null);
  const markerAttrs = (k) => { const e = endsOf(data.edgeKinds[k]); return { ...(e.end !== 'none' ? { 'marker-end': `url(#m-${k}-end)` } : {}), ...(e.start !== 'none' ? { 'marker-start': `url(#m-${k}-start)` } : {}) }; };
  const lengthOf = (pts) => pts.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0);
  const drawWire = (x, pts) => { x.e.querySelector('path').setAttribute('d', rounded(pts)); };
  const { compose, defs, css } = drawer3d({ DATA: data, el, endsOf, markerAttrs, lengthOf, drawWire, press() {}, folded: () => new Set(), groupById: Object.fromEntries(data.groups.map((g) => [g.id, { dataset: {} }])) });
  const s = compose(data.scene), view = s.view, badges = new El('g', {}, root);
  const write = writer(rulesOf(`${read('style.css')}\n${moreCss()}\n${css}`), vars, rtl, useIcon);
  const pill = (b, x, y, top) => {
    const w = data.badgeW[b], g = new El('g', { class: `bdg ${b}`, transform: `translate(${rnd(x)} ${rnd(y)})` }, badges);
    new El('rect', { width: w, height: 16, rx: 8, y: top }, g); new El('text', { x: rnd(w / 2), y: top + 12 }, g, data.badgeLabels[b]);
    const out = write(g); badges.kids.pop(); return out;
  };
  const foldsAt = (step) => shownFolds(data.groups, step, new Set(data.groups.filter((g) => (g.closed || []).includes(step)).map((g) => g.id)));
  // The line of each wire in a step: cut at a closed boundary, or null between two parts of the same one.
  const paths = (step) => { const shut = foldsAt(step);
    return new Map(data.edges.map((ed) => { const a = foldedIn(data.groups, shut, ed.a), b = foldedIn(data.groups, shut, ed.b);
      return [ed.id, hiddenEdge(data.groups, shut, ed.a, ed.b) ? null : a || b ? s.wireOf(ed, a, b) : s.linesOf[ed.id]]; })); };
  // The same rules as renderStep (export.mjs) and the page for what a step shows, dims and marks.
  function slots(step) {
    const st = data.steps[step - 1], shut = foldsAt(step), hid = hiddenIds(data.groups, shut), lines = paths(step), out = [];
    const usedE = new Set(), usedN = new Set((st.chips || []).map((c) => c.node)), byId = new Map(data.nodes.map((n) => [n.id, n]));
    for (const j of st.journeys || []) for (const [id] of j.hops) { const e = data.edges.find((x) => x.id === id); usedE.add(id); usedN.add(e.a); usedN.add(e.b); }
    const story = storyOf(data, step - 1), at = story ? data.stories.indexOf(story) : null, away = (x) => at !== null && !(x.in || []).includes(at);
    for (const e of s.L.groups.kids) {
      const id = e.attrs['data-group'], g = data.groups.find((x) => x.id === id);
      if (!g) { out.push([`floor ${e.attrs['data-floor']}`, write(e)]); continue; }
      e.toggle('shut3', shut.has(id)); e.attrs['data-state'] = 'on';
      out.push([`group ${id}`, groupShown(g, step) && !hid.groups.has(id) ? write(e) : null]);
    }
    for (const ed of data.edges) {
      const { e } = s.wires[ed.id], pts = lines.get(ed.id), all = [stateOf(ed, step), nodeState(data, byId.get(ed.a), step), nodeState(data, byId.get(ed.b), step)];
      if (!pts || away(ed) || all.includes('off')) { out.push([`edge ${ed.id}`, null]); continue; }
      drawWire({ e }, pts); if (ed.label) s.labelAt(ed, pts);
      e.attrs['data-state'] = all.includes('ghost') ? 'ghost' : 'on'; e.toggle('dim', !!st.focus && !usedE.has(ed.id));
      const b = st.linkBadges?.[ed.id], [px, py] = b ? pointAt(pts, ed.badgeAt) : [];
      out.push([`edge ${ed.id}`, write(e) + (b ? pill(b, px - data.badgeW[b] / 2, py, -8) : '')]);
    }
    const marks = [];
    for (const e of s.L.nodes.kids) {
      const n = byId.get(e.attrs['data-id']), state = nodeState(data, n, step), b = badgeAt(data, n, step), p = s.parts[n.id];
      if (state === 'off' || hid.nodes.has(n.id)) { out.push([`node ${n.id}`, null]); marks.push([`badge ${n.id}`, null]); continue; }
      e.attrs['data-state'] = state; e.toggle('changed', b === 'changed'); e.toggle('failed', b === 'failed');
      e.toggle('dim', (!!st.focus && !usedN.has(n.id) && b !== 'failed') || away(n));
      out.push([`node ${n.id}`, write(e)]);
      marks.push([`badge ${n.id}`, b ? pill(b, rtl ? p.x + 6 : p.x + p.w - data.badgeW[b] - 6, p.y, -12) : null]);
    }
    return { slots: out, badges: marks };
  }
  const markers = () => Object.entries(data.edgeKinds).flatMap(([k, v]) => { const e = endsOf(v); return ['end', 'start'].filter((w) => e[w] !== 'none').map((w) => markerMarkup(`m-${esc(k)}-${w}`, e[w], colour(v.color, vars), vars['--bg'], w)); }).join('');
  // The place of a chip: over the part itself, one row above the other, kept inside the picture.
  const chipAt = (id, w, row) => { const p = s.parts[id]; return [Math.max(view[0] + 4, Math.min(view[0] + view[2] - w - 4, p.cx - w / 2)), p.y + p.h - 42 - row * 21]; };
  return { view, slots, paths, chipAt, defs: () => markers() + defs + [...usedIcons].map((id) => icons[id]).join('') };
}

// One step as a standalone SVG, like renderStep draws the flat one.
export function renderStep3d(data, step, icons = symbols(), theme = 'dark', scene = scene3d(data, theme, icons)) {
  const [x, y, w, h] = scene.view, st = data.steps[step - 1], got = scene.slots(step), body = [...got.slots, ...got.badges].map(([, m]) => m || '').join('');
  const title = [data.title, storyOf(data, step - 1)?.title, st.title].filter(Boolean).join(' - ');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${w} ${h}" width="${w}" height="${h}" role="img"${svgSide(data)}><title>${esc(title)}</title>${st.caption ? `<desc>${esc(st.caption)}</desc>` : ''}`
    + `<defs>${scene.defs()}${data.rtl ? `<style>${SVG_CSS}</style>` : ''}</defs><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${data.vars[theme]['--bg']}"/>${body}</svg>\n`;
}
