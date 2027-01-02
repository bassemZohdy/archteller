#!/usr/bin/env node
// archteller CLI: runs the packaged scripts so `npx archteller@<version> <command>` works.
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const version = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).version;

// A script and the interpreters to try for it, in order.
const python = () => {
  if (process.env.ARCHTELLER_PYTHON) return [[process.env.ARCHTELLER_PYTHON]];
  return [['python3'], ['python'], ...(process.platform === 'win32' ? [['py', '-3']] : [])];
};
const node = () => [[process.execPath]];
const pythonNeeds = 'python3 with playwright and a Chrome install (pip install playwright). Set ARCHTELLER_PYTHON to use a specific interpreter.';

const commands = {
  validate: { script: 'scripts/validate.mjs', min: 1, args: "<spec.json|architecture.json|timeline.json> [--json] [--root DIR] [--strict]", interpreters: node },
  init: { script: 'scripts/init.mjs', min: 2, args: '<architecture|calm|streaming|c4|flow|state|sequence|timeline|entity|class|swimlane|deployment|tree|mindmap|stories> <spec.json>', interpreters: node },
  diff: { script: 'scripts/diff.mjs', min: 2, args: '<old.json|architecture.json|timeline.json> <new.json|architecture.json|timeline.json> [--full] [--json]', interpreters: node },
  fmt: { script: 'scripts/fmt.mjs', min: 1, args: '<spec.json> [--check]', interpreters: node },
  types: { script: 'scripts/types-cli.mjs', min: 0, args: '', interpreters: node },
  build: { script: 'scripts/build.mjs', min: 2, args: "<spec.json|architecture.json|timeline.json> <out-dir> [--json] [--features 3d,voice]", interpreters: node },
  export: {
    script: 'scripts/export.mjs', min: 2, args: '<spec.json|architecture.json|timeline.json> <out-dir> [--png] [--theme light|dark] [--view 2d|3d] [--profile document [--animated]] [--story <id>] [--spec]', interpreters: node,
    // --png renders the SVGs the export just wrote; the SVGs are kept when that step fails.
    flag: '--png',
    then: { script: 'scripts/export_png.py', interpreters: python, modules: ['playwright'], pass: (a) => [a[1]], missing: `archteller export --png needs ${pythonNeeds}` },
  },
  verify: {
    script: 'scripts/verify.py', min: 2, args: '<spec.json|architecture.json|timeline.json> <out-dir> [--shots DIR] [--label NAME] [--no-determinism] [--browser chrome|firefox|webkit]',
    interpreters: python, modules: ['PIL', 'numpy', 'playwright'],
    missing: `archteller verify needs python3 with Pillow, numpy and playwright and a Chrome install (pip install pillow numpy playwright). Set ARCHTELLER_PYTHON to use a specific interpreter.`,
  },
};

const usage = () => `Usage: archteller <command> [args]\n\n${Object.entries(commands)
  .map(([name, c]) => `  ${name} ${c.args}`).join('\n')}\n\n  --help, --version\n`;
const commandUsage = (name) => `Usage: archteller ${name} ${commands[name].args}`.trimEnd();
const HELP_FLAGS = ['--help', '-h'];
const fail = (message, code = 2) => { process.stderr.write(`${message}\n`); process.exit(code); };

// Whether a Python starts and has the modules a script imports: without them the script would end in a traceback, not in what to install.
const canRun = (exe, pre, modules) => spawnSync(exe, [...pre, '-c', `import sys, importlib.util as u; sys.exit(any(u.find_spec(m) is None for m in ${JSON.stringify(modules)}))`], { stdio: 'ignore' }).status === 0;

// Runs a script with the first interpreter that can run it; returns its exit status, or null when there is none.
const runScript = (step, args) => {
  for (const [exe, ...pre] of step.interpreters()) {
    if (step.modules && !canRun(exe, pre, step.modules)) continue;
    const run = spawnSync(exe, [...pre, join(root, step.script), ...args], { stdio: 'inherit' });
    if (run.error?.code === 'ENOENT') continue; // interpreter not found: try the next one
    if (run.error) fail(`archteller could not run ${step.script}: ${run.error.message}`);
    return run.status ?? 1;
  }
  return null;
};

const [name, ...rawArgs] = process.argv.slice(2);
if (name === '--version' || name === '-v') { process.stdout.write(`${version}\n`); process.exit(0); }
if (name === '--help' || name === '-h') { process.stdout.write(usage()); process.exit(0); }
const command = Object.hasOwn(commands, name) && commands[name];
if (!command) fail(`${name ? `Unknown command: ${name}\n` : ''}${usage()}`);
const asksHelp = rawArgs.some((a) => HELP_FLAGS.includes(a));
// `--help` or `-h` after the command name prints its usage and runs nothing; `verify` passes it to its script's parser.
if (asksHelp && name !== 'verify') { process.stdout.write(`${commandUsage(name)}\n`); process.exit(0); }
const flagged = command.flag && rawArgs.includes(command.flag);
// --png renders the step SVGs, which the document profile does not write: refuse the pair before anything runs.
if (flagged && rawArgs.includes('--profile')) fail(`export --png renders the step SVGs, and --profile document writes none. Fix: run them separately, or drop --png`);
const args = command.flag ? rawArgs.filter((a) => a !== command.flag) : rawArgs;
// `verify --help` or `-h` goes to the script's own parser; the others need their positional arguments.
if (args.length < command.min && !(name === 'verify' && asksHelp) && !(name === 'diff' && args.includes('--json'))) fail(`Missing arguments for ${name}.\n${commandUsage(name)}`);

if (name === 'types' && args.length) fail(commandUsage(name));

const status = runScript(command, args);
if (status === null && asksHelp) { process.stdout.write(`${commandUsage(name)}\n`); process.exit(0); }
if (status === null) fail(command.missing || `archteller could not find an interpreter for ${command.script}`);
if (status !== 0 || !flagged) process.exit(status);

const after = runScript(command.then, command.then.pass(args));
if (after === null) fail(command.then.missing);
process.exit(after);
