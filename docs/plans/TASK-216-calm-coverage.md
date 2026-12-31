# TASK-216: full coverage of CALM 1.4

Plan, written 2026-12-30 and revised the same day to reuse what FINOS ships; built the same day (TASK-216 to TASK-235, released in 0.1.14, see the changelog). The aim, set by the maintainer: ArchTeller supports whatever CALM supports. Each CALM feature is drawn, shown as text, or named in a warning; none is left out without a word. Where CALM has no field for something, [ADR 0001](../adr/0001-calm-extras-metadata-or-second-file.md) says where it goes. The tasks were taken one at a time; what each one brought is in the changelog.

## The schema

CALM 1.4 (tag `v1.4` of `finos/calm-schema`, npm `@finos/calm-schema@1.4.0`, 2026-12-12) is the latest release; nothing was committed after it by 2026-12-30. The `2026-03` draft in `finos/architecture-as-code` is older than 1.4 (it still has `protocol`) and is to be deleted there, so it is not a target. What 1.4 changed that matters here:

- `protocol` left the relationship: the protocol is an interface of the node, and a `connects` names that interface in its `source` or `destination`.
- A flow in a file of its own has a schema, with `architecture-url`.
- A timeline may branch: `predecessor`, `decision-status` (proposed, chosen, rejected) and `decision-reason`.
- A decorator's `applies-to` is optional, and `target-type` may be `flow`.

## Reuse before building

Decided 2026-12-30: what FINOS already ships for CALM is reused, and ArchTeller builds only what draws and tells. ArchTeller is a skill for pictures and stories; writing and checking CALM files is the job of FINOS's own tools.

| FINOS ships | What it is | How ArchTeller reuses it |
|---|---|---|
| `@finos/calm-cli` (npm, Apache-2.0) | `validate`, `generate` (an architecture from a pattern), `docify`, `template`, `init-ai` | `validate` in CI (TASK-216), and with a pattern before the build (TASK-231); `generate` named in the message that refuses a pattern alone. Run through `npx`, never a dependency of the package: it is 5 MB and brings Mermaid and a browser driver. |
| the `calm` skill (`calm init-ai -p claude`, also Codex, OpenCode, Copilot and others) | guides for writing architectures, nodes, relationships, interfaces, metadata, controls, flows, patterns, standards, timelines, moments and decorators | ArchTeller's skill sends the user there to write or fix a CALM file (TASK-235); our docs keep only what ArchTeller reads. |
| the architecture-discovery skill (calm.finos.org) | a CALM file from a codebase | named in the skill beside the `calm` skill (TASK-235). |
| `@finos/calm-schema` (npm, Apache-2.0) | the schema of each release | a dev dependency for tests: every field of a release is listed (TASK-217) and the released versions known (TASK-218). |
| `finos/calm-schema` examples and standards (Apache-2.0) | example interfaces and timelines; the C4 mapping, deployment and control-evaluation standards | field names, shapes and test inputs, fetched in the test run or read from a file the user passes, not copied (TASK-220, TASK-226, TASK-229, TASK-230). |
| `@finos/calm-diagram`, `@finos/calm-models` | CALM Hub's renderer, node-type icons and colours; the TypeScript model | not on npm. The icons and colours are copied by ADR 0002 (TASK-230); our renderer and layout stay. |

