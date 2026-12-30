// TASK-230: the files copied from FINOS (assets/finos, ADR 0002): the icon and colour of each CALM node type, as CALM Hub draws it, and the
// default C4 mapping. A page or an SVG carries only the icons it draws.
import { readFileSync } from 'node:fs';

const load = (name) => JSON.parse(readFileSync(new URL(`../assets/finos/${name}`, import.meta.url), 'utf8'));
let types;
const all = () => { if (!types) { const d = load('node-types.json'); types = { byType: new Map([...d.packs.flatMap((p) => p.nodes), ...d.otherTypes].map((n) => [n.typeId, n])), aliases: new Map(Object.entries(d.aliases)), fallback: d.fallbackColor }; } return types; };
const PREFIX = 'calm-';
const nameOf = (typeId) => PREFIX + typeId.replace(/[^a-z0-9-]/g, '-');
export const iconNames = () => [...all().byType.keys()].map(nameOf);

// The look of a node type: { color, icon } with the icon's name, or the fallback colour and no icon for a type FINOS does not know.
export function lookOfType(type) {
  const { byType, aliases, fallback } = all(), key = type.toLowerCase(), entry = byType.get(aliases.get(key) ?? key);
  return entry ? { color: entry.color.border, icon: nameOf(entry.typeId) } : { color: fallback };
}

let drawn;
// The <symbol> of each icon by its id in the page (i-calm-service), made from the icon's own SVG: its attributes go on a group.
export function finosSymbols() {
  drawn ??= Object.fromEntries([...all().byType.values()].map((n) => {
    const [, attrs, body] = /^<svg([^>]*)>([\s\S]*)<\/svg>$/.exec(n.icon), id = `i-${nameOf(n.typeId)}`;
    const box = /viewBox="([^"]+)"/.exec(attrs)[1], rest = attrs.replace(/ (width|height|viewBox)="[^"]*"/g, '');
    return [id, `<symbol id="${id}" viewBox="${box}"><g${rest}>${body}</g></symbol>`];
  }));
  return drawn;
}

export const DEFAULT_MAPPING = /^https:\/\/calm\.finos\.org\/standards\/c4\/1\.[01]\/calm-default\.c4-mapping\.json$/;
export const defaultMapping = () => load('calm-default.c4-mapping.json');
