# TASK-198 to TASK-209: arch-storyboard becomes ArchTeller

Plan, drafted 2026-12-27 and checked against the code and the published docs on 2026-12-28. The name is chosen; everything else here is a proposal, and nothing has been renamed. The open decisions are listed at the end, and TASK-198 settles them.

| | Now | After |
|---|---|---|
| Name people read | arch-storyboard | ArchTeller |
| npm package, command, skill, GitHub repository | `arch-storyboard` | `archteller` |
| OpenCode package | `opencode-arch-storyboard` | `opencode-archteller` |

On 2026-12-28 neither new name was on npm, and the maintainer had no GitHub repository called `archteller`. Look again before the release.

## Start after the appeal

Every push to `main` is scanned by the Claude plugin directory and can close the open appeal (TASK-162). So nothing of this reaches `main` before the appeal is answered. This plan waits on the branch `claude/after-1.7.0` until then.

## What does not change

- The spec format. No field carries the product name; only the title of the schema and one heading do. Specs written for 1.7.0 build as they are.
- The pages. The files that go into a page do not hold the old name, and neither does any text file under `examples/`. So no example, screenshot or GIF needs a rebuild. `docs/gallery.html` does: its title and heading come from `scripts/gallery.mjs`.
- "Storyboard" where it means the idea, such as `window.__storyboard`.
- History: old changelog entries and finished plans keep the old name.
- The old npm packages stay on npm. The live plugin 1.3.1 runs `arch-storyboard@1.3.1`.

## What the check found

