# ArchTeller project plan

## Goal

ArchTeller (formerly arch-storyboard) builds an animated, stepped diagram as one offline HTML file: architecture (current to target), process flows, state machines, sequence diagrams, timelines, entity-relationship and class diagrams, swimlanes, deployment views, trees and mind maps. archnime is archived.

## Scope

A diagram type is in scope when it can be told as a story in steps. The archnime features that served a stepped storyboard (SVG export, the interview, semantic validation) were carried over and are done.

## Out of scope

Search, free zoom and pan, and perspectives; Dagre and force layouts; video export; an editor UI; static diagrams with no story. Process flows, state machines and sequence diagrams were brought into scope on 2026-11-30. GIF export, first listed here, came into scope on 2026-12-13 as `scripts/gif.py`: a README or a chat shows a GIF inline, where it cannot run the page. Class, entity-relationship and timeline (Gantt-style) diagrams, first listed here as static types, came into scope in 1.2.0 as stepped stories, with swimlanes, deployment views, trees and mind maps; so did disclosure, as boundaries that fold.

## Decisions

- Decision taken 2026-12-30 (TASK-242, TASK-243): a page in Arabic, Persian, Hebrew or Urdu runs from right to left. The finished picture is mirrored as numbers and the texts are drawn after that, so the layout, its checks and every left-to-right page stay as they are. The words of the page are in the four languages since 2026-12-31 (TASK-245); a language read from right to left without words of its own keeps the English ones.
- Decision taken 2026-12-30 (TASK-238): the Claude plugin runs the ArchTeller that the user installed and never fetches a package. It costs people one install, and it is what the plugin directory asks of a plugin without Verified status.
- Decision taken 2026-12-30 (TASK-216, ADR 0001): ArchTeller aims to cover all of CALM 1.4; every feature is drawn, shown as text or named in a warning. What CALM has no field for goes in CALM's `metadata` when it is about the architecture, one documented key at a time, and in the second file when it is about the telling. This widens the decisions of 2026-12-25 and 2026-12-29, which read only `wire-type`. What FINOS ships is reused before anything is built: its command line for checks and patterns, its `calm` skill for writing CALM files, its schema for tests; no more of FINOS is copied than ADR 0002 allows. The spec stays the step between a CALM file and the page. Interfaces show behind one flag, port and protocol by default; ADRs show as links; patterns only validate; five metadata keys are read beside `wire-type` (ADR 0001); FINOS's C4 mapping and icons are copied with their license (ADR 0002); a CALM decorator is an optional form of the second file. The rule is `docs/adr/0001-calm-extras-metadata-or-second-file.md`, the plan `docs/plans/TASK-216-calm-coverage.md`.
- Decision taken 2026-12-29 (TASK-215): an example stays only when it shows something no other does. Twelve that repeated others were removed and five were added for cases without one. The numbers are not reused, so links to the others keep working. Seldom used fields (`titleTop`, `gapNode`, `parts`) are covered by tests, not by an example.
- Decision taken 2026-12-29 (TASK-213): Spread is worked out in the page from the finished picture, without a second layout, so it costs no build time and the first picture stays the one the build checked. It is left out where a place has a meaning: sequence, timeline, swimlane and tree.
- Decision taken 2026-12-29 (TASK-210, TASK-211): the 3D view is a diagram of its own, a stack of floors (tiers) with the boundaries as boxes on them, drawn in plain SVG from a fixed camera. The flat diagram runs sideways and the 3D one down, because a turned flat picture was not what a reader who asks for 3D expects, and a second way to set parts apart makes it more compact. `floors` in the spec names the tiers. Of CALM's metadata only `wire-type` is read, so that wires differ by type; everything else CALM has no place for stays in the second file.
- Decision taken 2026-12-28 (TASK-198): arch-storyboard becomes ArchTeller, and its first release is 0.1.12. The old command goes, without a fallback; the spec format does not change. The plan is `docs/plans/TASK-198-archteller-rename.md`.
- Decision taken 2026-12-25 (TASK-186): a CALM file may be the source of an architecture diagram, beside today's spec, which stays the one format of our own. A CALM file without a flow was refused until 2026-12-31; since then its page is a picture at rest (TASK-248, asked for by the maintainer). What CALM has no place for goes into a second file, not into CALM's metadata. The plan is `docs/plans/TASK-186-calm.md`.
- Decision taken 2026-12-24 (TASK-182): one diagram may tell several stories, picked from a menu, for layered and deployment diagrams. The build places the cards, and only the links of the chosen story are drawn. The design is in `docs/plans/TASK-182-several-stories.md`.
- Decision taken 2026-12-24 (TASK-183): spoken captions and a 3D view are optional page features, chosen when a diagram is generated, so other pages do not carry them. The page limit is 100 KB, 150 KB with stories and 250 KB with the 3D view. A WebGL library stays out. The evaluation is in `docs/plans/TASK-183-3d-and-voice.md`.
- Decision taken 2026-12-23 (TASK-177): a step may draw a boundary closed and zoom to it, so one picture tells the C4 levels of a system; free zoom stays out. The evaluation, with what was dropped, is in `docs/plans/TASK-177-c4-agentic.md`.
- Decision recorded 2026-12-11 (release 1.2.0): timeline, entity-relationship, class, swimlane, deployment and tree (mind map) diagrams are in scope, each told in steps; a picture larger than one screen opens at natural size and scrolls in place of failing the build; the page limit went from 60 KB to 100 KB for folding, following and the picture modes; a spec is treated as untrusted input (escaped text, hex colours, identifier kind names).
- Decision taken 2026-11-30: light and dark themes, node shapes, process flows, state machines and sequence diagrams are in scope; the code limit went from 700 to 1000 to 2000 lines for them, and the 60 KB page limit stays.
- Decision taken 2026-11-30: examples use generic names only (no organisation or product names), live in one `examples/` folder ordered from simplest to fullest, and are the test inputs.
- Decision taken 2026-11-29: arch-storyboard continues and archnime is archived. The lean limits in `docs/RESULT.md` still hold (`SKILL.md` at most 150 lines, build and runtime code at most 2000 lines, raised from 700 on 2026-11-30); an export script counts outside the runtime the way `verify.py` does. Confirm each executable check when the task is started.

