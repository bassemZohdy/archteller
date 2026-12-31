# Backlog

Open work only. Finished tasks are in [`CHANGELOG.md`](CHANGELOG.md) under the release that shipped them, with their task ids; the current state and the working rules are in [`HANDOFF.md`](HANDOFF.md).

Ids continue from the changelog. The next free id is 250.

## Open

- [ ] **TASK-090** (chore): Renew `NPM_TOKEN` when it expires. It is a granular npm token that may only stage packages; the maintainer publishes by approving them with 2FA. A release run that npm refuses in the staging step means it expired or lost access: generate a new one and update the repository secret. Trusted publishing would replace the token; it is set up on the settings page of an existing package, and must be used within 2 days. Check: the next release run stages both packages.
- [ ] **TASK-162** (chore, maintainer): Clean up the old plugin listing, after TASK-209. The maintainer decided on 2026-12-30 to submit ArchTeller as a new plugin and not to wait for the appeal of the old one (case CASE-2A7A520E, sent 2026-12-20, no reply seen by 2026-12-27). Once ArchTeller is live: delist arch-storyboard in the portal, then remove `directory/claude/arch-storyboard` and what `HANDOFF.md` says about it. Until then the folder stays as it is. Check: the portal shows arch-storyboard as delisted.
- [ ] **TASK-206** (chore, maintainer): Deprecate `arch-storyboard` and `opencode-arch-storyboard` on npm with a message that names the new packages; do not unpublish them, because the live plugin runs the old one. The maintainer said yes on 2026-12-30. It needs their npm login: the token of the repository may only stage. Check: `npm view arch-storyboard deprecated` shows the message, and the package still works.
- [ ] **TASK-207** (feat, optional): Put the examples gallery at `archteller.bassem.dev`. Check: the page and three examples open there.
- [ ] **TASK-208** (chore): Update links to the old name in the maintainer's other repositories. Check: a search of clones of those repositories finds none.
- [ ] **TASK-209** (chore, maintainer): Submit `directory/claude/archteller` as a new plugin in the developer portal. It waits for 0.1.16 (decided by the maintainer on 2026-12-31): the plugin on `main` describes the longer wires of TASK-249, which 0.1.15 does not have. 0.1.16 is prepared, staged and published only after a separate yes of the maintainer; the plugin goes when `npm view archteller version` says 0.1.16. See "Before the new submission" in `HANDOFF.md`. Check: the portal shows ArchTeller as live.
- [ ] **TASK-245** (feat, optional): The page's own words in Persian, Hebrew and Urdu (now English there), and the headings that are made from a CALM file (Facts, Controls, Interfaces) in Arabic as well; or a field in the spec that gives them for any language. Check: a page in Persian shows no English button.
- [ ] **TASK-248** (feat, not started; the maintainer wants to discuss it first): Draw a CALM file that has no flow and no decision, in place of refusing it: a static page, or pages, with the architecture and its descriptions and no steps. Asked for by the maintainer on 2026-12-31. It changes the decision of 2026-12-25 (TASK-186) that such a file is refused, and makes an exception to "Static diagrams with no story in steps" below. To settle: one page or several; what the page shows in place of the step controls and the caption; what `export` and `verify` do with it; whether a second file can ask for it. The page of a detailed architecture without a flow already shows all its parts in one step, which may be a start. Check: `build` of a CALM file without flows or decisions writes a page with all its parts and descriptions.

## Not planned

Kept here so they are not proposed again; the reasons are in `docs/plans/PROJECT.md`.

- An editor UI, and video export. (GIF export was listed here until `scripts/gif.py` added it in TASK-149.)
- Search, free zoom and pan, and perspectives; Dagre and force layouts. (Zooming between a boundary and what is inside it came into scope with TASK-177.)
- Static diagrams with no story in steps.
- From the 3D sample (TASK-183): a WebGL library, a phone screen inside the picture, and remembering the reader's theme. A mode that hides everything but the picture, for presenting, waits until someone asks for it.
