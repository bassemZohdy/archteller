// Runs ELK. The searches of layout.mjs, picture.mjs and spacing.mjs come back to pictures they have laid out before; the same graph always
// gives the same layout, so it is worked out once.
import ELK from 'elkjs/lib/elk.bundled.js';

const done = new Map();
// The graph with places, as ELK returns it; each caller gets its own copy.
export async function runElk(graph) {
  const key = JSON.stringify(graph);
  if (!done.has(key)) done.set(key, JSON.stringify(await new ELK().layout(graph)));
  return JSON.parse(done.get(key));
}
