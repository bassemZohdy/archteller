# RESULT — ArchTeller skill

The source checkout, measured on 2026-12-31 on the version after 0.1.15, with longer wires, still pages and three more languages (TASK-245, TASK-248, TASK-249). The record of the first runs (November 2026: requirements, change test, cold-start runs) was removed on 2026-12-30; it is in this file at the tag `v0.1.13`.

## Current state (2026-12-31, after 0.1.15)

Forty-one examples (four of 0.1.14 that repeated others went, and four came), each rebuilt and run through `scripts/verify.py` in headless Chromium on Linux at 1280 px, in the light and the dark theme. Every one passes every hard gate (`"ok": true`, `"failed": []` in its `verify.json`). Six examples tell several stories (44, 45, 47, 51, 54 and 55); there every story passes the gates by itself, and the table gives its shortest and its longest loop.

| Example | Diagram | HTML | Loop at 1× | Opens | Smallest text | Page scroll | Pause diff |
|---|---|---|---|---|---|---|---|
| 01-monolith-to-services | Architecture | 86.6 KB | 48.4 s | fit | 12 px | 0 px | 0.0 |
| 02-batch-to-streaming | Architecture | 85.4 KB | 53.3 s | fit | 12 px | 0 px | 0.0 |
| 03-building-access-policy | Architecture | 87.2 KB | 61.9 s | fit | 12 px | 0 px | 0.0 |
| 04-smart-city-agent | Architecture | 128.2 KB | 66.6 s | natural size | 12 px | 0 px | 0.0 |
| 05-refund-process-flow | Process flow | 84.6 KB | 65.7 s | fit | 12 px | 0 px | 0.0 |
| 06-order-state-machine | State machine | 82.3 KB | 61.2 s | fit | 12 px | 0 px | 0.0 |
| 07-checkout-sequence | Sequence | 78.0 KB | 51.7 s | fit | 12 px | 0 px | 0.0 |
| 08-release-pipeline | Architecture | 81.9 KB | 58.4 s | fit | 12 px | 0 px | 0.0 |
| 09-retry-sequence | Sequence | 77.7 KB | 47.0 s | fit | 12 px | 0 px | 0.0 |
| 10-project-timeline | Timeline | 77.7 KB | 48.0 s | fit | 12 px | 0 px | 0.0 |
| 11-shop-data-model | Entity | 81.4 KB | 47.0 s | fit | 12 px | 0 px | 0.0 |
| 12-payment-classes | Class | 82.6 KB | 55.0 s | fit | 12 px | 0 px | 0.0 |
| 13-support-handoff | Swimlane | 76.1 KB | 75.5 s | fit | 12 px | 0 px | 0.0 |
| 14-deployment-regions | Deployment | 106.3 KB | 85.9 s | fit | 12 px | 0 px | 0.0 |
| 15-product-areas | Tree | 77.6 KB | 48.3 s | fit | 12 px | 0 px | 0.0 |
| 16-mind-map | Mind map | 77.1 KB | 58.6 s | fit | 12 px | 0 px | 0.0 |
| 25-org-chart-tree | Tree | 77.3 KB | 57.8 s | fit | 12 px | 0 px | 0.0 |
| 31-pull-request-review | Swimlane | 76.0 KB | 59.9 s | fit | 12 px | 0 px | 0.0 |
| 33-conference-plan | Timeline | 80.2 KB | 53.4 s | fit | 12 px | 0 px | 0.0 |
| 34-library-classes | Class | 83.3 KB | 77.7 s | fit | 12 px | 0 px | 0.0 |
| 35-data-platform | Architecture | 85.9 KB | 52.2 s | natural size | 12 px | 0 px | 0.0 |
| 37-retail-schema | Entity | 85.0 KB | 53.5 s | fit | 12 px | 0 px | 0.0 |
| 39-download-states | State machine | 83.9 KB | 61.0 s | natural size | 12 px | 0 px | 0.0 |
| 40-chat-agent | Architecture | 85.0 KB | 45.1 s | fit | 12 px | 0 px | 0.0 |
| 41-agent-c4-levels | Architecture (C4) | 90.2 KB | 61.6 s | fit | 12 px | 0 px | 0.0 |
| 42-agent-decision-loop | Process flow and state machine | 86.3 KB | 46.7 s | fit | 12 px | 0 px | 0.0 |
| 43-agent-token-hops | Architecture | 85.5 KB | 57.8 s | fit | 12 px | 0 px | 0.0 |
| 44-shop-stories | Architecture, 4 stories | 97.0 KB | 12.9–21.6 s a story | fit | 12 px | 0 px | 0.0 |
| 45-calm-shop | Architecture from a CALM file, 3 stories | 99.6 KB | 3.9–15.1 s a story | fit | 12 px | 0 px | 0.0 |
| 46-calm-history | Architecture from a CALM timeline | 117.9 KB | 20.0 s | fit | 12 px | 0 px | 0.0 |
| 47-calm-sequence | Sequences from two CALM flows, 2 stories | 91.5 KB | 9.8–16.0 s a story | fit | 12 px | 0 px | 0.0 |
| 48-cloud-move | Architecture (3D) | 110.7 KB | 75.4 s | natural size | 12 px | 0 px | 0.0 |
| 49-arabic-clinic | Architecture, Arabic | 85.6 KB | 38.9 s | fit | 12 px | 0 px | 0.0 |
| 50-event-contracts | Architecture | 81.5 KB | 35.8 s | fit | 12 px | 0 px | 0.0 |
| 51-calm-clinic | Architecture from a CALM file, 2 stories | 97.7 KB | 4.7–13.8 s a story | fit | 12 px | 0 px | 0.0 |
| 52-calm-branches | Architecture from a CALM timeline with branches | 90.1 KB | 43.0 s | fit | 12 px | 0 px | 0.0 |
| 53-calm-c4 | C4 levels from a CALM file | 93.3 KB | 28.9 s | fit | 12 px | 0 px | 0.0 |
| 54-lost-region | Deployment, 3 stories | 92.9 KB | 13.5–19.4 s a story | fit | 12 px | 0 px | 0.0 |
| 55-nightly-data | Architecture, 3 stories | 92.1 KB | 14.8–23.5 s a story | fit | 12 px | 0 px | 0.0 |
| 56-incident-review | Timeline | 79.7 KB | 35.2 s | fit | 12 px | 0 px | 0.0 |
| 57-arabic-checkout | Sequence, right to left | 79.8 KB | 51.7 s | fit | 12 px | 0 px | 0.0 |
| change test (04 plus a sixth service and a seventh step) | Architecture | 131.7 KB | 78.3 s | natural size | 12 px | 0 px | 0.0 |

