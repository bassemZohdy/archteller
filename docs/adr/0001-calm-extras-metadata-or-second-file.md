# ADR 0001: What CALM has no field for goes in its metadata or in the second file

- Status: accepted, 2026-12-30, by the maintainer
- Widens: the decisions of 2026-12-25 (TASK-186) and 2026-12-29 (TASK-210, TASK-211) in `docs/plans/PROJECT.md`, which read only `wire-type` from CALM's metadata
- Plan that uses it: [`docs/plans/TASK-216-calm-coverage.md`](../plans/TASK-216-calm-coverage.md)

## Context

ArchTeller takes a CALM file as its input and aims to support whatever CALM supports. Some of what a diagram needs has no field in CALM 1.4. Until now one rule decided where it went: everything goes in the second file, except `wire-type`, which is read from the metadata of a relationship (TASK-211), because the kind of a connection describes the architecture itself.

Full coverage of CALM brings more such cases, and they are of two kinds: facts about the system, and choices about how to tell it.

## Decision

Where a fact goes is decided in this order:

1. **CALM has a field for it: use that field.** For example the protocol of a connection goes in an interface, as CALM 1.4 says, not in metadata.
2. **It is about the architecture: it goes in CALM's `metadata`**, of the node, relationship, flow or architecture it describes. `wire-type` is the first such key.
3. **It is about the telling: it goes in the second file.** Titles and captions of steps, chips, badges of a story that did not happen, failure stories, pacing, colours, legend, layout and page features.

A fact is about the architecture when it stays true whatever picture is made of the file, and another CALM tool or reader of the architecture could use it. A step title fails that test: in metadata it would be a change of the architecture for everyone who uses the file. That reason, from 2026-12-25, still holds for everything in point 3.

The spec stays the step in between (confirmed by the maintainer, 2026-12-30): the CALM file and the second file are turned into an ArchTeller spec, and the page is drawn from that spec, like any other page.

Rules for the keys:

- ArchTeller reads only the metadata keys it documents, in `references/calm.md`. Every other key is left alone, and no warning is given about it, because metadata belongs to the file's owner.
- A new key comes with a task, its entry in `references/calm.md`, a validator message for a wrong value, and a test. It is a plain kebab-case name, like `wire-type`.
- A key never holds text for the page that is not about the system, and the second file may override how a key is drawn (as `edgeKinds` does for `wire-type`), but never its value.
- CALM does not check metadata. If a key is shared with other tools, a CALM standard or decorator schema may check it later; that is a separate decision.

## Keys read

| Key | On | Drawn as | Since |
|---|---|---|---|
| `wire-type` | relationship | the look of the wire and its legend entry | TASK-211, 2026-12-29 |
| `owner` | node | a line in its panel | TASK-232, 2026-12-30 |
| `business-criticality` | node | a line in its panel | TASK-232, 2026-12-30 |
| `data-classification` | node | a line in its panel | TASK-232, 2026-12-30 |
| `technology` | node | the line under its title; the node type moves to its panel | TASK-232, 2026-12-30 |
| `tier` | node | its floor in the 3D view; `floors` in the second file orders and titles the floors | TASK-232, 2026-12-30 |

The maintainer chose these five on 2026-12-30. The first three are the names FINOS's metadata guide uses, so files written by FINOS's `calm` skill draw as they are.

## Consequences

- The rule of 2026-12-25 "not in CALM's metadata" now holds for presentation only. Architecture facts may be read from metadata, one documented key at a time.
- Every CALM feature in the coverage plan names one of three ways: read from CALM, read from a metadata key, or extended by the second file.
- A key that is hard to place (architecture or telling) is decided by the maintainer before its task starts.
