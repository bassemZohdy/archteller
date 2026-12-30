# ArchTeller Claude Code plugin

This plugin provides one skill, `archteller`, for building a self-contained offline HTML file that plays a diagram as a story, step by step: an architecture moving from current to target, on C4 levels or from a FINOS CALM file, a process flow, a state machine, a sequence diagram, a project timeline, an entity-relationship or class diagram, a swimlane process, a deployment view, a tree or a mind map. It reads a data-only JSON spec, validates it, runs ELK at build time, bakes the geometry, and plays the result with vanilla Web Animations. Use it for transition walkthroughs, request/response flows, CHANGED/UNCHANGED states and playback controls; not for static diagrams, user stories or editable diagrams.

Invoke it as `/archteller:archteller` when installed as a plugin, or `/archteller:archteller@archteller` when installed from this repository's marketplace. Install from the public marketplace, after ArchTeller itself (`npm install --global archteller`):

```text
/plugin install archteller --marketplace bassemZohdy/archteller
```

Development uses symlinks to the repository root; `node scripts/package-plugins.mjs` regenerates the Markdown-only marketplace plugin at `skills/archteller` (its skill runs the `archteller` that the user installed, and never installs it) and a local validation copy at `dist/claude-plugin`.