## Revisions

- 2027-01-01 · Version 0.1.16 prepared (TASK-252): longer wires, still pages for CALM files without a flow, the page's words in four languages; the scope change is TASK-248 in the decision of 2026-12-25 above.
- 2026-12-31 · Version 0.1.15 prepared (TASK-247): right-to-left pages with Arabic words, recordings of the 3D view, four other examples; the decision of 2026-12-30 on TASK-242 above.
- 2026-12-31 · Right-to-left pages, recordings of the 3D view and four other examples on `main`, not released (TASK-241 to TASK-244), then checked and documented (TASK-246); the scope change is the decision of 2026-12-30 above.
- 2026-12-30 · Version 0.1.14 prepared (TASK-240): full coverage of CALM 1.4, `export --spec`, a Claude plugin that installs nothing; the decisions of 2026-12-30 above.
- 2026-12-30 · Five rounds of clean-up and five of documentation before 0.1.14 (TASK-239); no scope change.
- 2026-12-30 · Full coverage of CALM 1.4 on `main`, not released (TASK-216 to TASK-235), then a clean-up of the repository and its documents (TASK-236); the scope change is the decision of 2026-12-30 above.
- 2026-12-29 · Version 0.1.13 prepared: the 3D view as a stack, Spread, wire types from CALM metadata and 38 examples; the decisions of 2026-12-29 above.
- 2026-12-28 · Renamed to ArchTeller, version 0.1.12 prepared; no scope change.
- 2026-12-26 · Version 1.7.0 prepared: CALM timelines, sequence diagrams of a CALM flow and flows from files of their own, `hidden` steps for links and boundaries and the badge `gone`; no scope change.
- 2026-12-25 · Version 1.6.0 prepared: several stories on one diagram, CALM files as a source, card details, the route in words, voice and the 3D view as optional features, and lighter pages; the scope changes are the decisions of 2026-12-24 and 2026-12-25 above.
- 2026-12-23 · Version 1.5.0 prepared: a warning for unknown spec fields, `verify` in Firefox and WebKit, Node 22 as the minimum, the fixes of the second audit, and C4 levels in one picture (closed boundaries and zoom, TASK-177), which brings zooming between a boundary and what is inside it into scope.
- 2026-12-18 · Version 1.4.1 prepared: exported frames are checked (`exports` gate); GIF export is listed as in scope.
- 2026-12-15 · Version 1.4.0 prepared: checkpoints, focus, nested boundaries, document export profile and wrapped captions; no scope change.
- 2026-12-14 · Version 1.3.1 prepared: a folded boundary keeps its wires to the outside; no scope change.
- 2026-12-13 · Version 1.3.0 prepared: journey routing, schema and diff fixes from pull request #1, with `diff --full` and `--json`; no scope change.
- 2026-12-12 · Release 1.2.1. `TODO.md` now holds open tasks only; every finished task is in `CHANGELOG.md` under its release, with its id.
- 2026-12-11 · Goal, scope and decisions brought in line with release 1.2.0; the completed work is summarised in `CHANGELOG.md` and the open items are in `HANDOFF.md`.
- 2026-12-02 · Closed the three open questions by recording the evidence already in the repo and by running the `--png` export on this machine; no task tree or scope change.
- 2026-11-29 · Merged origin/main into main before the first push · the carry-over tasks written on origin as FEAT-001, DOC-002 and TASK-003 clashed with the completed and drained FEAT-001 and TASK-003, so they are renumbered as new roots FEAT-004, TASK-005 and TASK-006; the originals' text is kept in git history (commit c7ad0cc).
