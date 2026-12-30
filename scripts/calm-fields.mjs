// TASK-217: every field of CALM 1.4 and what ArchTeller does with it, so that no field is left out without a word. The names are those of
// the schema; tests/calm-coverage.test.mjs compares this table with @finos/calm-schema and fails when a release adds a field.
//   USED: read (drawn, shown as text, or a name of the document or of something in it)   OWNER: metadata, which belongs to the owner of the file (ADR 0001)
//   LEFT: known and left out; one warning names the field and the places it is in   a string: the entry that describes the value
const USED = 'used', OWNER = 'owner', LEFT = 'left out';
const as = (def) => ({ def });
export const FIELDS = {
  architecture: { $schema: USED, nodes: as('node'), relationships: as('relationship'), metadata: OWNER, controls: as('controls'), flows: as('flow'), adrs: USED },
  node: { 'unique-id': USED, 'node-type': USED, name: USED, description: USED, details: as('details'), interfaces: as('interface'), controls: as('controls'), metadata: OWNER },
  details: { 'detailed-architecture': USED, 'required-pattern': USED },
  interface: { 'unique-id': USED, 'definition-url': USED, config: USED }, // the interfaces flag says how much of it shows, with a note of its own
  relationship: { 'unique-id': USED, description: USED, 'relationship-type': as('relationship-type'), metadata: OWNER, controls: as('controls') },
  'relationship-type': { interacts: as('interacts'), connects: as('connects'), 'deployed-in': as('containment'), 'composed-of': as('containment'), options: as('decision') },
  interacts: { actor: USED, nodes: USED },
  connects: { source: as('connection'), destination: as('connection') },
  connection: { node: USED, interfaces: USED },
  containment: { container: USED, nodes: USED },
  decision: { description: USED, nodes: USED, relationships: USED, controls: USED },
  controls: as('control'), // a map: the name of each control is a key
  control: { description: USED, requirements: as('control-detail') },
  'control-detail': { 'requirement-url': USED, 'config-url': LEFT, config: LEFT },
  flow: { 'unique-id': USED, name: USED, description: USED, 'requirement-url': USED, transitions: as('transition'), controls: as('controls'), metadata: OWNER },
  'flow-document': { $schema: USED, $id: USED, 'architecture-url': USED, 'unique-id': USED, name: USED, description: USED, 'requirement-url': USED, transitions: as('transition'), controls: as('controls'), metadata: OWNER },
  transition: { 'relationship-unique-id': USED, 'sequence-number': USED, description: USED, direction: USED },
  timeline: { $schema: USED, 'current-moment': USED, moments: as('moment'), metadata: OWNER },
  moment: { 'unique-id': USED, 'node-type': USED, name: USED, description: USED, details: as('moment-details'), interfaces: LEFT, controls: as('controls'), metadata: OWNER,
    'valid-from': USED, adrs: USED, predecessor: LEFT, 'decision-status': LEFT, 'decision-reason': LEFT },
  'moment-details': { 'detailed-architecture': USED, 'required-pattern': USED },
};
// How a warning names the thing a field is on.
const NAMES = { architecture: 'the architecture', 'flow-document': 'the flow file', timeline: 'the timeline', details: 'the details of a part', 'moment-details': 'the details of a moment', node: 'a part',
  interface: 'an interface', relationship: 'a relationship', connection: 'an end of a connects', decision: 'an option', control: 'a control', 'control-detail': 'a requirement of a control', flow: 'a flow', moment: 'a moment' };

const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const PLACES = 3; // places a warning lists; the rest is a count

// The notes of a document: one for each field that is in it and left out, at its first place. Reads own keys only and follows nothing.
// kind: the entry of FIELDS the document is; file: its name, for the message.
export function leftOutNotes(json, kind, file) {
  const found = new Map();
  const walk = (value, def, path) => {
    const fields = FIELDS[def];
    if (Array.isArray(value)) { value.forEach((v, i) => walk(v, def, `${path}[${i}]`)); return; }
    if (!isObj(value)) return;
    if (fields.def) { for (const k of Object.keys(value)) walk(value[k], fields.def, `${path}.${k}`); return; }
    for (const k of Object.keys(value)) {
      const rule = Object.hasOwn(fields, k) ? fields[k] : null; // a key the schema does not define is not ours to judge
      if (rule === LEFT) { const key = `${def}/${k}`, list = found.get(key) ?? []; list.push(`${path}.${k}`); found.set(key, list); }
      else if (isObj(rule)) walk(value[k], rule.def, `${path}.${k}`);
    }
  };
  walk(json, kind, '$');
  return [...found].map(([key, places]) => {
    const [def, field] = key.split('/'), more = places.length - PLACES;
    return { path: places[0], problem: `"${field}" of ${NAMES[def]} is left out of the picture${places.length > 1 ? `, in ${places.length} places: ${places.slice(0, PLACES).join(', ')}${more > 0 ? ` and ${more} more` : ''}` : ''} (in ${file})`,
      fix: 'none needed; the field stays in the CALM file, and the page does not show it' };
  });
}
