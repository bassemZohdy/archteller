# ArchTeller for Claude

ArchTeller turns a short description of a system into one offline HTML page that plays as a story, step by step: architecture diagrams (from current to target, C4 levels, or straight from a FINOS CALM file), process flows, state machines, sequence diagrams, timelines, data models and more, in light and dark. Ask Claude for "an animated diagram of ...", or call the skill as `/archteller:archteller`.

## Install ArchTeller first

This plugin holds instructions only. The diagrams are built by the ArchTeller command line tool, which you install yourself, once. It needs [Node.js](https://nodejs.org) 22 or later.

For every project on your machine:

```bash
npm install --global archteller
```

Or for one project only:

```bash
npm install --save-dev archteller
```

The same command updates it. Then add the plugin, when you do not have it yet:

```text
/plugin install archteller --marketplace bassemZohdy/archteller
```

ArchTeller has one dependency, `elkjs` (the layout engine), and together they take about 10 MB. The package is published from [its public repository](https://github.com/bassemZohdy/archteller) with npm provenance.

## What the plugin runs

The skill runs the `archteller` you installed, and nothing else from npm. It never downloads or installs a package. When ArchTeller is missing or too old, Claude says so and stops.

`archteller` reads the files you name and writes the page to the folder you name. It makes no network request and collects no data; see the [privacy page](https://github.com/bassemZohdy/archteller/blob/main/PRIVACY.md).

## Optional tools

- **Checking a page in a browser, and PNG export:** Python 3 with `pillow`, `numpy` and `playwright`, and Chrome. Without them the page is still built and its layout is still checked.
- **Writing and checking CALM files:** FINOS's own command line tool, the package `@finos/calm-cli`. `calm init-ai -p claude` adds FINOS's `calm` skill to a repository, and its [architecture-discovery skill](https://calm.finos.org/tutorials/build-a-calm-architecture/architecture-discovery-skill-tutorial) drafts a CALM file from code.

## Help

Questions and problems: [open an issue](https://github.com/bassemZohdy/archteller/issues). License: MIT.