What is still ours: everything that is drawn or played, the second file, our validator messages, the interface filter, the timeline tree checks (FINOS's tools do not do them yet), and the safety rules.

Some FINOS guides still name schema 1.3 and the relationship `protocol` that 1.4 removed. Where ArchTeller points to them, it says so.

### Licensing

ArchTeller is MIT; FINOS's repositories are Apache-2.0 (the `shared` package of `finos/architecture-as-code` says ISC in its `package.json`). Running FINOS's command line, installing its skill or using its schema as a dev dependency puts nothing of FINOS in our package, so it adds no duty. A copy of a FINOS file in this repository would have to keep the Apache-2.0 license text and FINOS's notice ("This product includes software developed at the Fintech Open Source Foundation") and mark what we changed, and it is against the rule in `HANDOFF.md` to never copy a FINOS file. So we refer and fetch. The one exception, decided 2026-12-30 by [ADR 0002](../adr/0002-copy-finos-c4-mapping-and-icons.md): the default C4 mapping and the node-type icons are copied into `assets/finos/`, with FINOS's license, notice and a record of source, version and changes (TASK-230).

## How each feature is covered

Ways: **CALM** (read from the CALM file), **metadata** (a documented key in CALM's metadata, ADR 0001), **second file** (presentation, laid over the CALM file).

| CALM feature | Before this plan | Way | Task |
|---|---|---|---|
| node `unique-id`, `name`, `node-type`, `description` | drawn | CALM | done |
| `composed-of`, `deployed-in` | drawn as boundaries | CALM | done |
| `connects`, `interacts` | drawn as wires | CALM | done |
| relationship `metadata.wire-type` | drawn | metadata | done (TASK-211) |
| embedded `flows`, transitions, `direction` | played as stories | CALM, titles in the second file | done |
| timeline `moments`, `current-moment`, `valid-from`, moment `detailed-architecture` | played, one step a moment | CALM, titles in the second file | done |
| flow documents listed in the second file | played | second file | done (TASK-196) |
| every CALM check, not only what is drawn | `calm validate` suggested, never run | CALM's own tool | TASK-216 |
| fields read but left out | left out without a word | warning | TASK-217 |
| `$schema` | not read | CALM | TASK-218 |
| relationship `description` | left out | CALM | TASK-219 |
| node `interfaces`, interfaces named by `connects`, 1.3 `protocol` | left out for safety | CALM, a flag in the second file (port and protocol by default) | TASK-220 |
| `controls` of the architecture, nodes, relationships and flows; flow `requirement-url` | left out | CALM (text only) | TASK-221 |
| `adrs` of the architecture and of moments | left out | CALM, as links | TASK-222 |
| node `details.detailed-architecture`, `details.required-pattern` | left out | CALM | TASK-223 |
| `options` (decisions) | warned, not drawn | CALM, titles in the second file | TASK-224 |
| flow document `architecture-url` | not read | CALM | TASK-225 |
| timeline `predecessor`, `decision-status`, `decision-reason` | left out without a word | CALM | TASK-226 |
| flows inside the moments of a timeline | not played | CALM | TASK-227 |
| a changed interface, control or detail in a timeline | no badge | CALM | TASK-228 |
| decorators; the deployment and control-evaluation standards; evidence | refused | CALM | TASK-229 |
| the C4 mapping standard 1.1, node-type icons | not read | CALM standard, looks in the second file | TASK-230 |
| patterns | refused | used only to validate, with `calm validate -p` | TASK-231 |
| metadata keys `owner`, `business-criticality`, `data-classification`, `technology`, `tier` | left out | metadata | TASK-232 |
| any other metadata key | left out | left alone, a new key only by ADR 0001 | none |
| the second file as a CALM decorator | no | optional form; our spec stays the main one | TASK-233 |
| several flows as sequence diagrams on one page | one flow a page | CALM, second file | TASK-234 |
| writing a CALM file | a few lines in `references/calm.md` | FINOS's `calm` skill | TASK-235 |

## The spec in between

The CALM file and the second file are converted into an ArchTeller spec, and the page is drawn from it (confirmed by the maintainer, 2026-12-30). So the layout and the page know nothing of CALM; the validator and the build use it only to name the place in the CALM file in a message, and to list what reaches the page. The conversion is in `scripts/calm-spec.mjs`, `calm-second.mjs` and `calm-timeline.mjs`, called from `read-spec.mjs`.

## Safety, for every task

- No address is followed by the build: `$schema`, `definition-url`, `requirement-url`, `config-url`, `architecture-url` and `detailed-architecture` with a web address stay text, or are refused where a file must be read. ADRs are the one kind shown as links (decided 2026-12-30): only `http` and `https`, opened by the reader, never fetched. Local paths only, from the file's own folder, as today.
- Interfaces follow one flag in the second file (decided 2026-12-30): by default port and protocol show and the host is hidden; `none` hides every detail; `all` shows the host too. Secret-like fields never show.
- Text from CALM reaches the page as text (`textContent` or the escaped `DATA` block), like any spec text.
- A page is made to be shared. Whatever reaches it that was left out before (interfaces, control and ADR names) is listed by the build, so the author can read it before sharing.

## Order

1. TASK-216 and TASK-217: cheap, and they protect what is there.
2. TASK-218, TASK-219, TASK-221, TASK-222: safe text and links.
3. TASK-220 and TASK-235.
4. TASK-226, TASK-224, TASK-227: alternatives and history, which suit a story.
5. TASK-223, TASK-225, TASK-228, TASK-229, TASK-230, TASK-234.
6. TASK-231, TASK-232, TASK-233.

## Decisions of the maintainer (2026-12-30)

- TASK-220: interfaces behind one flag in the second file: port and protocol by default with the host hidden, `none` or `all`.
- TASK-222: ADRs are shown as links.
- TASK-230: FINOS's default C4 mapping and node-type icons are copied, by ADR 0002.
- TASK-231: patterns are used only to validate, never drawn.
- TASK-232: the metadata keys `owner`, `business-criticality`, `data-classification`, `technology` and `tier` are read.
- TASK-233: the second file may also be a CALM decorator, as an option; our spec stays the main form.

Nothing is open. The tasks are built one at a time, when the maintainer picks them.