On all forty-one: Back, Next and jumps work while playing; 0 console errors and 0 external requests from `file://`; two rebuilds hash the same as the delivered page; both themes apply from the URL, the button switches and the header controls follow; the boundaries tried (up to three per page) fold and expand; no exported frame cuts text or a boundary. Text is 12 px at 1920 px as well. Four examples are larger than the stage and open at natural size (04, 35, 39 and the flat diagram of 48); following the packet applies to two of them (`35-data-platform` and `48-cloud-move`) and is also verified on `tests/fixtures/large-diagram.json`, in CI on every push. Six pages, one of them with stories and one in Arabic, pass the same gates in Firefox and in WebKit in CI on every push: every gate except the rebuild check, which does not depend on the browser.

| Limit | Target | Now |
|---|---|---|
| Build and runtime code (build, layout, runtime, CSS, template, theme, metrics, validator, closed boundaries and journey resolver) | ≤ 2000 lines | 2000 (1995 in 0.1.14) |
| Every file in `scripts/` except `verify.py`, with the diagram-type modules and the tooling | not limited | 9262 |
| `SKILL.md` | ≤ 150 lines | 64 |
| Largest example page | ≤ 100 KB; 150 KB with stories; 250 KB with the 3D view | 93.3 KB (53); 99.6 KB with stories (45); 128.2 KB with the 3D view (04) |
| Loop at 1× | 45–90 s (a target, not a gate) | 20.0–85.9 s; six short ones are under 45 s (46, 49, 50, 52, 53, 56); the stories of 44, 45, 47, 51, 54 and 55 are short on purpose |
| Node tests | all pass | 1160 of 1160, with Python, Playwright and Chromium at hand |

