// Right-to-left pages (TASK-242): the finished picture is mirrored as numbers, so every wire, gap and label keeps the place the layout
// gave it, and the texts are drawn after that, so no letter and no arrowhead is ever flipped. The page around the picture turns with
// dir="rtl". The page's code is written for left to right; the few places that know a side are swapped here, for these pages only, so a
// left-to-right page does not change by a byte. Each swap must match exactly once: a change of the runtime that breaks one fails the build.
import { pageWords, badgeWords, docWords, frameWords } from './words.mjs';
import { calmWords } from './languages.mjs';
import { textWidth } from './metrics.mjs';

const RTL_LANGS = ['ar', 'fa', 'he', 'ur'];
export const isRtl = (spec) => (spec.dir ? spec.dir === 'rtl' : RTL_LANGS.includes(String(spec.lang ?? '').split('-')[0]));
const rnd = (v) => Math.round(v * 10) / 10;

// The baked data of a page, mirrored about the middle of its view. A text that starts at x now starts at its right edge.
// made: the titles of the steps come from a CALM file, as From → To: here that arrow points left, whatever script the names are in.
export function mirror(data, lang, made = false) {
  const [vx, , vw] = data.view, at = (x) => rnd(2 * vx + vw - x), box = (o) => { o.x = at(o.x + o.w); };
  for (const g of data.groups) { g.titleX = at(g.titleX ?? g.x + 12); box(g); if (g.label) g.label.x = at(g.label.x); }
  for (const n of data.nodes) { box(n); n.cx = at(n.cx); for (const l of n.lines) l.x = rnd(n.w - l.x); }
  data.edges = data.edges.map((e) => ({ ...e, pts: e.pts.map(([x, y]) => [at(x), y]), ...(e.label ? { label: { ...e.label, x: at(e.label.x + e.label.w) } } : {}) })); // copies: the build still counts crossings on its own
  for (const o of [...data.frames, ...data.bars]) box(o);
  for (const f of data.frames) f.kind = frameWords(lang)[f.kind] || f.kind;
  data.rtl = lang || 'rtl';
  if (made) data.steps = data.steps.map((s) => ({ ...s, title: (s.title.includes(' → ') ? '\u200f' : '') + s.title.replaceAll(' → ', ' \u200f←\u200f ').replace(/ and (\d+) more$/, (_, n) => docWords(lang).more(n)) }));
  if (made) { // the headings and step texts that the reader of the CALM file wrote (TASK-245)
    const say = calmWords(lang), told = (x) => (x.info ? { ...x, info: say.info(x.info) } : x);
    for (const key of ['nodes', 'edges', 'groups', 'steps', 'stories']) if (data[key]) data[key] = data[key].map(told);
    if (data.info) data.info = say.info(data.info);
    data.legend = data.legend.map((k) => (k.label ? { ...k, label: say.key(k.label) } : k));
    data.steps = data.steps.map((s) => ({ ...s, title: say.text(s.title), caption: say.text(s.caption) }));
  }
  const words = badgeWords(lang);
  for (const k of Object.keys(data.badgeLabels)) if (words[k]) { data.badgeLabels[k] = words[k]; data.badgeW[k] = Math.min(data.badgeW[k], textWidth(words[k], 12) + 14); }
  return data;
}

