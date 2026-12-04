# git-identity - one GitHub account and one commit identity per project

`gh` keeps one active account for the whole machine, and `~/.gitconfig` holds one email. So a personal project opens pull requests as your work account and signs commits with your work address. `git-identity` binds a project to a profile once; from then on every `gh` call and every commit in that project, by Claude or any subagent, uses the right account. It works without `bdk`.

## Install

```text
/plugin marketplace add broneq/bdk
/plugin install git-identity@bdk
```

## Use

Create a profile once per account. It walks you through `gh auth login` for a separate config directory and records the commit identity you want:

```text
/git-identity:profile-add private
```

Bind a project to it:

```text
/git-identity:use private
```

Restart Claude Code, then check what is in effect:

```text
/git-identity:status
```

All three commands start only when you type them. At session start, a hook reports the profile the project is bound to, and warns when the binding has not taken effect yet.

## How it works

A profile names two paths: a `gh` config directory and a gitconfig with your commit identity (which includes your own `~/.gitconfig`, so only the identity changes). Binding a project writes them as `GH_CONFIG_DIR` and `GIT_CONFIG_GLOBAL` into the `env` block of `.claude/settings.local.json`. Claude Code passes that block to every session and every process it starts, so nothing depends on a prompt a subagent could miss, and nothing global changes: your plain terminal and your other projects stay as they were.

## Limits

- **Restart after binding.** A change to the `env` block does not reliably reach a running session.
- **Inside Claude Code only.** A `git commit` in a plain terminal still uses your global identity; `includeIf` in `~/.gitconfig` covers that.
- **One profile per session.** A session that spans two projects on different profiles gets one environment.
- **Without Node the hook stays silent.** Everything else works.
