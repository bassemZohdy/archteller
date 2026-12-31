# Tests

The test inputs are the worked examples in `../examples/`; this folder holds only test code and one generated output folder.

- `*.test.mjs` — node tests for the validator, builder, CLI, export, packaging and docs. `examples.test.mjs` builds every example; `hardening.test.mjs` feeds the validator and the build malformed and hostile specs (markup in text, bad colours and kind names, wrong field shapes) and checks a symlinked install; `plugin-folder.test.mjs` and `skill-docs.test.mjs` hold the generated plugin copies and the docs to the code.
- `fixtures/large-diagram.json` — a picture too large for one screen, for the natural-size mode and two-axis following.
- `fixtures/calm/` — small CALM files: architectures, one of them with secrets, a flow document, a pattern, a timeline, a decorator, and a pair with its second file.
- `fixtures/closed-levels.json` — boundaries drawn closed, one inside the other.
- `calm-validate.mjs` — not a test file: runs FINOS's `calm validate` on every CALM file of the examples, and on a broken copy that must fail. It fetches the tool through npx: `node tests/calm-validate.mjs <report-dir>`.
- `helpers.mjs`, `helpers-*.mjs`, `page_browser.py` — shared by the tests: the repository's folder, temporary folders that are removed at the end, starting a browser, running Python, writing a CALM timeline.
- `fixtures/swimlane-triage.json` — a swimlane with four lanes, for the message about a label that touches a card.
- `fixtures/oauth-login.json`, `fixtures/ticketing-model.json` — two former examples that tests still build: a sequence and an entity diagram.
- `change-test.py` — spec-only change to `04-smart-city-agent` (sixth service/proxy, seventh step), rebuilt and verified.
- `change-test-output/` — what `change-test.py` wrote: the changed spec, its page and the verifier result. Generated; never edit by hand. `step-7.png` is a screenshot of its new step, taken separately.

Run:
```bash
cd ..                       # skill root
npm install                 # once; elkjs is build-time only
npm test                    # node --test tests/*.test.mjs
python3 tests/change-test.py   # needs Python 3 with Pillow, numpy, playwright, and a browser
python3 scripts/verify-all.py  # verifies every example; exits 1 when any fails
```

The browser tests skip themselves when their tools are missing, so a plain `npm test` passes without a browser but checks less. For the full run:

```bash
python3 -m venv .venv && .venv/bin/pip install playwright pillow numpy
npm install --no-save playwright      # the node package, for keys.test.mjs and the other page tests
export PATH="$PWD/.venv/bin:$PATH"
export CHROME_PATH=/path/to/chrome    # optional: else an installed Chrome or Chromium, else Playwright's own
npm test
```

A full run reports no skipped test. CI runs the plain tests on Node 22 and 24 and on Windows, and, in a second job, builds and verifies two examples, one of them from a CALM file, and the large fixture in Chrome. A third job verifies five examples (one in Arabic), the large fixture, the 3D view and right-to-left text in Firefox (Linux) and in WebKit (macOS), and a fourth runs `calm-validate.mjs`.

To rebuild and re-verify an example (run verifications one after another on macOS, where concurrent Chrome instances contend; four at once are fine on Linux):
```bash
node scripts/build.mjs examples/01-monolith-to-services/spec.json examples/01-monolith-to-services
python3 scripts/verify.py examples/01-monolith-to-services/spec.json examples/01-monolith-to-services --shots examples/01-monolith-to-services/screenshots
```

To run the same gates in another engine, install Playwright's build of it once and name it. Write to a folder outside `examples/`: the committed `verify.json` files are Chrome's.
```bash
python3 -m playwright install firefox webkit
node scripts/build.mjs examples/01-monolith-to-services/spec.json /tmp/asb
python3 scripts/verify.py examples/01-monolith-to-services/spec.json /tmp/asb --browser webkit
```
