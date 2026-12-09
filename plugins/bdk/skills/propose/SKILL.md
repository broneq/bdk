---
name: propose
description: 'Opens a BDK Change from an intent or a tracker issue - saves the source word for word, writes the `## Proposal` of the issue body (issue.md in the run directory) with the intent, the acceptance criteria (AC-1..n) and what changes, creates the issue from an intent or fetches it with bdk tracker, checks conditional criteria in the code with the recon block, asks every scope question in one round, opens the scope log, and proposes a light design (scenarios only, one gate after the plan) when nothing is left open. Use when starting a feature or fix in a BDK project, when asked to "start a change", "propose" or "open a change for issue #N", or when /bdk:run reaches the propose stage.'
argument-hint: '"<intent>" | #<issue> | <issue URL> [--name <change>]'
allowed-tools: Bash(${CLAUDE_PLUGIN_ROOT}/bin/bdk *) Bash(gh issue view *) Read Write Edit Glob Grep Agent AskUserQuestion
---

Current BDK configuration of this project:

!`"${CLAUDE_PLUGIN_ROOT}/bin/bdk" config show`

Arguments: $ARGUMENTS

# Propose

Leave one Change whose issue body, kept locally in `.bdk/runs/<name>/issue.md`, opens with a `## Proposal` that says why and what and carries every acceptance point of the source as an AC with a stable id; next to it, the source word for word and a scope log of every change of scope. The acceptance criteria are the reference every later verifier checks against, so never drop, narrow or reinterpret one yourself: only the user does that. Run each command on its own, without `;`, `&&` or pipes; a quoted argument holds no backtick and no `$`. Never commit, create a branch or start the design stage. The only write to the tracker is the issue an intent creates (step 6); the design gate writes the rest.

## 1. Check the configuration

When the block above says `BDK not configured: run /bdk:setup`, or `BDK configuration invalid`, stop: create nothing and tell the user that line (for an invalid one, that `"${CLAUDE_PLUGIN_ROOT}/bin/bdk" config check` lists the problems). Otherwise note `policy.questions` from it (`stop` when absent), `models.explorer` when set, `tracker.kind` and `tracker.instructions`, and the paths `docs.adr.index`, `docs.glossary` and `docs.architecture`.

With a `tracker.kind` other than `github`, every `bdk tracker` step below is done as `tracker.instructions` say, and you write `issue.md` yourself the same way (no `issue.json`). A `bdk tracker` call that stops with `env/tracker-not-github` means the same.

Done when the project is configured, or you have stopped.

## 2. Read the input and name the Change

- An issue reference (`#42`, `42`, `owner/repo#42`, an issue URL): the source is that issue.
- Any other text: the intent, as the user wrote it.
- No argument and no request in the conversation: ask the user what to change, and create nothing until they answer.
- `--name <change>` (as `/bdk:run` passes it): the Change's name, taken off the input. When it does not match `^[a-z0-9][a-z0-9-]*$`, stop: create nothing and name the rule.

Without `--name`, read the project's rules first, `CLAUDE.md` at the root and `.claude/rules/*.md` when present: when one says how a Change is named ("A change is named `v3-<N>-<slug>`"), follow it, N being the issue number. Without such a rule, name it in kebab-case, two to five words of the change; from an issue, `<issue-number>-<slug>` (`42-csv-export`). When the name needs the issue's title, run `"${CLAUDE_PLUGIN_ROOT}/bin/bdk" tracker states --issue <ref>` (one line: reference, state, title). Either way the name matches `^[a-z0-9][a-z0-9-]*$`.

When `.bdk/runs/<name>/issue.md` exists and holds a `## Proposal` heading, stop and report that Change and the path, changing nothing.

Done when you hold the source and the name.

## 3. Read the issue

From an issue, run `"${CLAUDE_PLUGIN_ROOT}/bin/bdk" tracker fetch <ref> --run <name>`: it writes the body to `.bdk/runs/<name>/issue.md` and the rest (title, state, URL, parent, comments) to `issue.json`. When it exits non-zero, stop: create nothing more and quote its error. Read both files. When the body names another issue as the source of its scope (a parent, or an issue it continues or splits from), read that one with `gh issue view <n> --repo <tracker.address> --json number,title,body,state,url,comments`.

