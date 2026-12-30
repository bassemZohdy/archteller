// TASK-226: the order of a CALM timeline's moments. Without a predecessor the list is the order. With one the moments make a tree: each is
// compared with the moment it follows, an alternative that was not taken comes before the one that was, and a moment that is only proposed or
// was rejected is never shown as something that happened. The checks are those the CALM 1.4 schema describes and cannot make.
import { closest } from './unknown-fields.mjs';
import { flat, text } from './calm-info.mjs';

const STATUS = ['proposed', 'chosen', 'rejected'];
const stop = (d) => (/[.!?]$/.test(d) ? d : `${d}.`);

// moments: as written, each with raw (the object) and place (its path); current: the index of the current moment or -1. Returns the moments in the
// order they are shown, each with prev (the index in that order of the moment it follows, -1 for the first) and state: 'past', 'now',
// 'planned', 'proposed', 'rejected', 'aside' (an alternative without a decision) or '' when nothing says what is now; and the new current.
export function orderMoments(moments, current, report) {
  for (const m of moments) {
    const { raw, place: at } = m;
    if (raw.predecessor !== undefined) {
      if (!text(raw.predecessor)) report(`${at}.predecessor`, 'must be the unique-id of a moment', 'name the moment this one follows');
      if (raw.predecessor === m.id) report(`${at}.predecessor`, 'names the moment itself', 'name the moment this one follows');
      if (!moments.some((x) => x.id === raw.predecessor)) {
        const near = closest(raw.predecessor, moments.map((x) => x.id));
        report(`${at}.predecessor`, `"${raw.predecessor}" is not the unique-id of a moment`, near ? `use "${near}", the closest unique-id of a moment` : 'use the unique-id of a moment of this timeline');
      }
    }
    if (raw['decision-status'] !== undefined && !STATUS.includes(raw['decision-status'])) report(`${at}.decision-status`, `unknown status "${flat(raw['decision-status'])}"`, `use ${STATUS.join(', ')}, or leave it out`);
    if (raw['decision-reason'] !== undefined && typeof raw['decision-reason'] !== 'string') report(`${at}.decision-reason`, 'must be a string', 'say why in a sentence, or leave it out');
  }
  const index = new Map(moments.map((m, i) => [m.id, i])), tree = moments.some((m) => m.raw.predecessor !== undefined);
  const up = moments.map((m, i) => (tree ? index.get(m.raw.predecessor) ?? -1 : i - 1));
  const roots = up.flatMap((u, i) => (u < 0 ? [i] : []));
  if (roots.length > 1) report(`${moments[roots[1]].place}.predecessor`, `"${moments[roots[1]].id}" and "${moments[roots[0]].id}" have no predecessor; when one moment has one, every moment but the first needs it`, 'name the moment this one follows');
  const wayUp = (i) => { const out = [i]; for (let u = up[i]; u >= 0; u = up[u]) { if (out.includes(u)) return null; out.push(u); } return out; };
  moments.forEach((m, i) => { if (!wayUp(i)) report(`${m.place}.predecessor`, 'the moments follow each other in a loop', 'let one moment have no predecessor, and every other lead back to it'); });
  const main = new Set(current >= 0 ? wayUp(current) : []);
  for (const i of main) if (!['chosen', undefined].includes(moments[i].raw['decision-status'])) report(`${moments[i].place}.decision-status`, `"${moments[i].id}" is ${moments[i].raw['decision-status']}, but current-moment follows from it, so it happened`, 'write "chosen" or leave decision-status out');
  // Parents first; of the moments that follow one, the way to the current moment and what was chosen come last, so that the story goes on there.
  const weight = (i) => (main.has(i) ? 2 : moments[i].raw['decision-status'] === 'chosen' ? 1 : 0), order = [];
  const walk = (i) => { order.push(i); up.flatMap((u, k) => (u === i ? [k] : [])).sort((a, b) => weight(a) - weight(b) || a - b).forEach(walk); };
  if (tree) walk(roots[0]); else order.push(...moments.keys());
  const at = new Map(order.map((i, k) => [i, k])), states = new Map();
  // A moment that follows a proposed or rejected one shares its fate, unless it says that it is rejected itself.
  const stateOf = (i) => {
    const own = moments[i].raw['decision-status'], before = up[i] >= 0 ? states.get(up[i]) : '';
    if (own === 'rejected' || before === 'rejected') return 'rejected';
    if (own === 'proposed' || before === 'proposed') return 'proposed';
    if (current < 0) return '';
    if (i === current) return 'now';
    if (main.has(i)) return 'past';
    return wayUp(i).includes(current) ? 'planned' : own === 'chosen' ? 'planned' : 'aside';
  };
  for (const i of order) states.set(i, stateOf(i));
  return { moments: order.map((i) => ({ ...moments[i], prev: up[i] < 0 ? -1 : at.get(up[i]), state: states.get(i) })), current: current < 0 ? -1 : at.get(current) };
}

// Whether a moment tells what is or was: the picture takes its names and places from these first.
export const isReal = (m) => m.state !== 'proposed' && m.state !== 'rejected' && m.state !== 'aside';

const LEAD = { now: ['Now', ', since'], planned: ['Planned', ', from'], proposed: ['Proposed', ', from'], rejected: ['Rejected', ', planned from'], aside: ['An alternative', ', from'] };
// The caption of a moment's step: when (now, planned, from a date) or what was decided, the description, and the reason of the decision.
// Nothing to say gives the name.
export function captionOfMoment(m, title) {
  const [word, date] = LEAD[m.state] ?? [], d = m.valid;
  const when = word ? `${word}${d ? `${date} ${d}` : ''}.` : d ? `From ${d}.` : '';
  const desc = flat(m.description), reason = text(m.raw['decision-reason']) ? `Why: ${stop(flat(m.raw['decision-reason']))}` : '';
  return [when, desc && stop(desc), reason].filter(Boolean).join(' ') || `${title}.`;
}
