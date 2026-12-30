// More text for the reader (TASK-219 to TASK-223): sections of info on cards, links, boundaries, stories, steps and the whole diagram. A card
// shows its own, and what its links are for, in its panel. The Details button beside Route opens the rest: this step, this story, the
// diagram and its boundaries. A link with a text opens it by a click on its label or line, or from the panel of a card.
// Inlined after route.js and stories-page.js, only when a page has such text. All text goes in as textContent.
(() => {
html('style', {}, document.head, '#up{color:var(--acc);font-size:12px;white-space:nowrap}#more{height:20px;padding:0 8px;line-height:16px}#panel ul.inf{margin:2px 0 0;padding-left:16px;color:var(--sub)}#panel ul.inf li{margin:2px 0;overflow-wrap:anywhere}#panel .inf b{margin-left:6px;padding:0 6px;border:1px solid var(--line);border-radius:8px;font-size:12px;white-space:nowrap}'
  + '#panel .inf b.t-ok{color:var(--new)}#panel .inf b.t-warn{color:var(--fail)}#panel .inh{margin:12px 0 0;font-size:14px}.edge.say{cursor:pointer}.edge.say path{pointer-events:stroke}');
const has = (x) => !!(x.about || x.info?.length);
// The sections of one thing under each other; head names the thing when several share the panel.
function fill(box, x, head) {
  if (!x || !has(x)) return false;
  if (head) html('h3', { className: 'inh' }, box, head);
  if (x.about) html('p', {}, box, x.about);
  for (const s of x.info || []) {
    if (s.title) html('h3', {}, box, s.title);
    const ul = html('ul', { className: 'inf' }, box);
    for (const it of s.items) {
      const li = html('li', {}, ul), t = it.text || it;
      if (it.href) html('a', /^https?:/i.test(it.href) ? { href: it.href, target: '_blank', rel: 'noopener noreferrer' } : { href: it.href }, li, t); else li.append(t);
      if (it.badge) html('b', { className: 't-' + (it.tone || 'def') }, li, it.badge);
    }
  }
  return true;
}
// A page inside a part leads back to the page it was opened from.
if (DATA.up) $('#title').before(html('a', { id: 'up', href: '../../index.html', title: `Back to ${DATA.up}` }, null, `\u2191 ${DATA.up}`));
const btn = html('button', { id: 'more', type: 'button', title: 'What the diagram says beside the picture (D)', 'aria-expanded': 'false', 'aria-controls': 'panel' }, null, 'Details');
$('#route').after(btn);
const sec = html('section', { id: 'pmore', hidden: true }, panel); // the Details, or one link
const own = html('section', { id: 'pinfo', hidden: true }, null), wires = html('section', { id: 'pwires', hidden: true }, null); // in the panel of a card
$('#pwatch').after(own);
$('#plinks').after(wires);
const edgeName = (ed) => `${who(ed.a)} \u2192 ${who(ed.b)}`;
const drawnEdge = (ed) => !hiddenEdgeOf(ed) && shown.edges[ed.id] !== 'off';
// mode: null (closed), true (the Details) or a link.
let mode = null;
const storyNow = () => (all ? null : DATA.stories?.find((st) => cur >= st.start && cur < st.start + st.count));
function render() {
  const st = DATA.steps[cur], story = storyNow();
  btn.textContent = !all && has(st) ? 'Details \u2022' : 'Details'; // a dot: the shown step has a text of its own
  btn.setAttribute('aria-label', !all && has(st) ? 'Details, with some about this step' : 'Details');
  if (!mode) return;
  sec.replaceChildren();
  if (mode !== true) { ph.textContent = edgeName(mode); fill(sec, mode); return; }
  ph.textContent = 'Details';
  let any = !all && fill(sec, st, `Step: ${st.title}`);
  any = fill(sec, story && { info: story.info }, story && `Story: ${story.title}`) || any;
  any = fill(sec, DATA, DATA.title) || any;
  for (const g of DATA.groups) if (all || groupShown(g, cur + 1)) any = fill(sec, g, g.title || g.id) || any;
  if (!any) html('p', {}, sec, 'Nothing more is said about this step. Open a part to read about it.');
}
const hide = () => { mode = null; sec.hidden = true; btn.setAttribute('aria-expanded', 'false'); };
function open(what) {
  HOOK.card?.(null); // the route gives way
  if (openId !== null) { nodeById[openId].e.classList.remove('sel'); openId = null; syncAccess(); }
  if (S.playing) { setPlaying(false); panelPaused = true; settleOpening(); }
  mode = what;
  for (const s of panel.children) if (s.tagName === 'SECTION') s.hidden = s !== sec;
  panel.hidden = false; panel.scrollTop = 0; document.body.classList.add('sheet'); btn.setAttribute('aria-expanded', String(what === true));
  render();
  ph.focus({ preventScroll: true });
}
function close() {
  const resume = panelPaused;
  hide(); panel.hidden = true; document.body.classList.remove('sheet');
  if (resume) setPlaying(true);
  btn.focus({ preventScroll: true });
}
// Each hook and the Close button keep what route.js and stories-page.js do with them.
const card = HOOK.card, again = HOOK.refresh, more = HOOK.panel, shut = $('#pclose').onclick;
HOOK.card = (id) => { if (mode) hide(); card?.(id); };
HOOK.refresh = () => { again?.(); render(); };
$('#pclose').onclick = () => (mode ? close() : shut());
$('#route').addEventListener('click', () => { if (mode) hide(); }, true);
let key = '';
HOOK.panel = (id) => {
  more?.(id);
  const list = DATA.edges.filter((ed) => (ed.a === id || ed.b === id) && has(ed) && drawnEdge(ed)), now = id + list.map((ed) => ed.id).join(' ');
  if (key === now) { own.hidden = !own.children.length; wires.hidden = !list.length; return; } // rebuilt only on change, so focus survives a step
  key = now;
  own.replaceChildren(); wires.replaceChildren();
  own.hidden = !fill(own, { info: nodeById[id].info });
  wires.hidden = !list.length;
  if (list.length) html('h3', {}, wires, 'What the connections are for');
  for (const ed of list) html('button', { type: 'button', className: 'pbtn', onclick: () => open(ed) }, wires, `${edgeName(ed)}${ed.about ? `: ${ed.about}` : ''}`);
};
for (const ed of DATA.edges) if (has(ed)) {
  const e = edgeById[ed.id].e;
  e.classList.add('say');
  el('title', {}, e, ed.about || edgeName(ed));
  e.addEventListener('click', () => { if (drawnEdge(ed)) open(ed); });
}
btn.onclick = () => (mode === true ? close() : open(true));
addEventListener('keydown', (e) => {
  if (e.target.matches('input,select') || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === 'Escape' && mode) close();
  else if (e.key === 'd') btn.click();
  else if (e.key === 'r' && mode) hide();
}, true);
Object.assign(window.__storyboard, { showDetails: () => open(true), showLink: (id) => { const ed = DATA.edges.find((x) => x.id === id); if (ed && has(ed)) open(ed); } });
})();
