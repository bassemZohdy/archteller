// The 3D diagram on the page (TASK-185, TASK-210): a stack of floors, on the same steps, drawn by draw3d.mjs. Inlined into the runtime after
// that file, only when the spec lists "3d". It uses the runtime's scope.
// Switching swaps the elements and sizes the runtime plays on (nodeById, edgeById, groupById, the view), then draws the step again at
// the same time, so the step, the clock, the folds and the open card carry over.
(() => {
const root3 = document.documentElement;
// Only the layers of the diagram on screen are in the page; an empty comment keeps the place of the others.
const keep = (e) => ({ e, spot: document.createComment('') });
const flatLayers = ['groups', 'frames', 'bars', 'edges', 'nodes'].map((k) => keep(layer(k)));
const press = (e, what, id) => { const fn = () => (what === 'group' ? toggleGroup(id) : openId === id ? closeCard() : showCard(id)); e.addEventListener('click', fn); e.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); ev.stopPropagation(); fn(); } }); };
const { compose, pulled, defs, css } = drawer3d({ DATA, el, groupById, endsOf, markerAttrs, lengthOf, drawWire, press, folded: () => folded });
$('#defs').insertAdjacentHTML('beforeend', defs);
html('style', {}, document.head, css);
let scene = compose(window.__storyboard.spread?.() ? pulled(DATA.scene) : DATA.scene);
const btn = html('button', { type: 'button', id: 'view3d', 'aria-pressed': 'false', title: 'Switch between the 3D and the flat diagram (key 3)' }, null, '3D view');
$('#fit').after(btn);
let on3 = false;
const KEYS = ['e', 'glow', 'x', 'y', 'w', 'h', 'cx', 'up'], pick = (o, keys) => Object.fromEntries(keys.map((k) => [k, o[k]]));
// The flat diagram as it is now, to come back to.
const flatNow = () => ({ view: DATA.view.slice(), parts: Object.fromEntries(DATA.nodes.map(({ id }) => [id, pick(nodeById[id], KEYS)])), wires: Object.fromEntries(DATA.edges.map(({ id }) => [id, pick(edgeById[id], ['e'])])), groups: { ...groupById } });
let flat = null;
HOOK.wire = (ed, fa, fb) => { if (!on3) return null; const pts = fa || fb ? scene.wireOf(ed, fa, fb) : scene.linesOf[ed.id]; if (ed.label) scene.labelAt(ed, pts); return pts; };
HOOK.room = (id) => (on3 ? scene.rooms(id) : null);
// spread.js: move() moves the flat diagram, which has to be the one on screen meanwhile.
HOOK.spread = (move, wide) => { const was = on3; if (was) set3d(false); move(); scene = compose(wide ? pulled(DATA.scene) : DATA.scene); if (was) set3d(true); };
HOOK.folds = () => {
  if (!on3) return;
  for (const [id, { e, hit, strip, whole }] of Object.entries(scene.groups)) {
    const shut = folded.has(id), name = DATA.groups.find((g) => g.id === id).title || id;
    e.classList.toggle('shut3', shut);
    if (hit) { hit.setAttribute('d', shut ? whole : strip); hit.setAttribute('aria-label', `${shut ? 'Expand' : 'Collapse'} ${name} boundary`); }
  }
};
function set3d(v) {
  v = !!v;
  if (v !== on3) {
    on3 = v;
    root3.classList.toggle('v3', on3);
    if (on3) {
      flatLayers.forEach((k) => k.e.replaceWith(k.spot));
      layer('trail').before(scene.L.groups, scene.L.edges);
      layer('chips').before(scene.L.nodes);
      flat = flatNow();
    } else {
      Object.values(scene.L).forEach((e) => e.remove());
      flatLayers.forEach((k) => k.spot.replaceWith(k.e));
    }
    const now = on3 ? { ...scene, groups: pickE(scene.groups) } : flat;
    // The states of the step move over, so nothing fades in again.
    const swap = (o, next) => { const was = o.e; Object.assign(o, next); o.e.dataset.state = was.dataset.state || 'on'; ['dim', 'changed', 'failed', 'sel'].forEach((c) => o.e.classList.toggle(c, was.classList.contains(c))); };
    DATA.nodes.forEach(({ id }) => swap(nodeById[id], pick(now.parts[id], KEYS)));
    DATA.edges.forEach(({ id }) => swap(edgeById[id], { e: now.wires[id].e }));
    DATA.groups.forEach(({ id }) => { const next = now.groups[id]; next.dataset.state = groupById[id].dataset.state || 'on'; groupById[id] = next; });
    [DATA.view, FULL].forEach((a) => a.splice(0, 4, ...now.view));
    root3.style.setProperty('--vw', FULL[2]);
    root3.style.setProperty('--vh', FULL[3]);
    btn.setAttribute('aria-pressed', String(on3));
    btn.textContent = on3 ? '2D view' : '3D view';
    camFrom = FULL; camLast = FULL; click = null; shownView = '';
    if (shown) { redraw(); syncAccess(); reveal(); }
    showView(cameraNow());
    if (openId !== null) dock(openId); // the panel docks to the card as it is now
  }
}
const pickE = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v.e]));
btn.onclick = () => set3d(!on3);
addEventListener('keydown', (e) => { if (e.key === '3' && !e.ctrlKey && !e.metaKey && !e.altKey && !e.target.matches('input,select')) set3d(!on3); });
Object.assign(window.__storyboard, { view3d: () => on3, set3d, view3dBox: () => scene.view.slice() });
// Who asked for 3D gets it at once, the whole of it on a large screen; ?view=2d opens the flat diagram.
if (q.get('view') !== '2d') {
  if (!matchMedia('(max-width:900px)').matches) setMode(false);
  set3d(true);
}
})();
