# Running ArchTeller

Part of the skill in `SKILL.md`; read it before the first command.

The user installs ArchTeller; this skill only runs what is installed. Never install or download it, or any other tool this skill names.

## Find it

Where this skill shows `archteller <command>`, run `npx --no-install archteller <command>` in the user's project. It runs the project's own copy, or else the one installed on the machine, and downloads nothing. Before the first command, ask for the version:

```bash
npx --no-install archteller --version
```

- **It prints a version.** Compare it with the `version` in this plugin's manifest (`.claude-plugin/plugin.json`, in the plugin's top folder, two folders above this skill). The same or a newer one is fine. With an older one some fields of this skill may be unknown: tell the user, and that the plugin's README says how to update it, and stop.
- **It stops with an error about a missing package.** Tell the user that the plugin needs ArchTeller, that the plugin's README says how to install it, and stop. When the project's `package.json` names `archteller`, its dependencies are not installed yet: say that instead.
