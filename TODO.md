# Backlog

Open work only. Finished tasks are in [`CHANGELOG.md`](CHANGELOG.md) under the release that shipped them, with their task ids; the current state and the working rules are in [`HANDOFF.md`](HANDOFF.md).

Ids continue from the changelog. The next free id is 252.

## Open

- [ ] **TASK-162** (chore, maintainer): Clean up the old plugin listing, after TASK-209. The maintainer decided on 2026-12-30 to submit ArchTeller as a new plugin and not to wait for the appeal of the old one (case CASE-2A7A520E, sent 2026-12-20, no reply seen by 2026-12-27). Once ArchTeller is live: delist arch-storyboard in the portal, then remove `directory/claude/arch-storyboard` and what `HANDOFF.md` says about it. Until then the folder stays as it is. Check: the portal shows arch-storyboard as delisted.
- [ ] **TASK-206** (chore, maintainer): Deprecate `arch-storyboard` and `opencode-arch-storyboard` on npm with a message that names the new packages; do not unpublish them, because the live plugin runs the old one. The maintainer said yes on 2026-12-30. It needs their npm login: the token of the repository may only stage. Check: `npm view arch-storyboard deprecated` shows the message, and the package still works.
- [ ] **TASK-209** (chore, maintainer): Submit `directory/claude/archteller` as a new plugin in the developer portal. It waits for 0.1.16 (decided by the maintainer on 2026-12-31): the plugin on `main` describes the longer wires of TASK-249, which 0.1.15 does not have. 0.1.16 is prepared, staged and published only after a separate yes of the maintainer; the plugin goes when `npm view archteller version` says 0.1.16. See "Before the new submission" in `HANDOFF.md`. Check: the portal shows ArchTeller as live.
- [ ] **TASK-250** (chore, maintainer): Open the examples at `archteller.bassem.dev`. The workflow `gallery` is ready (TASK-207) and starts by hand. To do, once: Settings, Pages, Source "GitHub Actions"; a DNS record `CNAME archteller` to `bassemzohdy.github.io`; the custom domain on the same settings page; then Actions, gallery, Run workflow. Check: the page and three examples open there.

## Not planned

Kept here so they are not proposed again; the reasons are in `docs/plans/PROJECT.md`.

- An editor UI, and video export. (GIF export was listed here until `scripts/gif.py` added it in TASK-149.)
- Search, free zoom and pan, and perspectives; Dagre and force layouts. (Zooming between a boundary and what is inside it came into scope with TASK-177.)
- Static diagrams with no story in steps, except the page of a CALM file that has none (TASK-248).
- From the 3D sample (TASK-183): a WebGL library, a phone screen inside the picture, and remembering the reader's theme. A mode that hides everything but the picture, for presenting, waits until someone asks for it.
