# Handoff

Where the project stands and what you need to know to pick it up. Finished work is recorded in `CHANGELOG.md`, by release and task id; open tasks are in `TODO.md`; this file holds the current state and the working rules.

## State (2026-12-30)

- Unreleased after 0.1.13: full coverage of CALM 1.4 (TASK-216 to TASK-235, plan in `docs/plans/TASK-216-calm-coverage.md`). `scripts/calm.mjs` and `calm-spec.mjs` turn a CALM file into a spec, `calm-second.mjs` lays the second file over it, and each larger feature has a file of its own: `calm-options.mjs` (decisions), `detail-pages.mjs` (detailed architectures), `calm-timeline.mjs` and `calm-moments.mjs` (timelines), `calm-decorators.mjs`, `calm-c4.mjs` and `finos.mjs` (C4 mapping, node-type icons), `link-badges.js` (badges on wires). No version is bumped: the release waits for the maintainer.
- What 0.1.13 brings (prepared 2026-12-29; its merge to `main` starts the release, and the maintainer approves both packages on npm): the 3D view as a stack of floors (TASK-210, TASK-214; `scripts/scene3d.mjs` places it at build time, `scripts/view3d.js` draws it), wire types from CALM metadata (TASK-211), the story menu entry None (TASK-212), the Spread button (TASK-213, `scripts/spread.js`), and 38 examples instead of 45 (TASK-215).
- What 1.7.0 brings: a CALM flow as a sequence diagram (TASK-195, `scripts/calm-sequence.mjs`), CALM flows from files of their own (TASK-196, `flows` in the second file) and a CALM timeline as the input (TASK-197, `scripts/calm-timeline.mjs`: one step for each version, with NEW, CHANGED and GONE; a second file may name the timeline in `calm` and give its steps titles and captions by `moment`). Also `hidden: [steps]` for links and boundaries and the badge `gone`, in every spec.
- Last published: 0.1.12 on 2026-12-29 (tag `v0.1.12`, commit `b716a51`; `archteller@0.1.12` and `opencode-archteller@0.1.12` on npm, GitHub release with notes from the changelog). It was staged by hand from `main`, so npm's provenance names `aaea720`, not the tag's commit. The last release under the old names is 1.7.0 (`arch-storyboard`, `opencode-arch-storyboard`).
- There is no local install of the skill on the maintainer's Windows machine (checked 2026-12-24).
- The new name is ArchTeller, chosen on 2026-12-27. The GitHub repository was renamed to `archteller` on 2026-12-28 (TASK-204), before the rest; the old address still works, git and marketplace installs included, as long as no repository with the old name is created again. What the rename does to the live directory listing is not known yet (TASK-199), so look at the listing in the portal. The package, command, skill, plugins, docs and workflows carry the new name since 0.1.12. Decided on 2026-12-28: the first release under it is 0.1.12, the old command is dropped, and the plugin directory gets a new submission while the old listing stays live. The rename does not wait for the appeal below, which a push to `main` may close. The plan is [`docs/plans/TASK-198-archteller-rename.md`](docs/plans/TASK-198-archteller-rename.md); the open tasks are in `TODO.md`.

## Claude plugin directory