From an intent, read nothing from the tracker.

Done when you hold the issue with its comments, or the intent.

## 4. Read what the project already decided

Read, when they exist, the ADR index at `docs.adr.index` and only the ADRs it lists whose module or `governs` paths the change touches, the glossary at `docs.glossary`, and the architecture doc at `docs.architecture`. Read only the code the Impact section needs to name (files and modules); mapping the code is the design stage's work, and checking a condition is recon's (step 7).

Done when you know which decisions and terms bear on the change, or that none do.

## 5. Save the source

Write `.bdk/runs/<name>/source/issue.md` once, with Write, word for word: never summarise, reorder or shorten.

```markdown
# Issue #42: <title>

URL: <url>
State: <state>

## Body

<the body, exactly as fetched>

## Comments

### <author>, <createdAt>

<the comment, exactly>
```

`None.` under `## Comments` when there are none; each source issue of step 3 follows under its own `# Issue #<n>: <title>` heading. From an intent the file holds `# Intent` and the user's words exactly. Nothing changes this file later.

Done when the file exists and its body matches the source line for line.

## 6. Write the proposal

Write the body from the source alone; step 8 applies the answers. Why and what only; no how, no order of work.

```markdown
## Proposal

<Why: the problem in 1-3 sentences.>

### Intent

> <the goal of the source issue, or the intent, word for word>

### Acceptance

- AC-1: <the point, in the source's words where it can be>

### What changes

- <concrete changes; **BREAKING** marks removed or altered behaviour>

### Out of scope

- <what it does not do, naming the issue that owns it (#40)>

### Impact

- <affected code, interfaces, dependencies, users>
```

- **Acceptance**: every acceptance point of the source, its acceptance signal and every point of its scope a user can check, one per line. A conditional point keeps its condition (`- AC-3: If the world builder can seed an expired link: add the expiry variant ...`); a step the source asks to do by hand is an AC too. Ids are never renumbered.
- **What changes** from the scope; **Out of scope** what the source names as out of scope or owned by another issue.
- A change of no behaviour to test (refactoring, tooling, docs) says so in its Why: the design stage then writes no acceptance scenarios.

From an issue, write the body to `.bdk/runs/<name>/issue.md` with Write, replacing what the fetch left there (the source is in `source/issue.md`); GitHub sees it at the design gate. From an intent, write it to `.bdk/runs/<name>/source/proposal.md`, then create the issue: `"${CLAUDE_PLUGIN_ROOT}/bin/bdk" tracker create --title "<a short title of the change>" --body-file .bdk/runs/<name>/source/proposal.md --run <name>`; it writes `issue.md` and `issue.json`. Run it without asking: the spec of a Change is its issue (ADR-0028), and the intent is the consent to file it. When it exits non-zero, stop and quote its error.

Then write `.bdk/runs/<name>/scope-log.md`:

```markdown
# Scope log: <name>

Append only. An AC changes only through an entry By: user.
```

Done when `issue.md` holds the Proposal with Intent, Acceptance, What changes, Out of scope and Impact, and the log exists.

## 7. Check conditional AC in the code

An AC is **conditional** when it holds a condition on the code ("if the world builder can ..."), **unclear** when it names a symbol, file or count the source does not show to exist. With none, write nothing and go to step 8.

Otherwise tell the user in one line, e.g. `Checking AC-3 in the code: bdk:explorer writes .bdk/runs/<name>/explore/propose-recon.md`, and start one agent with the Agent tool in the foreground (`run_in_background: false`): `subagent_type: "bdk:explorer"`, prompt `Run the skill bdk:recon with the arguments: <name> <the AC ids>`, `model` set to `models.explorer.model` and `effort` set to `models.explorer.effort`, each only when the configuration above sets it. Wait for it and read `explore/propose-recon.md`.

Then build `.bdk/runs/<name>/explore/index.md`: read the front matter of every file in `explore/` other than `index.md` and write the whole index again with Write, one line per file:

```markdown
# Explore: <name>

- [propose-recon.md](propose-recon.md) (propose) <question> - <summary>
```

Done when every conditional or unclear AC has a section in the recon file with its `Settles:` line, and the index lists it, or there was none.

## 8. Ask once

