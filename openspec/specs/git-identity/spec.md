# git-identity Specification

## Purpose
Defines the skill layout of `git-identity`, the plugin that binds a project to a GitHub account and a git commit identity: one skill with actions, usable as a plain Agent Skill and inside the plugin. The plugin's runtime choices are in its ADR, `plugins/git-identity/docs/decisions/0001-runtime-and-stack.md`.

## Requirements

### Requirement: One skill with actions

The git-identity plugin SHALL ship exactly one skill, `skills/git-identity/`, whose first argument names the action: `use <profile>` binds the current project to a profile, `status` reports the account and identity in effect, `profile-add <name>` creates a profile. Each action's workflow SHALL live in `skills/git-identity/references/<action>.md`, and `SKILL.md` SHALL hold the facts more than one action needs: where the registry and a profile's files live, the registry format, what a binding is, and how a gh login is checked. With no action or an unknown one, the skill SHALL list the three actions and ask which to run. The skill SHALL be user-invocable only.

#### Scenario: Layout

- **WHEN** a contributor lists `plugins/git-identity/skills/`
- **THEN** it holds only `git-identity/`, with `SKILL.md` and `references/use.md`, `references/status.md` and `references/profile-add.md`

#### Scenario: No action

- **WHEN** the user runs `/git-identity` with no arguments
- **THEN** the skill lists `use`, `status` and `profile-add` and asks which one to run, and changes no file

#### Scenario: Old names are gone

- **WHEN** `git grep` searches `plugins/` and `docs/`, changelogs left out, for the plugin command forms of the three old skills (`git-identity:` followed by `use`, `status` or `profile-add`)
- **THEN** it finds none

#### Scenario: Never started by the model

- **WHEN** a contributor reads the skill's frontmatter
- **THEN** it sets `disable-model-invocation: true`

### Requirement: Works as a plain skill and inside the plugin

The skill directory SHALL work when copied on its own into a skills directory, as the `skills` CLI does: it SHALL NOT use `${CLAUDE_PLUGIN_ROOT}` or any file outside its directory, and no step SHALL depend on the plugin's `SessionStart` hook. Inside the plugin it SHALL pass the plugin's validation.

#### Scenario: Copy outside the repository

- **WHEN** `skills/git-identity/` is copied into an empty directory's `skills/` and `skill-check --strict` runs there with the claude-code profile
- **THEN** it reports no finding

#### Scenario: Plugin validation

- **WHEN** `claude plugin validate plugins/git-identity --strict` runs
- **THEN** it passes

#### Scenario: Plain install

- **WHEN** the skill is installed in a project's `.claude/skills/` without the plugin and the user runs `/git-identity status`
- **THEN** it reports the binding, the active gh login and the commit identity, with no hook installed

### Requirement: The single-skill layout is a major release

The Change that replaced the three skills with one SHALL be released as git-identity `1.0.0`.

#### Scenario: Next release

- **WHEN** release-please builds the first git-identity release pull request after the Change reaches `main`
- **THEN** it sets `version` in `plugins/git-identity/.claude-plugin/plugin.json` to `1.0.0`