- `directory/claude/arch-storyboard` belongs to the live listing and is no longer generated: leave it as it is until the listing of ArchTeller is accepted. `directory/claude/archteller` is the generated folder for the new submission (TASK-209).
- The listing reads `directory/claude/arch-storyboard` on the default branch (developer portal, the plugin's Settings tab). Every push to `main` is scanned within minutes as a new version, whether or not it touches that folder: `d9dbb9b` (2026-12-21) left it unchanged and was scanned and refused like the versions before it.
- Live: 1.3.1 (commit `eb9e8cd`). Every later version (1.4.0 three times, 1.4.1) passed validation and the security scan and was then refused by the automated policy review with one blocking finding, "Needs a person's approval"; 1.5.0 (`53e8522`) was refused with the same notice, "Not accepted by the automated review", and 1.6.0 (`ece388e`) and 1.7.0 (`b42a49d`) passed the scan and were blocked by directory policy too. The first refused commit differs from the live one only in the version number, so this is the review of what the plugin does (it has Claude fetch and run the npm package), not a defect in the files.
- The refusal of v1.4.1 is under appeal: case CASE-2A7A520E, sent 2026-12-20 from the plugin's Review tab (TASK-162); replies show on the case page. There is one appeal per decision, and a new version closes an open appeal unless it is refused for the same reason: that push and the next eight (`8ac02a1`, `9622cdd`, `e3238e9`, `fff49fb`, `c7eabc4`, `b604794`, `a224b33`, and `53e8522`, which is 1.5.0) left the appeal open, and so did the six after them (`281a46b`, `6e2df30`, `e4b53a5`, `c5777d6`, `f797cbd`, and `ece388e`, which is 1.6.0; the last four changed the folder) and the two after those (`94da2b1` and `b42a49d`, which is 1.7.0; both changed the folder; checked 2026-12-27), but four earlier appeals for this plugin ended as "No longer needed" (the one read, CASE-859563F4, was closed automatically because a newer version arrived), so keep pushes to `main` few and do not release while an appeal is open. The folder no longer follows `references/` (TASK-201), so only the push itself matters now: tell the maintainer before a branch is merged.
- Do not reword the skill to get a version past the check. The appeal says plainly what runs: the author's own package, pinned to the manifest version, published from this repository with npm provenance, fetched only after the user agrees.
- Shipping the builder inside the plugin is not an option: `elkjs` alone is 1.6 MB minified, and the directory holds any non-image file over 256 KiB and any code it cannot read.
- The directory stops validating a repository whose `.gitattributes` rewrites file contents, so this repository has none (see Gotchas, line endings).

## Open

The open tasks are in [`TODO.md`](TODO.md). TASK-162 waits for the reply to the directory appeal (still open, without a reply, on 2026-12-27). `NPM_TOKEN` is a token that may only stage, by the maintainer's choice (2026-12-28): do not ask for one that bypasses 2FA. It can stage new packages too (0.1.12 was the first).

## Working rules

- Fix shared code (`scripts/`, `references/`, `assets/`, `SKILL.md`), never generated HTML. After any such edit run `node scripts/package-plugins.mjs` and commit the regenerated `plugins/opencode/skill/`, `skills/archteller/` and `directory/claude/archteller/` copies; CI and `tests/plugin-folder.test.mjs` fail on drift.
- After a runtime, style or template change, rebuild every example (`node scripts/rebuild-examples.mjs`, which exits 1 if any build fails) and re-verify (`python3 scripts/verify-all.py`, half an hour one by one; its arguments are folders to skip, so four runs that each skip three quarters of the examples take a quarter of the time). `verify.py` checks the page already in the output folder, so an un-rebuilt page is verified stale. Then run `node scripts/gallery.mjs`: it reads the loop times from the `verify.json` files, which a rebuild empties.
- Spec text is data: anything from a spec that reaches the page goes through `textContent`, `setAttribute` or the escaped `DATA` block, and anything that reaches the stylesheet is validated as `#rrggbb`.
- A new validator rule fails with `Invalid spec at <path>: <problem>. Fix: <fix>`; a raw `TypeError` on a malformed spec is a bug.
- A new spec field goes into `assets/spec.schema.json` too: `validate` warns about any field the schema does not name.
- What a folded or closed boundary hides, and where its wires and labels go, lives in `scripts/closed.mjs` only: the page, the step SVGs, the animated SVG and `scripts/timing.mjs` all read it.
- Code that not every page needs has its own file (`scripts/voice.js`, `view3d.js`, `stories-page.js`, `spread.js`), and so has `route.js`, which every page gets. The build inlines them into the closure of `runtime.js` at its `/*FEATURES*/` marker; they attach through the `HOOK` object, documented there. The 2000-line limit counts the ten engine files (`docs/RESULT.md`), not these. They stood at 1999 until TASK-186.1 moved the layout checks of `build.mjs` into `scripts/layout-checks.mjs`; they stand at 1955. Move something out before you add to them.
- A spec with `stories` becomes one flat list of steps before anything reads it (`scripts/stories.mjs`), and `DATA.stories` holds the range of each story. Code that reads `steps` needs to know about stories only when it counts for a reader.
- A layered spec with plain `steps` is placed the same way, as one story (`placeAll` and `placeCards` in `scripts/stories.mjs`, TASK-186.1). `expandStories` runs before the shape checks of `validate.mjs`, so placement must never throw on a damaged spec: it reads only what it can read, and writes only the `layer` and `spanLayers` that are missing. Deployment diagrams place their cards in `prep` and are not changed.
- A CALM file becomes a spec before anything else reads it: `scripts/read-spec.mjs` hands it to `scripts/calm.mjs`, which first says what the architecture is and then makes the spec; a second file is laid over in between. The spec carries a mark (a symbol key) with the file name, so messages name parts by id. A timeline is read one architecture at a time and the results are merged by the ids as written (`scripts/calm-timeline.mjs`); never merge the raw files, and give out diagram ids only after the merge. Never copy a FINOS file, except into `assets/finos/` by `docs/adr/0002-copy-finos-c4-mapping-and-icons.md` (its `SOURCE.md` names each source and change); examples use generic names only.
- CALM coverage (TASK-216 to TASK-235): `scripts/calm-fields.mjs` lists every field of the CALM 1.4 schema as used or left out, and a test compares it with `@finos/calm-schema`, a dev dependency, so a new CALM release fails that test until the table says what happens to its fields. A field that is left out gets a warning. New texts reach the page through `info` sections only (`scripts/calm-info.mjs`), and `scripts/build.mjs` lists them at the end.
- After a change of `assets/spec.schema.json` run `node scripts/decorator-schema.mjs`: the decorator form of a second file has its own schema, made from it.
- CI's `calm` job runs FINOS's `calm validate` on every CALM file under `examples/` (`node tests/calm-validate.mjs <report-dir>`). An example with a decision needs its pattern beside it, since the tool (1.78.1) stops without one.
- A step can start while the story is paused (reduced motion always does). Anything a step opens with must then show at once: `go()` drops the opening fades (`openers`) and puts the camera at its target. An explicit `t` in the URL still shows the exact frame, which `gif.py` and `verify.py` rely on.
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
- A page test written in Python starts its browser with `launch` from `tests/page_browser.py` and runs through `runPython` in `tests/helpers-python.mjs`; do not add another Chrome lookup.
- The Node browser tests in `tests/keys.test.mjs` need the `playwright` npm package resolvable (it is not a dev dependency).
- `npm install --no-save playwright` makes it resolvable; `npm ci` removes it again.
- `python3 tests/change-test.py` regenerates `tests/change-test-output/`.

## Releasing

1. Bump the version in `package.json`, `plugins/opencode/package.json`, the plugin manifests (`skills/archteller/.claude-plugin/plugin.json`, `plugins/claude/.claude-plugin/plugin.json`) and every `npx archteller@<version>` pin.
2. Move `[Unreleased]` in `CHANGELOG.md` under the new version and date.
3. Run `node scripts/package-plugins.mjs`, then `npm test`.
4. When the look of the pages changed since the last release, renew the pictures: `sh scripts/gifs-all.sh` for every `animation.gif` (about 10 minutes and 15 MB), `python3 scripts/verify.py examples/NN-name/spec.json examples/NN-name --shots examples/NN-name/screenshots` for the screenshots, and measure `docs/RESULT.md` again.
5. Open a pull request, wait for green CI and merge it. **Merging a new version to `main` starts its release:** the workflow tests, tags the commit, stages both packages on npm with provenance and writes the GitHub release as a draft. It fails when the version has no dated section in `CHANGELOG.md`. Do not push the tag by hand.
6. The maintainer approves both packages with 2FA on npmjs.com, under Staged Packages.
7. Nothing: a scheduled check finds both packages on npm and publishes the draft as the latest release. It is set to run every hour, but GitHub starts it far less often (once in the first 12 hours, 2026-12-28), so this can take many hours; the packages can be installed before that. To do it at once, or to repeat a step, use Actions → release → Run workflow, from `main`, with the tag. GitHub stops the scheduled check after 60 days without activity in the repository; turn it on again on the workflow's page.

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
