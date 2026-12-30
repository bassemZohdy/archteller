// Badges that only some pages use (TASK-226, TASK-229): the state of a decision and of a deployment. A page or a step's SVG carries the
// label, the width and the style of the ones it draws, so every other page stays as it was. style.css has the six usual ones.
const pill = (name, fill, line, ink, dash = '') => `.bdg.${name} rect{fill:var(${fill})${line ? `;stroke:var(${line})` : ''}${dash ? ';stroke-dasharray:3 2' : ''}}.bdg.${name} text{fill:var(${ink})}`;
export const MORE = {
  proposed: ['PROPOSED', pill('proposed', '--bg', '--acc', '--acc', true)],
  rejected: ['REJECTED', pill('rejected', '--bg', '--mute', '--sub', true)],
  pending: ['PENDING', pill('pending', '--bg', '--mute', '--sub')],
  'in-progress': ['IN PROGRESS', pill('in-progress', '--bg', '--acc', '--acc')],
  completed: ['DEPLOYED', pill('completed', '--ok', '', '--oki')],
  'rolled-back': ['ROLLED BACK', pill('rolled-back', '--bg', '--new', '--ghi')],
};
export const MORE_LABELS = Object.fromEntries(Object.entries(MORE).map(([k, [label]]) => [k, label]));
// The style rules of the badges in names (all of them when it is left out), one line each.
export const moreCss = (names = Object.keys(MORE)) => Object.keys(MORE).filter((k) => [...names].includes(k)).map((k) => MORE[k][1]).join('\n');
// The badges a spec or a baked page can show, on cards and on links, by name.
export function badgesUsed(data) {
  const out = new Set((data.badgeRules || []).map((r) => r.badge));
  for (const s of data.steps) for (const map of [s.badges, s.linkBadges]) Object.values(map || {}).forEach((b) => out.add(b));
  for (const n of data.nodes) Object.values(n.badges || {}).forEach((b) => out.add(b));
  return out;
}

// ---- badges on links (TASK-228) ----
// Where the badge of a link stands: the share of its way, from its start, at which the badge touches nothing that is taken, nearest to the
// middle; null when it touches something everywhere. taken: boxes { x, y, w, h }.
const TRIES = [0.5, 0.45, 0.55, 0.4, 0.6, 0.35, 0.65, 0.3, 0.7, 0.25, 0.75, 0.2, 0.8];
export const BADGE_H = 16;
export function pointAt(pts, share) {
  const lens = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]));
  let rest = lens.reduce((a, b) => a + b, 0) * share;
  for (let i = 0; i < lens.length; i++) {
    if (rest <= lens[i] && lens[i] > 0) { const k = rest / lens[i]; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k]; }
    rest -= lens[i];
  }
  return pts[pts.length - 1];
}
export function badgeShare(pts, w, taken) {
  const free = ([x, y]) => !taken.some((b) => x - w / 2 < b.x + b.w && b.x < x + w / 2 && y - BADGE_H / 2 < b.y + b.h && b.y < y + BADGE_H / 2);
  return TRIES.find((s) => free(pointAt(pts, s))) ?? null;
}
