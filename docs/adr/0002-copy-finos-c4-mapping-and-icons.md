# ADR 0002: Copy FINOS's C4 mapping and node-type icons, with their license

- Status: accepted, 2026-12-30, by the maintainer
- Narrows: the rule in `HANDOFF.md` to never copy a FINOS file into this repository
- Task: TASK-230, built 2026-12-30; plan in [`docs/plans/TASK-216-calm-coverage.md`](../plans/TASK-216-calm-coverage.md)

## Context

TASK-230 needs two things FINOS has and does not publish on npm: the default mapping of the C4 mapping standard 1.1 (`finos/calm-schema`, `standards/c4/calm-default.c4-mapping.json`, tag `standard-c4-v1.1`, under 1 KB) and the node-type icons and colours of `@finos/calm-diagram` (`finos/architecture-as-code`, `calm-diagram/src/packs/`, about 77 KB of TypeScript for the core, AWS, Azure, GCP, Kubernetes, AI, messaging, identity and other packs). The icons say in their source that they are original works, not the official icons of the cloud providers. Both are Apache-2.0; ArchTeller is MIT. Asking every user to pass the mapping file, and drawing our own icons, would leave ArchTeller looking unlike CALM Hub for the same file.

## Decision

These files are copied, as data, into one folder of their own, `assets/finos/`:

- the files as they are, or converted to JSON with nothing else changed;
- FINOS's Apache-2.0 `LICENSE` and its `NOTICE` ("This product includes software developed at the Fintech Open Source Foundation (https://www.finos.org/)"), next to them;
- a `SOURCE.md` that names, for each file, the repository, the path, the tag or commit it came from and its version, and every change we made (Apache-2.0 asks that a changed file says so).

Both npm packages carry the folder with its `LICENSE` and `NOTICE`, and `README.md` names it. The Claude plugin holds only Markdown and draws nothing itself, so it does not carry the folder. The rule in `HANDOFF.md` becomes: never copy a FINOS file, except into `assets/finos/` by this ADR.

## Consequences

- A page carries only the icons of the node types it draws, so the page limits do not move.
- Updating a copy is a task of its own: take the new version, update `SOURCE.md`, run the tests.
- Examples still use generic names only, and no other FINOS file (schemas, examples, guides, skills) is copied: those are referred to or fetched, as the plan says.
