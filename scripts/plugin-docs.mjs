// The Claude plugin ships Markdown only; its copy of the reference docs calls the ArchTeller the user installed, not repo scripts, and
// installs nothing (TASK-238). It names no version number: the plugin's manifest is the one place that does.
const npx = 'npx --no-install archteller';
const rules = [
  [/^npm install[^\n]*\n/gm, ''],
  [/node scripts\/validate\.mjs\s+examples\/01-monolith-to-services\/spec\.json/g, `${npx} validate spec.json`],
  [/node scripts\/build\.mjs\s+examples\/01-monolith-to-services\/spec\.json examples\/01-monolith-to-services/g, `${npx} build spec.json out/`],
  [/python3 scripts\/verify\.py examples\/01-monolith-to-services\/spec\.json examples\/01-monolith-to-services --shots examples\/01-monolith-to-services\/screenshots/g, `${npx} verify spec.json out/ --shots shots/`],
  [/`node scripts\/build\.mjs`/g, '`archteller build`'],
  [/`verify\.py` needs/g, '`verify` needs'],
  [/`scripts\/metrics\.mjs`/g, 'its text-metrics module'],
  [/`scripts\/validate\.mjs`/g, 'the packaged validator'],
  [/^- \*\*By hand or with the user:\*\* `calm init-ai[^\n]*$/m, "- **By hand or with the user:** FINOS's `calm` skill guides nodes, relationships, interfaces, controls, flows, patterns and timelines. It comes with FINOS's command line tool; the plugin's README names it. Do not install it."],
];

// Generated docs are always LF, whatever the checkout's line endings (core.autocrlf writes CRLF on Windows).
const toLf = (text) => text.replace(/\r\n/g, '\n');

export const toPluginDoc = (text) => rules.reduce((t, [from, to]) => t.replace(from, to), toLf(text));
