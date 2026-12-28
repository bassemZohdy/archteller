# Backlog

Open work only. Finished tasks are in [`CHANGELOG.md`](CHANGELOG.md) under the release that shipped them, with their task ids; the current state and the working rules are in [`HANDOFF.md`](HANDOFF.md).

Ids continue from the changelog. The next free id is 210.

## Open

- [ ] **TASK-090** (chore): Renew `NPM_TOKEN` when it expires. It is a granular npm token that may only stage packages; the maintainer publishes by approving them with 2FA. A release run that npm refuses in the staging step means it expired or lost access: generate a new one and update the repository secret. Trusted publishing would replace the token; it is set up on the settings page of an existing package, and must be used within 2 days. Check: the next release run stages both packages.
- [ ] **TASK-162** (chore): Get a version newer than 1.3.1 live in the Claude plugin directory. Every version since (1.4.0, 1.4.1, 1.5.0, 1.6.0 and now 1.7.0) was refused by the automated policy review; the finding on the 1.4 versions was "Needs a person's approval" (the plugin has Claude fetch and run the npm package); validation and the security scan pass. Appeal the refusal of v1.4.1 in the developer portal (the plugin's Review tab, one appeal per decision) and say plainly what the plugin runs and why; do not reword the skill to get past the check. Every push to `main` is scanned as a new version and can close an open appeal, so hold releases and batch pushes until the appeal is answered. The appeal was sent on 2026-12-20 as case CASE-2A7A520E (reason: asking for an exception); replies show on its case page in the portal. Details in `HANDOFF.md`. Check: the portal shows a version newer than 1.3.1 as live.
- [ ] **TASK-199** (chore, maintainer): Ask the Claude plugin directory what a renamed GitHub repository does to a live listing: the old one has to stay up until ArchTeller's is accepted. Check: the answer is in `HANDOFF.md`.
- [ ] **TASK-203** (chore): Update `ci.yml` and `release.yml`, set public access for the first publish and `--latest` for the GitHub release, and get an npm token that may create the two new packages. The workflows and the public access are done (2026-12-28), and the release now stages the packages for the maintainer to approve. The new token may only stage; whether it can stage a new package shows in the next run. Relates to TASK-090. Depends on TASK-200. Check: `npm pack --dry-run` lists the right files for both packages, and a release run stages both.
- [ ] **TASK-205** (chore, needs the maintainer's yes): Release 0.1.12 under the new names; count again if another `arch-storyboard` release came out first. The tag is pushed. Left: run the release workflow from `main` with the tag `v0.1.12`, approve both packages on npmjs.com, run it again. Depends on TASK-203 and TASK-204. Check: `archteller` and `opencode-archteller` are on npm with provenance, `npx archteller@0.1.12 init flow spec.json` works in an empty folder, and GitHub shows v0.1.12 as the latest release.
- [ ] **TASK-206** (chore, needs the maintainer's yes): Deprecate the two old npm packages with a message that names the new ones; do not unpublish them, because the live plugin runs the old one. Depends on TASK-205. Check: installing an old package shows the message, and the package still works.
- [ ] **TASK-207** (feat, optional): Put the examples gallery at `archteller.bassem.dev`. Depends on TASK-205. Check: the page and three examples open there.
- [ ] **TASK-208** (chore): Update links to the old name in the maintainer's other repositories. Depends on TASK-204. Check: a search of clones of those repositories finds none.
- [ ] **TASK-209** (chore, maintainer): Submit `directory/claude/archteller` as a new plugin in the developer portal, and delist the old one only when the new one is live. Depends on TASK-205. Check: the portal shows ArchTeller as live.

## Not planned

Kept here so they are not proposed again; the reasons are in `docs/plans/PROJECT.md`.

- An editor UI, and video export. (GIF export was listed here until `scripts/gif.py` added it in TASK-149.)
- Search, free zoom and pan, and perspectives; Dagre and force layouts. (Zooming between a boundary and what is inside it came into scope with TASK-177.)
- Static diagrams with no story in steps.
- From the 3D sample (TASK-183): a WebGL library, a hand-made 3D shape per part, a phone screen inside the picture, and remembering the reader's theme. A mode that hides everything but the picture, for presenting, waits until someone asks for it.