The code limit was 700 lines at the original run (661 used). It was raised to 1000 for themes and to 2000 for shapes, flows and sequence diagrams; both raises are in the CHANGELOG. The page limit was 60 KB until the page gained boundary folding, packet following, the picture modes and the screen-reader outline; the pages grew from about 37 KB to about 51 KB, and the largest example passed 60 KB. In 1.6.0 every page grew by about 9 KB for the card panel, the links to a card and the route of a step in words; examples 04 and 14 grew more, because they also carry the 3D view.

Since the figures of 2026-11-30 the verifier gained an exit code and a `failed` list, and the validator a structural pass: 50,085 mutated specs produced no crash, and 720 mutated specs that were still valid all built and loaded with no page error.

Evidence: `examples/*/verify.json`, `examples/*/screenshots/` (light) and `screenshots/dark/`, `tests/change-test-output/`.

## Engineering review after 1.2.1

### Diagram correctness

In the original builder, the last declared edge for an unordered node pair won every lookup. That sent an access request backwards over the reply wire in example 03. In example 13, the final successful hand-off used the return path labelled “not solved”. Both pages passed offline and visual checks because the wires existed. The updated validator resolves each hop once, before layout. It checks the step's visibility, prefers the declared direction and reports ambiguous parallel links. The player consumes those same hops.

| Example | Previous loop | Corrected loop | Regression check |
|---|---:|---:|---|
| Building access | 47.8 s | 56.5 s | Requests use `a_p` and the return uses `p_a` even after reversing link order |
| Support hand-off | 82.3 s | 75.5 s | The final hop uses `l8` to reach Done |

Three examples kept one crossing each, in batch-to-streaming, building access and refund processing; no example gained one. The counts of every example today are in its `verify.json`, and a test holds them. Geometry checks cannot establish that a path expresses the author's intent. Use explicit link ids to distinguish same-direction alternatives.

### Authoring and review

The old schema test inspected field names and skipped type-specific requirements. A Draft 7 check of the previous schema rejected examples 10–16 because those diagrams compute card sizes or supply empty subtitles. The suite now compiles the shipped schema with Ajv and validates every example. The CLI still checks relationships between ids, step visibility, layout and timing references. Ajv is a test dependency only.

The default comparison remains focused on diagram parts. Use `diff --full --json` when captions, journeys, settings or ordering matter. Steps are positional, so inserting one can change several reported positions. The comparison reports authored fields and does not predict the rendered layout.

### Verification and remaining risks

- A rebuild that changes the HTML now clears the prior verification verdict. Tests also compare each committed page against a fresh build so keyboard tests cannot silently exercise older code.
- Browser checks exercised keyboard focus, folded groups, step descriptions, pause, restart and the offline page. The accessibility assertions inspect the DOM and keyboard behavior. A manual screen-reader session remains separate.
- The production audit returned zero findings. The development audit reported 15 moderate and one high through the OpenCode dependency chain. TASK-091 brought it to zero, and TASK-251 again after new advisories (see the changelog). No transitive major versions were forced.

## Not tested / not claimed

- Safari itself and browsers on phones (six pages run through the same gates in Firefox and in WebKit, the engine of Safari, on every push), a text-size gate below 1280 px (narrower widths have layout tests for the controls only), real 1× wall-clock loop (loop length is summed and cross-checked at 8×), full frame-by-frame visual review (one frozen time per step was inspected).
- Text contrast in the light theme is not measured by the verifier; only the derived kind, link and packet colours are tested for 3:1.
- Shapes are checked for text width by the validator, not for text overflowing a curved edge.
- Sequence diagrams have no notes. Activation bars and alt/loop/opt frames (`FEAT-027`) have the verifier and tests as their evidence.
- Arbitrary free-form graphs beyond the examples; the building access example is evidence for a cycle, a group and mixed ports, not proof for every graph.
- An editor UI and video export are out of scope and not added. Per-step SVG and PNG export and the provider plugin wrappers are covered by `tests/export.test.mjs` and `tests/plugin-folder.test.mjs`, not by the measurements above; the frames of a GIF are checked by the `exports` gate.
