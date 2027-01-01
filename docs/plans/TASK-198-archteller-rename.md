# TASK-198 to TASK-209: arch-storyboard becomes ArchTeller

Plan, drafted 2026-12-27, checked against the code and the published docs on 2026-12-28, and decided by the maintainer the same day. The GitHub repository was renamed that day too, ahead of the order below (TASK-204), and TASK-200 to TASK-203 were done on one branch, all but the npm token.

| | Now | After |
|---|---|---|
| Name people read | arch-storyboard | ArchTeller |
| npm package, command, skill, GitHub repository | `arch-storyboard` | `archteller` |
| OpenCode package | `opencode-arch-storyboard` | `opencode-archteller` |

On 2026-12-28 neither new name was on npm, and the maintainer had no GitHub repository called `archteller`. Look again before the release.

## Decisions (2026-12-28)

| Question | Decision |
|---|---|
| Version | The first ArchTeller release is **0.1.12**. The project is still under development, and 1.x read as if it were stable. The last part counts the releases: npm has 11 of `arch-storyboard` (1.0.0 to 1.7.0, without the placeholder 0.0.0-stage), so this is the 12th. Later ones count on, 0.1.13 and so forth. If another `arch-storyboard` release comes out first, count again |
| The old command | Dropped. The new package has one command, `archteller`. `ARCH_STORYBOARD_PYTHON` goes too: a fallback would only serve the old name |
| Directory listing | A new submission for ArchTeller. The old listing stays live until the new one is accepted |
| Address of the gallery | `archteller.bassem.dev` |
| The open appeal (TASK-162) | The rename does not wait for it. A push to `main` may close it, and that is accepted, because ArchTeller is submitted anew anyway |

## What does not change

- The spec format. No field carries the product name; only the title of the schema and one heading do. Specs written for 1.7.0 build as they are.
- The pages. The files that go into a page do not hold the old name, and neither does any text file under `examples/`. So no example, screenshot or GIF needs a rebuild. `docs/gallery.html` does: its title and heading come from `scripts/gallery.mjs`.
- "Storyboard" where it means the idea, such as `window.__storyboard`.
- History: old changelog entries and finished plans keep the old name.
- The old npm packages stay on npm. The live plugin 1.3.1 runs `arch-storyboard@1.3.1`.

## What the check found

