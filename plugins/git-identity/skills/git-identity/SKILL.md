---
name: git-identity
description: Binds a project to a GitHub account and a git commit identity through named profiles, so every gh call and every commit in it uses the right one. Actions - use binds the project to a profile, status shows what is in effect, profile-add creates a profile. Use when a project must commit and call gh as a given account, or when a commit or gh call may have gone out under the wrong one.
argument-hint: "use <profile> | status | profile-add <name>"
disable-model-invocation: true
allowed-tools: Read Write Edit Bash AskUserQuestion
---

Arguments: $ARGUMENTS

# git-identity

A profile is a name that ties one GitHub account to one git commit identity. A
project is bound to a profile through environment variables, so `gh`, `gh-axi`
and `git` all follow it without anyone having to remember anything.

## Choose the action

The first word of the arguments is the action; the words after it are its
arguments.

| Action | What it does | Workflow |
|---|---|---|
| `use <profile>` | Bind the current project to a profile | [references/use.md](references/use.md) |
| `status` | Show the account and identity in effect, and flag disagreements | [references/status.md](references/status.md) |
| `profile-add <name>` | Create a profile: a GitHub account plus a commit identity under one name | [references/profile-add.md](references/profile-add.md) |

Read the workflow file of the action and follow it. With no action, or one not
in the table, show the three actions with a line each and ask which one to run.
Never guess an action from a profile name.

The workflows name the skill as `/git-identity <action>`, its name as a plain
skill. Installed as the git-identity plugin it runs as
`/git-identity:git-identity <action>`; when you point the user at an action,
use the form they invoked.

## Profiles

| What | Where |
|---|---|
| Registry | `${XDG_CONFIG_HOME:-~/.config}/git-identity/profiles.json` |
| gh config for a profile | `${XDG_CONFIG_HOME:-~/.config}/gh-<name>` |
| git identity for a profile | `${XDG_CONFIG_HOME:-~/.config}/git-identity/<name>.gitconfig` |

Resolve `XDG_CONFIG_HOME` once at the start and use absolute paths from then on.

The registry is the only record of every profile. A missing registry is
`{"version": 1, "profiles": {}}`. Its format:

```json
{
  "version": 1,
  "profiles": {
    "<name>": {
      "ghConfigDir": "<absolute path>",
      "gitConfig": "<absolute path>",
      "login": "<github login, for display only>"
    }
  }
}
```

A profile's `ghConfigDir` is `gh-<name>` by convention; the plain `gh`
directory is a profile reusing the account already logged in.

## Bindings

A project is bound to a profile when its `.claude/settings.local.json` holds,
inside `env`:

| Key | Value |
|---|---|
| `GH_CONFIG_DIR` | profile's `ghConfigDir` |
| `GIT_CONFIG_GLOBAL` | profile's `gitConfig` |

Claude Code applies an `env` block to every session and every subprocess it
spawns, but changes to it do not reliably reach a session that is already
running: a binding takes effect after a restart of Claude Code.

## Checking a gh login

A profile's login works when both hold:

- `<ghConfigDir>/hosts.yml` exists. If not, the profile was never logged in or
  was logged out.
- `GH_CONFIG_DIR=<ghConfigDir> gh api user --jq .login` returns the login the
  registry recorded.
