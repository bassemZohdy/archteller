# Backlog

Open work only. Finished tasks are in [`CHANGELOG.md`](CHANGELOG.md) under the release that shipped them, with their task ids; the current state and the working rules are in [`HANDOFF.md`](HANDOFF.md).

Ids continue from the changelog. The next free id is 256.

## Open

Checked on 2027-01-02: no finished task is missing from `main`, whose CI is green, and the four below are still open. Three wait for the maintainer, in the order of "Plan with the maintainer" in `HANDOFF.md`; TASK-255 waits for the next release. The state of the plugin is only in the developer portal, which a session cannot see.

- [ ] **TASK-162** (chore, maintainer): Clean up the old plugin listing, after TASK-209. The maintainer decided on 2026-12-30 to submit ArchTeller as a new plugin and not to wait for the appeal of the old one (case CASE-2A7A520E, sent 2026-12-20, no reply seen by 2026-12-27). Once ArchTeller is live: delist arch-storyboard in the portal, then remove `directory/claude/arch-storyboard` and what `HANDOFF.md` says about it. Until then the folder stays as it is. Waits for TASK-209. Check: the portal shows arch-storyboard as delisted.
- [ ] **TASK-209** (chore, maintainer): Submit `directory/claude/archteller` as a new plugin in the developer portal. 0.1.16, which it waited for, is on npm since 2027-01-02, so it can go; `claude plugin validate` passes. What to enter is in "Submitting, field by field", why in "Before the new submission", in `HANDOFF.md`. Check: the portal shows ArchTeller as live.
- [ ] **TASK-250** (chore, maintainer): Open the examples at `archteller.bassem.dev`. The workflow `gallery` is ready (TASK-207) and starts by hand. To do, once: Settings, Pages, Source "GitHub Actions"; a DNS record `CNAME archteller` to `bassemzohdy.github.io`; the custom domain on the same settings page; then Actions, gallery, Run workflow. Its build steps were tried on 2027-01-01: all 41 examples open from the list. On 2027-01-02 Pages is still off and the workflow has not run. Check: the page and three examples open there.
- [ ] **TASK-255** (docs, with the next release): Say `export --view 3d` (TASK-254) in `references/spec-schema.md`, beside the `"3d"` feature, and drop the sentence in `README.md` that says 0.1.16 does not have it. Not before: the plugin on `main` must describe what is on npm. Check: both say the same, and the release that has it is on npm.

## Not planned

Kept here so they are not proposed again; the reasons are in `docs/plans/PROJECT.md`.

- An editor UI, and video export. (GIF export was listed here until `scripts/gif.py` added it in TASK-149.)
- Search, free zoom and pan, and perspectives; Dagre and force layouts. (Zooming between a boundary and what is inside it came into scope with TASK-177.)
- Static diagrams with no story in steps, except the page of a CALM file that has none (TASK-248).
- From the 3D sample (TASK-183): a WebGL library, a phone screen inside the picture, and remembering the reader's theme. A mode that hides everything but the picture, for presenting, waits until someone asks for it.
