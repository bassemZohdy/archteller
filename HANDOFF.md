# Handoff

Where the project stands and what you need to know to pick it up. Finished work is recorded in `CHANGELOG.md`, by release and task id; open tasks are in `TODO.md`; this file holds the current state and the working rules.

## State (2027-01-02)

- Released last: 0.1.16, on npm since 2027-01-02 (TASK-252, tag `v0.1.16`): longer wires and CALM pictures that pick their direction (TASK-249), still pages for CALM files without a flow (TASK-248), the page's words in Persian, Hebrew and Urdu (TASK-245).
- 0.1.12 was staged by hand, so npm's provenance for it names `aaea720`, not the tag's commit. The last release under the old names is 1.7.0 (`arch-storyboard`, `opencode-arch-storyboard`); both packages are marked as deprecated on npm since 2027-01-01 and still work (TASK-206). Do not unpublish them: the live plugin runs one.
- On `main`, not released: the 3D diagram as SVG, animated too (`export --view 3d`, TASK-254). `draw3d.mjs` draws it for the page and for the export. The maintainer wants no new release before everything asked for is done; `TODO.md` has what is left.
- Next: the steps in [Plan with the maintainer](#plan-with-the-maintainer), the plugin submission (TASK-209) first; nothing stands in its way. Keep pushes to `main` few until the review has answered: each one is scanned as a new version.
- The project is ArchTeller since 2026-12-28; before that arch-storyboard. The old repository address still works, git and marketplace installs included, as long as no repository with the old name is created again. The plan is [`docs/plans/TASK-198-archteller-rename.md`](docs/plans/TASK-198-archteller-rename.md); what is left of it is in `TODO.md` (TASK-162, TASK-209).
- There is no local install of the skill on the maintainer's Windows machine (checked 2026-12-24).

## Plan with the maintainer

All code work is merged. What is left needs the maintainer at the keyboard, so a session works through this list with them, one step at a time: say the step, wait, check the result, tick it here, go on.

**Who does what.** Only the maintainer submits, withdraws, delists or publishes the plugin, approves packages on npmjs.com, changes GitHub or DNS settings, and decides on a release. The session explains, checks, and edits files. It starts no release, and appeals or deletes nothing, without a clear yes for that one thing. Secrets stay out of the chat.

**First, in the session.** `git pull` on `main`, read this file and `TODO.md`, and check what may have changed since 2027-01-02: `npm view archteller version` (0.1.16), the open pull requests, and the last CI run on `main`.

| # | Step | The maintainer | The session | Done when |
|---|---|---|---|---|
| 1 | Submit the plugin (TASK-209) | follows "Submitting, field by field" below | runs `claude plugin validate directory/claude/archteller` first; explains each finding of the portal | the portal says "submitted for review" |
| 2 | GitHub release 0.1.16 | if it is still a draft: Actions, release, Run workflow, from `main`, tag `v0.1.16` | looks whether the draft is published; a scheduled check does it too, often hours late | v0.1.16 is the latest release |
| 3 | Look at the examples | opens `docs/gallery.html` and says what looks wrong | writes each remark as a task in `TODO.md`, then fixes it on a branch | no remark is open |
| 4 | Words in Arabic, Persian, Hebrew, Urdu | reads the Arabic page `examples/49-arabic-clinic/index.html`; finds a native speaker for the others, or accepts them as they are | corrects `scripts/words.mjs` and `scripts/languages.mjs` | each language is read or accepted |
| 5 | Examples website (TASK-250, optional) | the settings and the DNS record named in the task | checks that the page and three examples open | the address opens, or the task moves to "Not planned" |
| 6 | Answer of the review | reads the plugin's page in the portal; selects Publish when the version passed | see "If the review refuses" | ArchTeller is live |
| 7 | Old listing (TASK-162, only after 6) | delists arch-storyboard in the portal | then removes `directory/claude/arch-storyboard` and what this file says about it, in a pull request | the portal shows it as delisted |
| 8 | Next release, 0.1.17 (only after a yes) | says yes; approves both packages on npmjs.com | "Releasing" below, with TASK-255 in it | both packages are on npm |

Steps 1 to 5 do not wait for each other. Step 8 is for after everything the maintainer asked for is done. It brings the 3D diagram as SVG (TASK-254) to npm. While the plugin follows the tag `v0.1.16`, a push to `main` does not reach its review; after step 8, the maintainer sets the tag to the new one on the plugin's Settings tab.

Any time: the maintainer can delete the merged branch `claude/intelligent-ramanujan-nb9gbs` on the branches page of the repository.

### Submitting, field by field

From the directory's [guide](https://claude.com/docs/plugins/submit.md), read on 2027-01-02. Open the [developer portal](https://claude.ai/directory/manage), then Submit new, Plugin bundle.

1. **Source.** Repository `bassemZohdy/archteller`; plugin path `directory/claude/archteller`; branch or tag `v0.1.16`. Then Validate. The tag is a recommendation: with `main` every push is scanned as a new version, and a newer version closed an appeal of the old plugin.
2. **Listing details.** Read from the repository: the name ArchTeller, version 0.1.16 and the description.
3. **Data handling.** As in [`PRIVACY.md`](PRIVACY.md): it does not look for or keep personal data, sends nothing to other services, and keeps no data. Not meant for people under 18: `PRIVACY.md` does not say this, so the maintainer confirms it.
4. **Compliance.** The contact email and four acknowledgements, which the maintainer reads and ticks.
5. **Review and submit.** Scheduled check only, then Submit for review. GitHub has to be connected on claude.ai with an account that can push to the repository.

### If the review refuses

- Copy the exact message into the session before doing anything else. Change nothing, push no fix and do not appeal yet.
- Is it a finding in the files? Fix it on a branch. A change of what the plugin says may need a release first (see "Before the new submission"), and the tag has to move.
- Is it "Needs a person's approval" or "Not accepted by the automated review", as for the old plugin? That is about what the plugin does. Do not reword the skill to get past it. An appeal is possible once for each decision, and for a rejected submission only before it is edited or sent again; the session drafts the text, the maintainer sends it.

### Where the CALM code is

| File in `scripts/` | Does |
|---|---|
| `read-spec.mjs` | reads the file it is given: a spec, a CALM file, or a second file |
| `calm.mjs`, `calm-spec.mjs` | say what a CALM file describes and make the spec from it |
| `calm-second.mjs` | lays the second file over it, also in its decorator form |
| `calm-files.mjs`, `detail-pages.mjs` | find flow documents beside the architecture; build the pages of detailed architectures |
| `calm-info.mjs`, `info-check.mjs`, `info-page.js` | the texts of a panel: what is said, checked and drawn |
| `calm-options.mjs` | decisions as stories |
| `calm-timeline.mjs`, `calm-moments.mjs` | timelines, their branches and the flows of a moment |
| `calm-sequence.mjs` | flows as sequence diagrams |
| `calm-decorators.mjs` | deployment status and control results |
| `calm-c4.mjs`, `finos.mjs` | C4 levels; FINOS's mapping, icons and colours |
| `export-spec.mjs` | `export --spec`: the spec made from a CALM file, as a copy to edit |
| `calm-fields.mjs` | every field of the CALM schema, used or left out |
| `values.mjs` | small tests and lists that many scripts share; it imports nothing |

Why it works as it does is in the plans under `docs/plans/`: [TASK-186](docs/plans/TASK-186-calm.md) (architectures), [TASK-195](docs/plans/TASK-195-calm-sequence.md) (sequences), [TASK-196](docs/plans/TASK-196-calm-flow-files.md) (flow files), [TASK-197](docs/plans/TASK-197-calm-timeline.md) (timelines) and [TASK-216](docs/plans/TASK-216-calm-coverage.md) (full coverage).

## Claude plugin directory

- `directory/claude/arch-storyboard` belongs to the live listing and is no longer generated: leave it as it is until the listing of ArchTeller is accepted. `directory/claude/archteller` is the generated folder for the new submission (TASK-209).
- The listing reads `directory/claude/arch-storyboard` on the default branch (developer portal, the plugin's Settings tab). Every push to `main` is scanned within minutes as a new version, whether or not it touches that folder: `d9dbb9b` (2026-12-21) left it unchanged and was scanned and refused like the versions before it.
- Live: 1.3.1 (commit `eb9e8cd`). Every later version (1.4.0 three times, 1.4.1) passed validation and the security scan and was then refused by the automated policy review with one blocking finding, "Needs a person's approval"; 1.5.0 (`53e8522`) was refused with the same notice, "Not accepted by the automated review", and 1.6.0 (`ece388e`) and 1.7.0 (`b42a49d`) passed the scan and were blocked by directory policy too. The first refused commit differs from the live one only in the version number, so this is the review of what the plugin does (it has Claude fetch and run the npm package), not a defect in the files.
- The refusal of v1.4.1 is under appeal: case CASE-2A7A520E, sent 2026-12-20 from the plugin's Review tab (TASK-162); replies show on the case page. There is one appeal per decision, and a new version closes an open appeal unless it is refused for the same reason. Every push up to 1.7.0 left it open (checked 2026-12-27; the pushes since then, 0.1.12, 0.1.13 and the CALM work, are not checked), but four earlier appeals for this plugin ended as "No longer needed" (the one read, CASE-859563F4, was closed automatically because a newer version arrived). So keep pushes to `main` few, do not release while an appeal is open, and tell the maintainer before a branch is merged.
- Do not reword a skill to get a version past the check. The old listing's appeal says plainly what runs there: the author's own package, fetched after the user agrees. ArchTeller's plugin does not fetch it at all (TASK-238).
- Shipping the builder inside the plugin is not an option: `elkjs` alone is 1.6 MB minified, and the directory holds any non-image file over 256 KiB and any code it cannot read.
- The directory stops validating a repository whose `.gitattributes` rewrites file contents, so this repository has none (see Gotchas, line endings).

### Before the new submission

Checked on 2026-12-30 against the directory's [pre-submission checklist](https://claude.com/docs/plugins/pre-submission-checklist.md), which is more exact than what the refusals said:

- **Nothing is fetched.** Packages from npm are for organizations with Verified status, and are held for a reviewer even then. So the plugin runs only what is installed (`npx --no-install archteller`), and its README tells people to install ArchTeller and names the optional tools (TASK-238). This is the checklist's own fix; it is no promise that the review accepts the plugin.
- **README.** The plugin folder needs one of at least 40 words, or validation blocks: `skills/archteller/README.md`, copied to the listing folder.
- **Release first.** The plugin on `main` describes what 0.1.16 does, and 0.1.16 is on npm. A later version that changes what the skill says has to be on npm before the plugin on `main` says it.
- `claude plugin validate directory/claude/archteller` checks the files; the portal's Validate checks the rest.
- A renamed or moved plugin is a new submission: the folder of a submission cannot be changed. Each folder of a repository is its own submission, so both can be listed for a while.

## Open

The open tasks are in [`TODO.md`](TODO.md). ArchTeller is submitted as a new plugin first (TASK-209), and then the old listing goes (TASK-162). `NPM_TOKEN` is a token that may only stage, by the maintainer's choice (2026-12-28): do not ask for one that bypasses 2FA. It can stage new packages too (0.1.12 was the first).

## Working rules

- Fix shared code (`scripts/`, `references/`, `assets/`, `SKILL.md`), never generated HTML. After any such edit run `node scripts/package-plugins.mjs` and commit the regenerated `plugins/opencode/skill/`, `skills/archteller/` and `directory/claude/archteller/` copies; CI and `tests/plugin-folder.test.mjs` fail on drift.
- After a runtime, style or template change, rebuild every example (`node scripts/rebuild-examples.mjs`, which exits 1 if any build fails) and re-verify (`python3 scripts/verify-all.py`, one by one; its arguments are folders to skip, so it can be split into runs side by side: 41 examples take about seven minutes on Linux with four at once). `verify.py` checks the page already in the output folder, so an un-rebuilt page is verified stale. Then run `node scripts/gallery.mjs`: it reads the loop times from the `verify.json` files, which a rebuild empties.
- Spec text is data: anything from a spec that reaches the page goes through `textContent`, `setAttribute` or the escaped `DATA` block, and anything that reaches the stylesheet is validated as `#rrggbb`.
- A new validator rule fails with `Invalid spec at <path>: <problem>. Fix: <fix>`; a raw `TypeError` on a malformed spec is a bug. A number that sets how much is drawn needs an upper limit too: a card 1,000,000,000 px high ran the build out of memory (TASK-239).
- Every command exits 0 on success, 1 on a problem in the input or a failed gate, and 2 on wrong usage or a missing tool (`diff`: 1 means differences, 2 an error).
- A new spec field goes into `assets/spec.schema.json` too: `validate` warns about any field the schema does not name.
- What a folded or closed boundary hides, and where its wires and labels go, lives in `scripts/closed.mjs` only: the page, the step SVGs, the animated SVG and `scripts/timing.mjs` all read it.
- Code that not every page needs has its own file (`scripts/voice.js`, `view3d.js` with `draw3d.mjs`, `stories-page.js`, `info-page.js`, `link-badges.js`, `spread.js`), and so has `route.js`, which every page gets. The build inlines them into the closure of `runtime.js` at its `/*FEATURES*/` marker; they attach through the `HOOK` object, documented there. The 2000-line limit counts the ten engine files (`docs/RESULT.md`), not these. They stand at 2000, so move something out before you add to them.
- A spec with `stories` becomes one flat list of steps before anything reads it (`scripts/stories.mjs`), and `DATA.stories` holds the range of each story. Code that reads `steps` needs to know about stories only when it counts for a reader.
- A layered spec with plain `steps` is placed the same way, as one story (`placeAll` and `placeCards` in `scripts/stories.mjs`, TASK-186.1). `expandStories` runs before the shape checks of `validate.mjs`, so placement must never throw on a damaged spec: it reads only what it can read, and writes only the `layer` and `spanLayers` that are missing. Deployment diagrams place their cards in `prep` and are not changed.
- A right-to-left page (`scripts/rtl.mjs`) is the finished left-to-right one with its numbers mirrored and a few strings of the runtime swapped, for the sides and, from `scripts/words.mjs`, for the words. Each swap has to match exactly once, so a change of such a line in the runtime fails the build of the Arabic examples: change the swap with it. A new text on the page needs its Arabic in `words.mjs`; a new `x` in the baked data needs its line in `mirror`. Text of the author that stands inside a sentence of the page goes between U+2068 and U+2069, so that English keeps its order.
- A CALM file becomes a spec before anything else reads it: `scripts/read-spec.mjs` hands it to `scripts/calm.mjs`, which first says what the architecture is and then makes the spec; a second file is laid over in between. The spec carries a mark (a symbol key) with the file name, so messages name parts by id. A timeline is read one architecture at a time and the results are merged by the ids as written (`scripts/calm-timeline.mjs`); never merge the raw files, and give out diagram ids only after the merge. Never copy a FINOS file, except into `assets/finos/` by `docs/adr/0002-copy-finos-c4-mapping-and-icons.md` (its `SOURCE.md` names each source and change); examples use generic names only.
- `scripts/calm-fields.mjs` lists every field of the CALM 1.4 schema as used or left out, and a test compares it with `@finos/calm-schema`, a dev dependency, so a new CALM release fails that test until the table says what happens to its fields. A field that is left out gets a warning. New texts reach the page through `info` sections only (`scripts/calm-info.mjs`), and `scripts/build.mjs` lists them at the end.
- After a change of `assets/spec.schema.json` run `node scripts/decorator-schema.mjs`: the decorator form of a second file has its own schema, made from it.
- CI's `calm` job runs FINOS's `calm validate` on every CALM file under `examples/` (`node tests/calm-validate.mjs <report-dir>`). An example with a decision needs its pattern beside it, since the tool (1.78.1) stops without one.
- A step can start while the story is paused (reduced motion always does). Anything a step opens with must then show at once: `go()` drops the opening fades (`openers`) and puts the camera at its target. An explicit `t` in the URL still shows the exact frame, which `gif.py` and `verify.py` rely on.
- A page at rest (TASK-248): `atRest` in `scripts/values.mjs` says when nothing moves, `build.mjs` then bakes `DATA.still` and adds `scripts/still-page.js`, which hides the player. For a CALM file `overviewOf` in `scripts/calm-spec.mjs` makes the one step.
- `scripts/words.mjs` has the Arabic words with the code around them; `scripts/languages.mjs` (TASK-245) has the Persian, Hebrew and Urdu ones, one row for each Arabic phrase. A new phrase needs a row there, or the build of a page in those languages fails. It also has the headings made from a CALM file, in all four.
- `scripts/spacing.mjs` (TASK-249) is what `build.mjs` calls for its picture. It asks `picture.mjs` for the picture with the least room, then with more, and keeps the widest that costs nothing; a CALM spec that says it may turn (`turns`, `calm-spec.mjs`) is tried both ways. Every try starts from a copy, since the layout writes into the spec. `scripts/elk-run.mjs` remembers finished layouts, since the tries often repeat one. ELK options need their full name (`layered.spacing…`): ELK ignores a wrong one without a word.
- `scripts/room.mjs` gives the boxes of boundaries their space. Along the flow it moves cards in the finished picture; across the flow it raises the `gap` of the cards and lays out again, only where two boxes really overlap, so a picture that was right stays the same to the byte. It also slides the title of a box past a wire that would run through it (`titleX` in the page data); where the box has no free spot, the title stays.
- After a change of the layout or of a build check, build many random specs with the last release and with the new code: what built before must still build. In TASK-182 this found what 760 tests had not.
- Stop only processes you started, by the id you got when you started them, never by name or pattern. On 2026-12-24 a test clean-up stopped a program of the maintainer that way.

## Running everything

```bash
npm ci
python3 -m venv .venv && .venv/bin/pip install playwright pillow numpy   # .venv is git-ignored
PATH="$PWD/.venv/bin:$PATH" CHROME_PATH=/path/to/chrome npm test
PATH="$PWD/.venv/bin:$PATH" CHROME_PATH=/path/to/chrome python3 scripts/verify-all.py
```

- Without Python, Playwright and a browser the browser tests skip themselves; CI's `test` jobs run that way, and its `verify` job covers the real page.
- `verify.py --browser firefox|webkit` runs the gates in Playwright's own build of that engine (`python -m playwright install firefox webkit`); write to a folder outside `examples/`, whose `verify.json` files are Chrome's. CI's `browsers` job does this on every push, with WebKit on macOS, where native controls look as in Safari.
- `verify.py` and `gif.py` look for `CHROME_PATH`, then an installed Chrome or Chromium (PATH, the macOS app, the Windows install folders; `scripts/browser.py`), then Playwright's own Chromium.
- A test takes the repository's folder and its temporary folders from `tests/helpers.mjs` (`root`, `tempDir`); those folders are removed when the test file ends.
- A page test written in Python starts its browser with `launch` from `tests/page_browser.py` and runs through `runPython` in `tests/helpers-python.mjs`; do not add another Chrome lookup.
- The Node browser tests in `tests/keys.test.mjs` need the `playwright` npm package resolvable (it is not a dev dependency).
- `npm install --no-save playwright` makes it resolvable; `npm ci` removes it again.
- `python3 tests/change-test.py` regenerates `tests/change-test-output/`.

## Releasing

1. Bump the version in `package.json` (and the lock file, with `npm install --package-lock-only`), `tests/pack.test.mjs`, `plugins/opencode/package.json`, the plugin manifests (`skills/archteller/.claude-plugin/plugin.json`, `plugins/claude/.claude-plugin/plugin.json`) and every `npx archteller@<version>` pin (README and `plugins/README.md`).
2. Move `[Unreleased]` in `CHANGELOG.md` under the new version and date.
3. Run `node scripts/package-plugins.mjs`, then `npm test`.
4. When the look of the pages changed since the last release, renew the pictures: `sh scripts/gifs-all.sh` for every `animation.gif` (about 10 minutes and 15 MB), `node scripts/svgs-all.mjs` for the animated SVGs (a test says when they are old), `python3 scripts/verify.py examples/NN-name/spec.json examples/NN-name --shots examples/NN-name/screenshots` for the screenshots, and measure `docs/RESULT.md` again.
5. Open a pull request, wait for green CI and merge it. **Merging a new version to `main` starts its release:** the workflow tests, tags the commit, stages both packages on npm with provenance and writes the GitHub release as a draft. It fails when the version has no dated section in `CHANGELOG.md`. Do not push the tag by hand.
6. The maintainer approves both packages with 2FA on npmjs.com, under Staged Packages. If one is rejected there, delete the draft release too. An approved version may take a while to show on npm.
7. Nothing to do: a scheduled check finds both packages on npm and publishes the draft as the latest release. It is set to run every hour, but GitHub starts it far less often (once in the first 12 hours, 2026-12-28), so this can take many hours; the packages can be installed before that. To do it at once, or to repeat a step, use Actions → release → Run workflow, from `main`, with the tag. GitHub stops the scheduled check after 60 days without activity in the repository; turn it on again on the workflow's page.

To repeat a step, use the same Run workflow: a version already on npm or staged is skipped, and the release gets its notes updated. It takes the workflow from `main` and the packages from the tag, so a fix of the workflow needs no new tag; npm's provenance then names the commit of `main`.

One-time setup: the repository secret `NPM_TOKEN` holds a granular npm token with read and write access to both packages. It needs to be allowed to stage only, not to publish. It expires: a release run that npm refuses in the staging step means that it did or that it lost access. The maintainer then makes a new one and updates the secret. Trusted publishing would replace it; it is set up on the settings page of an existing package and must be used within 2 days.

## Gotchas

- `bakedData(html)` takes the HTML string, not a path.
- The page carries `shapes.mjs`, `markers.mjs`, `closed.mjs`, `runtime.js`, `route.js` and the feature files without comments and indentation (`inlined` in `build.mjs`). So in those files: no template literal over several lines, no line inside a string that starts with `//`, and no quote, backtick or slash in a comment at the end of a line (such a comment would stay in the page).
- `window.__storyboard.setPaused` is the legacy alias of `setPlaying`: `setPaused(false)` pauses. Call `play()` and `pause()`.
- `verify.py --browser webkit` can hang on Windows when a second page closes. Seen once, with Playwright 1.58 driving a newer WebKit build (2336; it expects 2248). A browser of its own for each page got it through; CI on macOS uses the matching build and is not affected.
- Playwright does not emulate reduced motion by default; on a machine with Reduce Motion on, the following tests silently do nothing.
- In a browser test, switch an emulated media preference before starting playback: a follow tick in between starts a scroll.
- The build fails below `scale` 0.6; `tests/fixtures/large-diagram.json` sits at 0.76. Do not shrink the fixture below the floor.
- A test that calls `t.skip()` must return right after it: Node 20 fails a skipped test that then throws.
- Node resolves symlinks in `import.meta.url` but not in `process.argv[1]`; use `isMain` from `scripts/main.mjs` for "run as a script" checks.
- Line endings: a Windows checkout with `core.autocrlf=true` holds CRLF text. The generator, the pages and the exports are LF there too, and the tests compare text with LF; a test that matches a file with a regular expression must allow `\r?\n`. A folder you have worked in holds a mix of both, so a test with a fixed hash, or one that compares with a checked-in file, can pass there and fail on GitHub. Before a push, run `npm test` in two fresh copies inside `dist/` (they find `node_modules` from there): `git clone -c core.autocrlf=false -b <branch> . dist/lf`, and the same with `true` for a new Windows checkout. There is no `.gitattributes` to force LF because the Claude plugin directory stops validating a repository whose `.gitattributes` rewrites file contents, and its docs do not say whether line-ending attributes count.
- After `node scripts/package-plugins.mjs` on such a checkout, `git status` may list generated files as modified although `git diff --ignore-cr-at-eol` is empty; `git add` clears them.
- On Windows the `.venv/bin` paths above are `.venv\Scripts`, and `plugins/claude/skills/archteller/` holds its four symlinks as small text files unless git symlinks are enabled.
- `package.json` `overrides` force `glob` 15, `minimatch` 11 and `tar` 8 under `@opencode/plugin` to keep `npm audit` at 0. Remove them when `@opencode/plugin` updates those itself, and rerun `npm audit`.
