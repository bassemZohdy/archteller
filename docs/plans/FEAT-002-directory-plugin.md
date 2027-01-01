# FEAT-002 Markdown-only Claude plugin

Built in 1.x under the old name. Since TASK-238 (2026-12-30) the plugin fetches nothing: it runs the ArchTeller that the user installed. What the directory asks today is in `HANDOFF.md`, "Before the new submission".

## Goal

Ship arch-storyboard so Anthropic's plugin directory accepts it without Verified status: a plugin folder that holds only Markdown, JSON, PNG and text files, with the builder fetched from npm at a pinned version.

## Scope

- `skills/arch-storyboard/` holds the plugin: `.claude-plugin/plugin.json`, `.claude-plugin/icon.png`, `skills/arch-storyboard/SKILL.md`, generated `references/*.md` and `assets/icons.txt`.
- `.claude-plugin/marketplace.json` points its only plugin at `./skills/arch-storyboard`.
- The skill runs `npx arch-storyboard@<version>` for validate, build and verify, where the version equals `package.json`.
- The pattern follows byAbas/archgram: a pinned npx call, a check for an already-installed copy with `--no --offline`, and a question to the user before any download.

## Out of scope

- Verified status, a domain and appeals.
- Publishing to npm and submitting in the portal: both are manual steps (done for 1.x; the new submission is TASK-209).
- Changing the spec format or the generated HTML.

## Decisions

- Marketplace users get this Markdown-only plugin, which needs Node and network on first use. The old script-bearing copy in `marketplace/plugins/arch-storyboard` is retired.
- `verify` stays optional: it needs Python and headless Chrome.
- The repo root keeps `scripts/`; the directory scanner reads only the submitted plugin folder.
- The generator, not hand edits, copies `references/*.md` into the plugin, so the plugin cannot drift from the root skill.

## Questions, closed

- `arch-storyboard@1.0.1` had to be published before anyone used the plugin: it was, and later versions after it.
- The portal's checks, not ours, decide acceptance: they did, see "Claude plugin directory" in `HANDOFF.md`.
