#!/usr/bin/env node
// TASK-233: writes assets/archteller.decorator.schema.json, the CALM decorator form of a second file, from assets/spec.schema.json. The file is
// complete in itself but for the base decorator of CALM, so that `calm validate` needs nothing else. A test fails when the two drift apart.
// Usage: node scripts/decorator-schema.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const assets = join(dirname(fileURLToPath(import.meta.url)), '../assets');
export function decoratorSchema() {
  const spec = JSON.parse(readFileSync(join(assets, 'spec.schema.json'), 'utf8'));
  const { calm, ...properties } = spec.properties;
  const moved = JSON.parse(JSON.stringify({ properties, definitions: spec.definitions }).replaceAll('"#/definitions/', '"#/$defs/').replaceAll('"#/properties/', '"#/allOf/1/properties/data/properties/'));
  return {
    $schema: 'https://json-schema.org/draft/2020-12/schema',
    $id: 'https://raw.githubusercontent.com/bassemZohdy/archteller/main/assets/archteller.decorator.schema.json',
    title: 'ArchTeller second file as a CALM decorator',
    description: 'How ArchTeller draws a CALM architecture or timeline, written as a CALM decorator: the base decorator of CALM with type archteller, one target and the presentation in data. Made from spec.schema.json by scripts/decorator-schema.mjs.',
    allOf: [
      { $ref: 'https://calm.finos.org/release/1.4/meta/decorators.json#/defs/decorator' },
      {
        type: 'object',
        properties: {
          type: { const: 'archteller', description: 'Must be archteller' },
          target: { type: 'array', minItems: 1, maxItems: 1, items: { type: 'string', pattern: '^[^:\\\\/][^:\\\\]*$' }, description: 'The path, from the folder of this file, of the CALM architecture or timeline to draw' },
          data: { type: 'object', description: 'A second file without calm', not: { required: ['calm'] }, properties: moved.properties },
        },
      },
    ],
    $defs: moved.definitions,
  };
}
export const decoratorSchemaText = () => `${JSON.stringify(decoratorSchema(), null, 1)}\n`;
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) writeFileSync(join(assets, 'archteller.decorator.schema.json'), decoratorSchemaText());
