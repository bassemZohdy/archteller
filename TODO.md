# Backlog

Open work only. Finished tasks are in [`CHANGELOG.md`](CHANGELOG.md) under the release that shipped them, with their task ids; the current state and the working rules are in [`HANDOFF.md`](HANDOFF.md).

Ids continue from the changelog. The next free id is 241.

## Open

- [ ] **TASK-240** (release): Release 0.1.14, with everything under `[Unreleased]`. Not started: each step marked "yes" waits for the maintainer. How each step is done is in `HANDOFF.md`, "Releasing".
  1. Merge the clean-up (TASK-239). *(yes)*
  2. On a release branch, set 0.1.14 in the four manifests, the lock file, the tests and every `npx archteller@` pin in the README and `plugins/README.md`; date the changelog section and give it one opening sentence a user understands.
  3. Renew the pictures. The GIFs of the 28 oldest examples are from 2026-12-25 and lack the Spread button; the screenshots are current (compared on 2026-12-30, no difference). About 10 minutes, and 15 MB more in the repository. Measure `docs/RESULT.md` again.
  4. Compare with 0.1.13: random specs and CALM files that built with it must still build, except those over the new limits.
  5. Install the packed package in an empty project on Node 22 and run every command; run the plugin's skill once against it.
  6. Pull request, green CI, merge. The merge starts the release. *(yes)*
  7. Approve `archteller` and `opencode-archteller` on npmjs.com, with 2FA. *(maintainer)*
  8. Check that `npm view archteller version` says 0.1.14, that a build with `npx archteller@0.1.14` works and that the GitHub release is out; update the state in `HANDOFF.md`.
  9. Then TASK-209, the plugin, and after it TASK-162. *(yes)*

  Check: 0.1.14 is the latest version on npm and on GitHub.
- [ ] **TASK-090** (chore): Renew `NPM_TOKEN` when it expires. It is a granular npm token that may only stage packages; the maintainer publishes by approving them with 2FA. A release run that npm refuses in the staging step means it expired or lost access: generate a new one and update the repository secret. Trusted publishing would replace the token; it is set up on the settings page of an existing package, and must be used within 2 days. Check: the next release run stages both packages.
- [ ] **TASK-162** (chore, maintainer): Clean up the old plugin listing, after TASK-209. The maintainer decided on 2026-12-30 to submit ArchTeller as a new plugin and not to wait for the appeal of the old one (case CASE-2A7A520E, sent 2026-12-20, no reply seen by 2026-12-27). Once ArchTeller is live: delist arch-storyboard in the portal, then remove `directory/claude/arch-storyboard` and what `HANDOFF.md` says about it. Until then the folder stays as it is. Check: the portal shows arch-storyboard as delisted.
- [ ] **TASK-206** (chore, maintainer): Deprecate `arch-storyboard` and `opencode-arch-storyboard` on npm with a message that names the new packages; do not unpublish them, because the live plugin runs the old one. The maintainer said yes on 2026-12-30. It needs their npm login: the token of the repository may only stage. Check: `npm view arch-storyboard deprecated` shows the message, and the package still works.
- [ ] **TASK-207** (feat, optional): Put the examples gallery at `archteller.bassem.dev`. Check: the page and three examples open there.
- [ ] **TASK-208** (chore): Update links to the old name in the maintainer's other repositories. Check: a search of clones of those repositories finds none.
- [ ] **TASK-209** (chore, maintainer): Submit `directory/claude/archteller` as a new plugin in the developer portal, once a version with everything under `[Unreleased]` is on npm: the plugin describes it, and people install the package from there. See "Before the new submission" in `HANDOFF.md`. Check: the portal shows ArchTeller as live.

## Not planned

Kept here so they are not proposed again; the reasons are in `docs/plans/PROJECT.md`.

- An editor UI, and video export. (GIF export was listed here until `scripts/gif.py` added it in TASK-149.)
- Search, free zoom and pan, and perspectives; Dagre and force layouts. (Zooming between a boundary and what is inside it came into scope with TASK-177.)
- Static diagrams with no story in steps.
- From the 3D sample (TASK-183): a WebGL library, a phone screen inside the picture, and remembering the reader's theme. A mode that hides everything but the picture, for presenting, waits until someone asks for it.