- **The directory listing cannot move.** The repository and the folder of a submission cannot be changed after it is submitted; another folder needs a new submission ([submit a plugin](https://claude.com/docs/plugins/submit)). A new submission goes through the same review that refused every version after 1.3.1, so the live listing has to stay until a new one is accepted.
- **A plugin's `name` is meant to be permanent.** Claude Code records an install under it. `displayName` changes only the label; a changed `name` needs a `renames` entry in `marketplace.json`, which moves existing installs ([rename a plugin](https://code.claude.com/docs/en/plugins/host-marketplace#rename-or-remove-a-plugin)). Our marketplace is itself called `arch-storyboard`, and those docs describe no such move for a marketplace's own name.
- **`directory/claude/arch-storyboard` is generated.** `scripts/package-plugins.mjs` writes it from the plugin folder, and `tests/plugin-folder.test.mjs` compares the two. To leave the live listing alone, the script has to stop writing it, and the test has to compare the new folder.
- **Keeping the old command has a price.** With two throwaway packages: `npm i -g archteller` stops with `EEXIST` while the old package is installed globally, because both own the command `arch-storyboard`. Inside one project both install, and there `arch-storyboard` ran the old package. `npx archteller` picks the right command although the package has two.
- **The first publish needs `access: public`.** npm refuses provenance for a package that does not exist yet unless access is set to public (read in the code of npm 10.9). Neither `release.yml` nor the manifests set it, and `npm pack --dry-run` does not show it.
- **The GitHub repository is renamed before the release, not after.** With provenance, `repository.url` in the package has to match the repository that publishes it.
- **`ARCH_STORYBOARD_REQUIRE_BROWSER` is ours only.** The tests and `ci.yml` use it; no user does. Only `ARCH_STORYBOARD_PYTHON` needs the old name as a fallback.

## Stages

1. **Decide:** TASK-198, TASK-199. Nothing in the code depends on the appeal's answer except the folder of the listing.
2. **Rename on one branch:** TASK-200 to TASK-203. Tests green, both packages packed, nothing on `main`.
3. **Switch:** TASK-204 renames the GitHub repository, then the branch is merged, then TASK-205 releases. In this order, because the merged files link to the new address.
4. **After the release:** TASK-206 to TASK-209, in any order.

## Tasks

- **TASK-198, decisions.** Write the answers to "Decisions" below into this file, and look up the names again. Check: every row has an answer.
- **TASK-199, the directory listing.** Settle whether ArchTeller gets a new listing or the old one stays with a new `displayName`. Ask the directory what a renamed repository does to a live listing; its docs do not say. Needs TASK-162. Check: both answers are in `HANDOFF.md`.
- **TASK-200, package and command.**
  - `package.json`, `package-lock.json`, `bin/arch-storyboard.mjs`, the usage and error texts in `scripts/`, the title in `assets/spec.schema.json`.
  - The old command stays as a second `bin` entry if TASK-198 says so. `ARCHTELLER_PYTHON` is read first, then `ARCH_STORYBOARD_PYTHON`.
  - `Symbol.for('arch-storyboard.calm')` stands in `calm.mjs`, `stories.mjs` and `unknown-fields.mjs`; change the three together.
  - 16 test files name the package, the command or a path, so they change in the same commits.
  - Check: `npm test` passes, the commands work, the specs in `examples/` build, and a rebuilt example differs in nothing.
- **TASK-201, skill and plugins.**
  - `SKILL.md`, `references/`, `assets/plugin-references/`, `plugins/`, `skills/arch-storyboard` (the name is in the path twice) and `.claude-plugin/marketplace.json` with its `renames` entry.
  - Change the names in `scripts/package-plugins.mjs` and `scripts/plugin-docs.mjs`, then regenerate; never edit the copies by hand. `directory/claude/arch-storyboard` stays as it is, as TASK-199 decides.
  - Check: `claude plugin validate .` and the drift tests pass; the skill runs as `/archteller:archteller` in Claude Code and as `/archteller` in OpenCode; an install of 1.7.0 from our marketplace still loads after an update.
- **TASK-202, docs.** `README.md`, `PRIVACY.md`, `HANDOFF.md`, `docs/RESULT.md`, `docs/plans/PROJECT.md`, `plugins/README.md`, `plugins/claude/README.md` and the gallery. Add "formerly arch-storyboard" with the upgrade steps, first of all to uninstall a global `arch-storyboard`. Check: a search for the old name finds only history, the compatibility code, the frozen listing folder and the upgrade note.
- **TASK-203, workflows and token.** The names in `ci.yml` and `release.yml`, and public access for the first publish. `NPM_TOKEN` is limited to the two old packages, so it most likely cannot create new ones: plan on a new token from the maintainer, and bring the text of TASK-090 up to date. Check: `npm pack --dry-run` lists the right files for both packages, and the token's scope covers both new names.
- **TASK-204, GitHub repository (maintainer).** Rename it to `archteller`. GitHub redirects the old address, git included, until a repository with the old name exists again: never create one. Then update the remotes. Needs TASK-199, because the live listing reads this repository. Check: the old address redirects, and a fresh marketplace install works.
- **TASK-205, release (needs the maintainer's yes).** Both new packages, under the version of TASK-198. Check: both are on npm with provenance, and `npx archteller@<version> init flow spec.json` works in an empty folder.
- **TASK-206, old packages (needs the maintainer's yes).** `npm deprecate` both, with a message that names the new ones. Do not unpublish. Check: installing an old package shows the message, and the package still works.
- **TASK-207, gallery page (optional).** Put the examples at the address of TASK-198. `docs/gallery.html` links to `../examples/`, so both folders are needed. Check: the page and three examples open there.
- **TASK-208, other repositories.** Update links in the maintainer's other repositories. GitHub's code search found none on 2026-12-28; it reads default branches only, so look again in clones. Check: a search finds none.
- **TASK-209, new listing (maintainer).** Only if TASK-199 chose one: submit `directory/claude/archteller` in the developer portal. Delist the old one only when the new one is live. Check: the portal shows ArchTeller as live.

## Decisions

| Question | Proposed |
|---|---|
| Version | 2.0.0, since the package and the command change their names |
| The old command | Keep it in the new package until 3.0.0, with the uninstall step above. The other way is to leave it out: nothing clashes, and scripts have to change to `archteller` |
| Directory listing | A new listing for ArchTeller, with the old one live until the new one is accepted |
| Address of the gallery | `archteller.bassem.dev` |

## Not checked

- Whether the present npm token can create a package; npm's page on tokens could not be read.
- What the directory does with a live listing when its repository is renamed.
- What Claude Code does with an install when the marketplace itself changes its name. Try it in TASK-201 before deciding; keeping the marketplace's name is the safe way.