// [what the runtime says, what it says on a right-to-left page]; false at the end: in a file that not every page has.
const SIDES = [
  // a card: the icon and the colour bar stand on the right
  ["x: 11, y: n.h / 2 - 9", "x: n.w - 29, y: n.h / 2 - 9"], ["{ class: 'bar', x: 0, y: 8", "{ class: 'bar', x: n.w - 4, y: 8"],
  ["translate(${rnd(o.x + o.w - w - 6)} ${o.y})", "translate(${rnd(o.x + 6)} ${o.y})"],
  // a boundary: its icon and title start on the right, the fold arrow and the count are on the left
  ["{ href: '#i-' + g.icon, x, y: g.y + 5", "{ href: '#i-' + g.icon, x: x - 15, y: g.y + 5"], ["head); x += 20; }", "head); x -= 20; }"],
  ["transform: `translate(${g.x + g.w - 20} ${stripOf[g.id] + 12})` }, head)", "transform: `translate(${g.x + 20} ${stripOf[g.id] + 12})` }, head)"],
  ["x: g.x + g.w - 26, y: g.titleY", "x: g.x + 26, y: g.titleY"],
  ["`translate(${g.x + g.w - 20} ${stripOf[g.id] + 12})` + (fold ? ' rotate(-90)' : '')", "`translate(${g.x + 20} ${stripOf[g.id] + 12})` + (fold ? ' rotate(90)' : '')"],
  // a frame of a sequence: its tab is on the right
  ["x: f.x + 8, y: f.y - 1", "x: f.x + f.w - 8 - f.tabW, y: f.y - 1"], ["x: f.x + 8 + f.tabW / 2", "x: f.x + f.w - 8 - f.tabW / 2"],
  // the line in the legend, the arrow keys and the swipe
  ["d: 'M1 8H25'", "d: 'M25 8H1'"], ["e.key === 'ArrowRight') move(1)", "e.key === 'ArrowLeft') move(1)"], ["e.key === 'ArrowLeft') move(-1)", "e.key === 'ArrowRight') move(-1)"],
  ["move(dx < 0 ? 1 : -1)", "move(dx < 0 ? -1 : 1)"],
  // the wide picture: a title keeps its distance from the right side of its box (spread.js)
  ["titleX: rnd(x + g.titleX - g.x)", "titleX: rnd(x + rnd(g.w * kx) - (g.x + g.w - g.titleX))", false],
  ["set(e.querySelector('.head use'), { x, y: o.y + 5 })", "set(e.querySelector('.head use'), { x: x - 15, y: o.y + 5 })", false],
  ["x: g.icon ? x + 20 : x, y: o.titleY", "x: g.icon ? x - 20 : x, y: o.titleY", false],
  ["{ x: r - 26, y: o.titleY }", "{ x: o.x + 26, y: o.titleY }", false], ["`translate(${r - 20} ${stripOf[g.id] + 12})`", "`translate(${o.x + 20} ${stripOf[g.id] + 12})`", false],
  // a label of a wire inside a sentence reads in its own direction
  ["` (${c.labels.join(', ')})`", "` (\u2068${c.labels.join(', ')}\u2069)`"], ["`: ${ed.label.text}` : ` (${ed.label.text})`", "`: \u2068${ed.label.text}\u2069` : ` (\u2068${ed.label.text}\u2069)`"],
  ["ed.about ? `: ${ed.about}`", "ed.about ? `: \u2068${ed.about}\u2069`", false],
  // a queue's open end is where its text begins; a step that is wider than the stage starts at its right side
  ["ZM${w - r} 0A${r} ${m} 0 0 0 ${w - r} ${h}`", "ZM${r} 0A${r} ${m} 0 0 1 ${r} ${h}`"], ["dx = axis(r.left, r.right, s.left, s.right)", "dx = -axis(-r.right, -r.left, -s.right, -s.left)"],
  // the 3D diagram (scene3d.mjs lays its columns from the right): the names of the floors and the titles painted on the boxes
  ["[x, y] = flatP(X0, DEPTH / 3, z)", "[x, y] = flatP(X1, DEPTH / 3, z)", false], ["x: f(x - NAME), y: f(y)", "x: f(x + NAME), y: f(y)", false],
  ["flatP(X0, DEPTH / 3, floorZ(r)).map((v, k) => (k || !w ? v : v - NAME - w))", "flatP(X1, DEPTH / 3, floorZ(r)).map((v, k) => (k || !w ? v : v + NAME + w))", false],
  ["{ href: '#i-' + g.icon, y: -11, width: 13", "{ href: '#i-' + g.icon, x: -13, y: -11, width: 13", false], ["{ x: g.icon ? 17 : 0 }", "{ x: g.icon ? -17 : 0 }", false],
  ["`translate(${f(wide + 11)} -3)`", "`translate(${f(-wide - 11)} -3)`", false], ["x: p.title - 5, y: p.y + p.h - 18", "x: p.title - wide - 21, y: p.y + p.h - 18", false],
  ["flatP(p.title + k,", "flatP(p.title - k,", false], ["h, level, title + a]", "h, level, title + b]", false],
];
// The arrows in the words, for a language that words.mjs has no words for: its page keeps the English ones.
const ARROWS = [['&#9664; Back<', '&#9654; Back<'], ['>Next &#9654;<', '>Next &#9664;<'], ["{ t: ' → ' }", "{ t: ' \u200f←\u200f ' }"], ['w.replace(/ → /g', 'w.replace(/ \\u200f←\\u200f /g'], ['`${who(ed.a)} \\u2192 ${who(ed.b)}`', '`\u200f${who(ed.a)} \u200f\u2190\u200f ${who(ed.b)}`', false]];

// Letters of these scripts join, so no space goes between them; a text reads in the direction of its own first letter.
const CSS = `text{unicode-bidi:plaintext}h3,#capmeta,.group text,.node .sh{letter-spacing:0}#addlist button,.pbtn{text-align:start}
#capmeta{margin:0 0 0 8px}#panel :is(p,h2,h3,.inf li,.pbtn){unicode-bidi:plaintext;text-align:right}#clk{text-align:left;direction:ltr}#cps li+li::before{content:"\\2190"}select{padding:5px 9px 5px 22px;background-position:left 7px center,left 12px center}
#addlist li{border-left:0;border-right:3px solid transparent}#addlist li.cur{border-right-color:var(--new)}#prlist{padding:0 18px 0 0}
#panel ul.inf{padding:0 16px 0 0}#panel .inf b{margin:0 6px 0 0}html[dir=rtl] .scene .group .open text{letter-spacing:0}
#panel{right:auto;left:0;border-left:0;border-right:1px solid var(--line)}@media(min-width:901px){#panel.left{right:auto;left:0}#panel.right{left:auto;right:0;border-right:0;border-left:1px solid var(--line)}}
`;
// The exports draw the same picture as plain SVG: the direction stands on the picture itself.
export const SVG_CSS = '\ntext{unicode-bidi:plaintext}.group text,.node .sh{letter-spacing:0}';
export const svgSide = (data) => (data.rtl ? ' direction="rtl"' : '');
const PANEL = [["panel.classList.toggle('left', right && !left)", "panel.classList.toggle('right', left && !right)"],
  ["panel.classList.toggle('left', cards.filter((r) => r.left < s.left + w).length < cards.filter((r) => r.right > s.right - w).length)",
    "panel.classList.toggle('right', cards.filter((r) => r.right > s.right - w).length < cards.filter((r) => r.left < s.left + w).length)"]];

// The page (with its code in it, before the spec's text goes in) turned to right to left.
export function turnPage(html, lang) {
  let out = html.replace(/<html lang="[^"]*"/, (m) => `${m} dir="rtl"`).replace('</style>', () => `${CSS}</style>`);
  for (const [from, to, always = true] of [...SIDES, ...PANEL, ...(pageWords(lang).length ? pageWords(lang) : ARROWS)]) {
    const n = out.split(from).length - 1;
    if (n !== 1 && (always || n)) throw new Error(`rtl.mjs: ${n} places instead of 1 for ${from}`);
    out = out.replace(from, () => to);
  }
  return out;
}
