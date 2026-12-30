# Files copied from FINOS

Copied by [ADR 0002](https://github.com/bassemZohdy/archteller/blob/main/docs/adr/0002-copy-finos-c4-mapping-and-icons.md), under the Apache License 2.0 (`LICENSE`), with the notices of the two repositories (`NOTICE`). The rest of ArchTeller is MIT.

| File | From | Version | Changed by us |
|---|---|---|---|
| `calm-default.c4-mapping.json` | [finos/calm-schema](https://github.com/finos/calm-schema), `standards/c4/calm-default.c4-mapping.json` | tag `standard-c4-v1.1`, commit `319fab813649faaba25632864fa9a6b64acc42d2` | nothing |
| `node-types.json` | [finos/architecture-as-code](https://github.com/finos/architecture-as-code), `calm-diagram/src/packs/` (`definitions/*.ts`, `icons/*.ts`, `style.ts`), Copyright 2024 and 2026 CalmStudio contributors | commit `75285b61852c79f590c41f919f33ac843f173dcf`, each pack `1.0.0` | yes: converted from TypeScript to JSON, values as they are. `packs` is what `getAllPacks()` returns after `initAllPacks()`; `otherTypes`, `aliases` and `fallbackColor` are `OTHER_TYPES`, `ALIASES` and `FALLBACK_COLOR` of `style.ts` |

The icons say in their source that they are drawn by hand and are not the official icons of the cloud providers. When a page or an SVG is made, ArchTeller writes the icon of each node type it draws as an SVG `<symbol>`; the drawing is not changed.

To take a new version: read the files from the new tag or commit, convert the packs in the same way, change this table, and run the tests.