List the open scope questions: two readings of the source that change different behaviour; a closed issue; an AC whose condition recon found false (`Settles: does not hold`) or left open; an AC recon shows cannot be met as written; and every AC you would drop, narrow or reinterpret. Each gets options, the default first, and the AC ids it touches. Where a behaviour belongs is not a question: step 4 and the code settle it. With none, ask nothing and go to step 9.

- `policy.questions: stop` and `AskUserQuestion` available: ask them all in this one round, the default first, each option one label and one sentence (at most four per call; ask the rest in the next call of the same round, then go on).
- `decide-and-record`, or `AskUserQuestion` not available: a question that touches no AC takes the default; record it as a bullet of a last subsection `### Decided without the user` of the Proposal and as a log entry `By: setting policy.questions decide-and-record` with `AC: none`. A question that touches an AC is never decided: leave the AC as the source says and append an open entry `By: needs-user`, its default under `After:`. Never put an AC under `### Decided without the user`.

Append each answer or open question to `scope-log.md` with Edit, numbered from `SL-1`:

```markdown
## SL-1
- Stage: propose
- Date: 2026-10-15
- AC: AC-3
- Before: AC-3: If the world builder can seed an expired link: add the expiry variant of the guest test.
- After: dropped
- Why: `seedGuest` takes no `expiresAt` (test/world.ts:41), so the condition does not hold.
- Options: drop AC-3 (default); add `expiresAt` to `seedGuest` and keep AC-3
- By: user
```

Apply each user answer to `issue.md` with Edit: a changed AC keeps its id, its old text struck (`~~...~~`) and the new text after it, naming the entry (`(SL-1)`); a dropped AC is struck whole and named under Out of scope; a changed intent is struck and rewritten the same way; What changes follows. An open `By: needs-user` entry changes nothing in the proposal.

Done when every open question is answered, recorded by the setting, or open as `By: needs-user`.

### The design it needs

A Change with nothing open needs no design loop: a **light design** writes only its acceptance scenarios, `verify-plan` checks them, and one gate after the plan approves scenarios and plan together (ADR-0032). Propose it when all of these hold, judged from the source, the proposal, the recon and step 4:

- the proposal leaves no product or architecture decision open: no two behaviours a user would notice between which the source does not choose (a format, a limit, a default, what a failure shows), no choice of where the logic lives beyond the existing pattern; a change of a screen whose layout or states (loading, empty, error) the source does not settle is such a decision;
- it changes no data model: no new or changed field, table, file format or migration;
- it touches no public interface something outside the Change uses (an exported API, a command's flags, an HTTP endpoint, a config key);
- no scope question of this step stays open as `By: needs-user`.

The number of files does not count: a rename across forty files is simple, a format change in two is not. When one condition fails, propose nothing: the full design runs. Otherwise:

- `policy.questions: stop` and `AskUserQuestion` available: ask it in the round above when there is one, else as its own call: header `Design`, the question `Light design for <name>?` naming the conditions that hold, options `Light design` (recommended; one sentence: scenarios only, verified with the plan, one gate after the plan) and `Full design` (explore, key decisions and a design verifier).
- `decide-and-record`, or `AskUserQuestion` not available: take the light design, `by: policy.questions decide-and-record`.

On a light design, write `.bdk/runs/<name>/design/light.md` with Write: the frontmatter `design: light` and `by: user` (or the setting), then one paragraph naming why each condition holds. `bdk run status` reads it and stops on any other key. On `Full design`, write nothing.

## 9. Verify and report

Check with Read that `issue.md` starts with `## Proposal` and holds its five subsections, and that every acceptance point of `source/issue.md` is an AC of `### Acceptance`, struck only where a `By: user` entry says so. Then report in a few lines:

- the Change name, the issue's reference and the path of `issue.md` (from an issue: GitHub gets the proposal at the design gate);
- the AC ids;
- the source file, and the recon file with its `Settles:` lines when written;
- every scope-log entry written, with its `By:` line; name each `By: needs-user` entry as waiting for the user, answered by `/bdk:design <name>` in a session that can ask;
- every decision taken without the user, exactly the bullets of `### Decided without the user`;
- the design: light (`design/light.md`, with who chose it) or full;
- the next stage: `/bdk:design <name>`.

End your turn there; nothing is committed.
