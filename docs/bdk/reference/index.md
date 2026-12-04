# Overview - every skill, agent, command, setting, rule and hook of bdk, generated from the plugin

The pages of this section are generated from the plugin's sources (skill and agent files, `hooks.json`, the `bdk` command declarations, the settings schema and the rule files), so they always match the version this site documents. A check in the BDK repository fails when a page and the sources disagree.

## The pages

- [Skills](./skills.md): every `/bdk:` command and block, with its arguments and who starts it.
- [Agents](./agents.md): the subagents the skills start, with their models and tools.
- [CLI](./cli.md): every `bdk` command, as `--help` prints it.
- [Settings](./settings.md): every key of `.bdk/settings.yaml`, with its type and default.
- [Rules](./rules.md): every rule of the rule pack, with the id a `rules` entry names to switch it off or narrow it.
- [Hooks](./hooks.md): what runs at session start and before Bash commands.
