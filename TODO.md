# Backlog

Open work only. Finished tasks are in [`CHANGELOG.md`](CHANGELOG.md) under the release that shipped them, with their task ids; the current state and the working rules are in [`HANDOFF.md`](HANDOFF.md).

Ids continue from the changelog. The next free id is 245.

## Open

- [ ] **TASK-090** (chore): Renew `NPM_TOKEN` when it expires. It is a granular npm token that may only stage packages; the maintainer publishes by approving them with 2FA. A release run that npm refuses in the staging step means it expired or lost access: generate a new one and update the repository secret. Trusted publishing would replace the token; it is set up on the settings page of an existing package, and must be used within 2 days. Check: the next release run stages both packages.
- [ ] **TASK-162** (chore, maintainer): Clean up the old plugin listing, after TASK-209. The maintainer decided on 2026-12-30 to submit ArchTeller as a new plugin and not to wait for the appeal of the old one (case CASE-2A7A520E, sent 2026-12-20, no reply seen by 2026-12-27). Once ArchTeller is live: delist arch-storyboard in the portal, then remove `directory/claude/arch-storyboard` and what `HANDOFF.md` says about it. Until then the folder stays as it is. Check: the portal shows arch-storyboard as delisted.
- [ ] **TASK-206** (chore, maintainer): Deprecate `arch-storyboard` and `opencode-arch-storyboard` on npm with a message that names the new packages; do not unpublish them, because the live plugin runs the old one. The maintainer said yes on 2026-12-30. It needs their npm login: the token of the repository may only stage. Check: `npm view arch-storyboard deprecated` shows the message, and the package still works.
- [ ] **TASK-207** (feat, optional): Put the examples gallery at `archteller.bassem.dev`. Check: the page and three examples open there.
- [ ] **TASK-208** (chore): Update links to the old name in the maintainer's other repositories. Check: a search of clones of those repositories finds none.
- [ ] **TASK-209** (chore, maintainer): Submit `directory/claude/archteller` as a new plugin in the developer portal. 0.1.14, which the plugin describes, is on npm since 2026-12-30, so it can go when the maintainer says yes. See "Before the new submission" in `HANDOFF.md`. Check: the portal shows ArchTeller as live.

## Proposed

From the maintainer's comments of 2026-12-30. Nothing here starts before the maintainer agrees; the open choices are named in each task.

- [ ] **TASK-241** (docs): Record the 3D view of the examples that have one: `04`, `14`, `46` and `48`. Today no GIF or screenshot in `examples/` shows it, because `scripts/gifs-all.sh` never passes `--view 3d`; the only 3D pictures are the two in the README. Proposal: `48`, made for the 3D view, opens its folder with a 3D GIF, and the other three get an `animation-3d.gif` beside the flat one; the README marks the four and shows one 3D GIF. Tried on 2026-12-30: all four record well, 1.8 MB together. Check: the four GIFs show floors, and the README links them.
- [ ] **TASK-242** (feat): Right-to-left diagrams. With `"lang": "ar"` only the text is right to left: the flow, a card's icon and colour bar, the buttons, the seek bar and the place of the texts still run left to right. Proposal, in this order:
  1. Languages written right to left (`ar`, `fa`, `he`, `ur`) turn the picture by themselves; a field of the spec can turn that on or off.
  2. The build mirrors the finished picture, so wires and spacing stay as good as today. A new layout with ELK's `LEFT` is not enough: it works for simple specs (tried on `49`), but where ports are listed by hand it gave 8 crossings in `05` and refused `03`.
  3. Cards, shapes, badges, lanes, sequence participants, the time axis, trees, floors and the exports follow; text is never mirrored. Diagrams from top to bottom keep their direction and mirror their columns.
  4. The page too: header, caption, seek bar, side panel and arrow keys.
  Check: `49-arabic-clinic` reads from right to left in the page, the SVG and the GIF, and every page in a left-to-right language stays the same to the byte.
- [ ] **TASK-243** (feat): The page's own words (Back, Play, Step 3 of 3, Legend, NEW, CHANGED) in the language of the spec. They are always English, also on an Arabic page. Proposal: Arabic first, and a field to give the words for any other language. Open: whether to do it together with TASK-242.
- [ ] **TASK-244** (docs): Examples: remove four that repeat others and add four for cases that have none, so 41 stay 41.
  - Remove `27-command-undo` (classes from top to bottom, as in `12`), `26-ticketing-model` (entities, as in `11` and `37`; its top-to-bottom layout moves to `37`), `18-oauth-login` (an `alt` and an `opt` frame, which `07` and `09` have; three tests read it and move to `07`) and `21-k8s-deployment` (its third level of boxes moves to `14`).
  - Add a right-to-left sequence or swimlane in Arabic (after TASK-242), a deployment with several stories (a normal day and a lost region), a data pipeline with its batch and error paths told as stories, and an incident told as a timeline.
  - Keep the rest: each shows a field, a diagram type or a CALM feature of its own, or is the template of `init`.
  Check: every field value of the removed four is still used by an example or a test.

## Not planned

Kept here so they are not proposed again; the reasons are in `docs/plans/PROJECT.md`.

- An editor UI, and video export. (GIF export was listed here until `scripts/gif.py` added it in TASK-149.)
- Search, free zoom and pan, and perspectives; Dagre and force layouts. (Zooming between a boundary and what is inside it came into scope with TASK-177.)
- Static diagrams with no story in steps.
- From the 3D sample (TASK-183): a WebGL library, a phone screen inside the picture, and remembering the reader's theme. A mode that hides everything but the picture, for presenting, waits until someone asks for it.
