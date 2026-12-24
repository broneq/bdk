# bdk-skill-kit - a validator for Agent Skills and subagent files

`bdk-skill-kit` checks [Agent Skills](https://agentskills.io/specification) and Claude Code subagent files with deterministic rules: frontmatter per host, size, references, layout, duplicate names and thin skills that only front a CLI. Every rule explains itself, so a finding says what to change and why. It works without `bdk`.

A project also sets limits of its own. `description-shape` holds a description to the length and the lists that project allows, so one skill cannot spend the listing budget every installed skill shares; it is off until the project turns it on.

## Install

```text
/plugin marketplace add broneq/bdk
/plugin install bdk-skill-kit@bdk
```

The plugin brings the `skill-check` skill, which runs the bundled `skill-check` CLI. Node 22.18 or later is required.

## Use

Ask Claude to check a skill, or type the command:

```text
/bdk-skill-kit:skill-check
```

Claude also runs it by itself when a skill or an agent is about to be committed and after each iteration of a skill being written. To read why a rule exists and how to fix a finding, ask for the rule's explanation: the checker prints it with `--explain <rule>` (`node ${CLAUDE_PLUGIN_ROOT}/dist/skill-check.mjs --explain <rule>` inside the plugin, `skill-check --explain <rule>` when the project has it as a dev dependency).

Writing a skill stays Anthropic's process (the Agent Skills best practices and the `skill-creator` skill); the kit checks the result.

## In CI

The checker also runs as a dev dependency of a project, for CI and pre-commit hooks. How to pin it, the configuration file and every rule are in the plugin's [README on GitHub](https://github.com/broneq/bdk/tree/main/plugins/bdk-skill-kit#readme).
