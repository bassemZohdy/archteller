// Small checks and constants that the validator and the CALM readers share. This module imports nothing, so any other may import it.

// A layered diagram with one step in which nothing moves (TASK-248): a picture at rest, so its page has no player and it may have no link.
export const atRest = (s) => (s.diagram ?? 'layered') === 'layered' && !s.stories && s.steps?.length === 1 && !s.steps[0]?.journeys?.length;
export const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
export const text = (v) => typeof v === 'string' && v.trim().length > 0; // a string with something in it
export const flat = (s) => String(s).replace(/\s+/g, ' ').trim(); // on one line

// The tones of a status chip and of a line of info.
export const TONES = ['def', 'ok', 'warn', 'idle'];

// The mark of a spec made from a CALM file: an enumerable symbol key, so `{...spec}` keeps it while Object.keys and JSON ignore it.
export const CALM = Symbol.for('archteller.calm');
