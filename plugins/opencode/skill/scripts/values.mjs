// Small checks and constants that the validator and the CALM readers share. This module imports nothing, so any other may import it.

export const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
export const text = (v) => typeof v === 'string' && v.trim().length > 0; // a string with something in it
export const flat = (s) => String(s).replace(/\s+/g, ' ').trim(); // on one line

// The tones of a status chip and of a line of info.
export const TONES = ['def', 'ok', 'warn', 'idle'];

// The mark of a spec made from a CALM file: an enumerable symbol key, so `{...spec}` keeps it while Object.keys and JSON ignore it.
export const CALM = Symbol.for('archteller.calm');