- **The directory listing cannot move.** The repository and the folder of a submission cannot be changed after it is submitted; another folder needs a new submission ([submit a plugin](https://claude.com/docs/plugins/submit)). A new submission goes through the same review that refused every version after 1.3.1, so the live listing has to stay until a new one is accepted.
- **A plugin's `name` is meant to be permanent.** Claude Code records an install under it. `displayName` changes only the label; a changed `name` needs a `renames` entry in `marketplace.json`, which moves existing installs ([rename a plugin](https://code.claude.com/docs/en/plugins/host-marketplace#rename-or-remove-a-plugin)). Our marketplace is itself called `arch-storyboard`; see the next point.
- **Going down from 1.7.0 to 0.1.12 stops nobody.** Tried with Claude Code 2.1.358 and a throwaway marketplace: after a refresh, an update took 1.7.0 down to 0.1.12, because Claude Code compares versions for being different, not higher. With the plugin and the marketplace both renamed and a `renames` entry, an install of the old name came back as `archteller` 0.1.12, enabled. Between the refresh and the next plugin command, the list showed the old name as disabled. On npm both packages have new names, so nothing goes down there; people who use the OpenCode package change its name in their configuration by hand.
- **The skill refuses versions below 1.0.1.** `assets/plugin-references/running.md` tells the agent to stop when a project's own package is older than `1.0.1`, the first one with the command. That would stop every ArchTeller 0.1.x, so the rule has to go.
- **GitHub may keep 1.7.0 as "Latest".** `gh release create` picks that label by date and version. `release.yml` has to pass `--latest`.
- **A caret range takes every 0.1.x.** `^0.1.12` also accepts 0.1.13, so a breaking change would arrive as a small update. The docs and the plugin pin the exact version, and must go on doing so.
- **`directory/claude/arch-storyboard` is generated.** `scripts/package-plugins.mjs` writes it from the plugin folder, and `tests/plugin-folder.test.mjs` compares the two. To leave the live listing alone, the script has to stop writing it, and the test has to compare the new folder.
- **The first publish needs `access: public`.** npm refuses provenance for a package that does not exist yet unless access is set to public (read in the code of npm 10.9). Neither `release.yml` nor the manifests set it, and `npm pack --dry-run` does not show it.
- **The GitHub repository is renamed before the release, not after.** With provenance, `repository.url` in the package has to match the repository that publishes it.
- **`ARCH_STORYBOARD_REQUIRE_BROWSER` is ours only.** The tests and `ci.yml` use it; no user does.

## Stages

1. **Decide:** TASK-198 is done. TASK-199 asks the directory one question; stage 2 can start before the answer.
2. **Rename on one branch:** TASK-200 to TASK-203. Tests green, both packages packed.
3. **Switch:** TASK-204 renames the GitHub repository (done first, on 2026-12-28), then the branch is merged, then TASK-205 releases. In this order, because the merged files link to the new address.
4. **After the release:** TASK-206 to TASK-209, in any order.

## Tasks

- **TASK-198, decisions.** Done: see "Decisions" above.
- **TASK-199, the live listing (maintainer).** Ask the directory what a renamed repository does to a live listing; its docs do not say. The old listing has to stay up until the new one is accepted. Check: the answer is in `HANDOFF.md`.
- **TASK-200, package and command.**
  - `package.json`, `package-lock.json`, `bin/arch-storyboard.mjs`, the usage and error texts in `scripts/`, the title in `assets/spec.schema.json`.
  - One `bin` entry, `archteller`. `ARCHTELLER_PYTHON` replaces `ARCH_STORYBOARD_PYTHON`, and `ARCHTELLER_REQUIRE_BROWSER` the one for the tests. No fallback to the old names.
  - `Symbol.for('arch-storyboard.calm')` stands in `calm.mjs`, `stories.mjs` and `unknown-fields.mjs`; change the three together.
  - 16 test files name the package, the command or a path, so they change in the same commits.
  - Check: `npm test` passes, the command works, the specs in `examples/` build, and a rebuilt example differs in nothing.
- **TASK-201, skill and plugins.**
  - `SKILL.md`, `references/`, `assets/plugin-references/`, `plugins/`, `skills/arch-storyboard` (the name is in the path twice) and `.claude-plugin/marketplace.json` with its `renames` entry.
  - Change the names in `scripts/package-plugins.mjs` and `scripts/plugin-docs.mjs`, then regenerate; never edit the copies by hand. The new folder is `directory/claude/archteller`; `directory/claude/arch-storyboard` stays as it is while the old listing is live.
  - Take the "older than `1.0.1`" rule out of `assets/plugin-references/running.md`.
  - Check: `claude plugin validate .` and the drift tests pass; the skill runs as `/archteller:archteller` in Claude Code and as `/archteller` in OpenCode; an install of 1.7.0 from our marketplace still loads after an update.
- **TASK-202, docs.** `README.md`, `PRIVACY.md`, `HANDOFF.md`, `docs/RESULT.md`, `docs/plans/PROJECT.md`, `plugins/README.md`, `plugins/claude/README.md` and the gallery. Add "formerly arch-storyboard" with the upgrade steps: the new package, command and variable, and why the number went from 1.7.0 to 0.1.12. Check: a search for the old name finds only history, the `renames` entry, the folder of the old listing and the upgrade note.
- **TASK-203, workflows and token.** The names in `ci.yml` and `release.yml`, public access for the first publish, and `--latest` for the GitHub release. `NPM_TOKEN` is limited to the two old packages, so it most likely cannot create new ones: plan on a new token from the maintainer, and bring the text of TASK-090 up to date. Check: `npm pack --dry-run` lists the right files for both packages, and the token's scope covers both new names.
- **TASK-204, GitHub repository (maintainer).** Done on 2026-12-28, before TASK-199 was answered: git reads the same commit at the old address, and a fresh marketplace install of 1.7.0 works from both addresses. The task was: rename it to `archteller`. GitHub redirects the old address, git included, until a repository with the old name exists again: never create one. Then update the remotes. Needs TASK-199, because the live listing reads this repository. Check: the old address redirects, and a fresh marketplace install works.
- **TASK-205, release (needs the maintainer's yes).** Both new packages as 0.1.12; before it, look up again that both names are free and count the releases. Check: both are on npm with provenance, `npx archteller@0.1.12 init flow spec.json` works in an empty folder, and GitHub shows v0.1.12 as the latest release.
- **TASK-206, old packages (needs the maintainer's yes).** Done on 2027-01-01. `npm deprecate` both, with a message that names the new ones. Do not unpublish. Check: installing an old package shows the message, and the package still works.
- **TASK-207, gallery page (optional).** Put the examples at `archteller.bassem.dev`. `docs/gallery.html` links to `../examples/`, so both folders are needed. Check: the page and three examples open there.
- **TASK-208, other repositories.** Done on 2026-12-31, nothing to change. Update links in the maintainer's other repositories. GitHub's code search found none on 2026-12-28; it reads default branches only, so look again in clones. Check: a search finds none.
- **TASK-209, new listing (maintainer).** Submit `directory/claude/archteller` in the developer portal. Delist the old one only when the new one is live. Check: the portal shows ArchTeller as live.

## Not checked

- Whether the present npm token can create a package; npm's page on tokens could not be read.
- What the directory does with a live listing when its repository is renamed.
- Background updates of Claude Code. The trial above used its commands only.
