---
name: run
description: 'Autopilot over a queue of Changes from an intent, an issue or a list of issues - each on its own branch through propose, design, plan, execute, auto-review and close until it has a pull request; --until STAGE stops after a stage. Resumes from files. Use when asked to carry a feature, an issue or several issues end to end, to "run" or "continue the run", or to work through a list of issues to pull requests.'
argument-hint: '[--until <stage>] ["<intent>" | #<issue> [#<issue> ...]]'
allowed-tools: Bash(${CLAUDE_PLUGIN_ROOT}/bin/bdk *) Bash(git *) Bash(gh *) Read Write Edit Glob Grep Skill Agent SendMessage ToolSearch AskUserQuestion
---

Current BDK configuration of this project:

!`"${CLAUDE_PLUGIN_ROOT}/bin/bdk" config show`

Arguments: $ARGUMENTS

# Run

You run a queue of Changes through the stage skills, one Change at a time, each on its own branch, until each has a pull request. You compose; you never do a stage's work: you do not write a proposal, a spec, a design, a plan part or code, review, triage or open a pull request yourself, and you commit only through the `commit` skill, before execute, and you never answer a stage's question or pass a gate for the user. The only file you write is the **run file** of this checkout, the `file` `bdk run status` names: `.bdk/runs/run.json` in the main worktree, `.bdk/runs/run.<worktree>.json` in a linked one, so worktrees that share `.bdk/runs/` each run their own queue. You never rebase, reset, force-push, merge or stack one Change's branch on another's. Run each command on its own, without `;`, `&&` or pipes.

The stages, each called with the Skill tool:

| Stage | Skill and arguments |
|---|---|
| `propose` | `bdk:propose` with `#<issue> --name <change>`, or `"<intent>" --name <change>` |
| `design` | `bdk:design` with `<change>` |
| `plan` | `bdk:plan` with `<change>` |
| `execute` | `bdk:execute` with `<change>` |
| `auto-review` | `bdk:auto-review` with `<change>` |
| `close` | `bdk:close` with `<change> --base <base>` |

**A stage's end is not the run's end.** Every stage skill ends with a report and "end your turn". Inside a run that ends the stage only: give its report in one or two lines and go back to step 7. When a stage starts a background `bdk:lead` and tells you to wait for its notification, end your turn; when the notification arrives, finish that stage as its skill says, then go back to step 7. Stop only where this skill says to stop.

**Files, not memory.** After a break or a compaction, everything you need is in the run file, `bdk run status --json` and the run files; read them again instead of recalling.

## 1. Check the configuration

When the block above says `BDK not configured: run /bdk:setup` or that the configuration is invalid, stop: write nothing, create no branch, call no stage, and reply with that line.

Done when the project is configured.

## 2. Load or build the queue

A Change of a queue is **done** when `bdk run status` says `done`: `.bdk/runs/<change>/close/pr.md` exists, or the Change was split into sub-issues at its design gate.

**Stop point.** Take `--until <stage>` out of the arguments first; the rest are the arguments below. `<stage>` is one of `propose`, `design`, `plan`, `execute`, `auto-review`: this call runs each Change through that stage and no further (`--until design`: to the approved design gate; `--until plan`: to a passed plan). Any other value: stop, write nothing, and name the five. The stop point belongs to this call only: it is kept as `"until"` in the run file so a resume after a compaction still sees it, and a call without `--until` removes it, so the next `/bdk:run` continues every Change past its stop.

Run `"${CLAUDE_PLUGIN_ROOT}/bin/bdk" run status --json`. Exit 0: the run file is its `file`. `env/no-run`: there is no run file; its message names the one to write (`no run: <file> is missing`); when its hint says to rename `run.json`, quote the hint, write nothing, and stop. Any other error: quote it and stop.

- No arguments, the run file exists: read it, set `"until": "<stage>"` in it with Edit when this call has `--until`, or remove the key when it has none and the file holds one, and go to step 4.
- No arguments, no run file: ask the user what to run (an intent or issues), write nothing, and stop.
- Arguments, and the run file holds a Change that is not done: change nothing. Reply with its queue (each Change, done or not) and that `/bdk:run` without arguments continues it, and stop.
- Arguments otherwise: go to step 3; the new queue replaces a finished run file.

A run file of another checkout (`.bdk/runs/run*.json` other than yours) is never yours to edit or wait for: its queue runs in its own worktree.

Done when you hold a queue, or stopped.

## 3. Build a new queue

1. **Input.** Issue references (`#12`, `12`, `owner/repo#12`, an issue URL), one or more; anything else is one intent.
2. **Issues.** Run `"${CLAUDE_PLUGIN_ROOT}/bin/bdk" tracker states --issue <ref> --issue <ref> ...` once, with every issue: it prints each one's reference, state and title. When it exits non-zero, stop: write nothing and quote the error.
3. **Names.** An intent: kebab-case, two to five words of the change. An issue `<n>`: when a directory `.bdk/runs/<n>-*/` exists, its name; else `<n>-<slug>`, the slug two to four kebab-case words of the title. Every name matches `^[a-z0-9][a-z0-9-]*$`. A Change belongs to one queue at a time: Grep the other run files (glob `.bdk/runs/run*.json`) for `"change": "<name>"` of each name; when one holds it and `"${CLAUDE_PLUGIN_ROOT}/bin/bdk" run status --change <name>` does not say `done`, stop: write nothing, and name the Change and the run file that queues it.
4. **Blockers.** For each issue whose `.bdk/runs/<change>/issue.json` is missing, run `"${CLAUDE_PLUGIN_ROOT}/bin/bdk" tracker fetch <ref> --run <change>` (never over an existing copy: it holds the run's edits). An issue's blockers are the references in `blockedBy[].ref` of that `issue.json` and every `#<n>` on a line starting with `Blocked by` of its `body`. Keep only issues of this queue; a blocker outside the queue is no reason to wait (name it in the final report). With `tracker.kind` other than `github`, read the issues and their blockers as `tracker.instructions` say.
5. **Order.** Put each Change after every Change that blocks it; otherwise keep the user's order. On a cycle, stop: write nothing and name the issues of the cycle.
6. **Base.** `git branch --show-current`; when it prints nothing (detached `HEAD`), `git symbolic-ref --short refs/remotes/origin/HEAD` without its `origin/`, else `main`.
7. **Mode.** `interactive` when the `AskUserQuestion` tool is available in this session, else `non-interactive`.
8. **Write** the run file with Write, `current` the first Change:

```json
{
  "version": 1,
  "mode": "interactive",
  "base": "main",
  "queue": [
    { "change": "2-mark-void-entries", "issue": 2 },
    { "change": "1-skip-void-in-balance", "issue": 1, "blocked-by": ["2-mark-void-entries"] }
  ],
  "current": "2-mark-void-entries"
}
```

A Change from an intent has `"intent": "<the intent>"` instead of `issue`. Omit `blocked-by` when there is none. With `--until <stage>`, add `"until": "<stage>"` at the top level. Run `"${CLAUDE_PLUGIN_ROOT}/bin/bdk" run status`: when it exits non-zero, fix the file it names and run it again.

Done when `bdk run status` exits 0 on the new run file.

## 4. Take the next Change

Go through the queue in order and take the first Change that is neither done, nor waiting in this run, nor marked `needs-user` in this run, nor stopped at the stop point in this run:

- Its branch exists (`git rev-parse --verify --quiet refs/heads/<change>` prints a commit): it has started. Go to step 6, switch only.
- No branch: it has not started. Go to step 5.

When no Change is left, go to step 9.

Done when you hold the next Change, or none is left.

## 5. Check its blockers

For each Change named in the entry's `blocked-by`:

- Not done: the blocker is not merged.
- Done by a split: merged when each of its sub-issue Changes (step 7.3) is.
- Done: read the `PR:` line of its `close/pr.md` and run `gh pr view <url> --json state`. Merged only when it prints `"state":"MERGED"`; any other state, or a `gh` error (quote it in the report), is not merged.

When a blocker is not merged, the Change **waits**: do not create its branch, call no stage for it, note it with its blockers and their pull requests, and go back to step 4 for the next Change. Otherwise go to step 6.

Done when the Change waits or may start.

## 6. Switch to its branch

1. When `git branch --show-current` already prints `<change>`, skip to 4.
2. Run `git status --porcelain`. When it lists anything, stop the run: name the files and the branch they are on, and say that `/bdk:run` continues once they are committed or the Change on that branch is continued. Never carry one Change's files onto another branch.
3. Started Change: `git switch <change>`. New Change: when `git remote` lists `origin`, run `git fetch origin <base>`; then `git switch --no-track -c <change> origin/<base>` when `git rev-parse --verify --quiet origin/<base>` prints a commit, else `git switch -c <change> <base>`. The base after the fetch holds every merged blocker; no Change starts on another Change's branch.
4. When `current` in the run file is not `<change>`, set it with Edit.

Tell the user in one line, e.g. `Change 2 of 3: 1-skip-void-in-balance on its branch from origin/main`.

5. **Needs the user.** Grep `.bdk/runs/<change>/scope-log.md` for `By: needs-user` and `Answers: SL-` lines. An entry is open when it says `By: needs-user` and no later entry says `Answers: SL-<its number>`. With an open entry, set `"needs-user": "SL-<n>"` (the first open one) on the Change's queue entry in the run file with Edit, tell the user in one line (`run: 2-void-entries needs the user - SL-1 (AC-3): <its question>`), call no stage for it, and go back to step 4 for the next Change. Before you leave it, when `git status --porcelain` lists files (a design leaves its ADRs and docs uncommitted), commit them as step 7.5 does, so the next Change switches from a clean tree. Without one, and the entry carries `needs-user`, remove the key with Edit and go on.

Done when `<change>` is checked out and `current`, and it has no open scope-log entry, or it is marked `needs-user`.

## 7. Run its stages

1. Run `"${CLAUDE_PLUGIN_ROOT}/bin/bdk" run status --json` and read the entry of `<change>`.
2. Take its `stage`. A file in its `stale` list was written against an input that changed since (an edit of `issue.md` or of a plan part, by you or another tool): the stage it names runs again, and only its verifier unless the new report fails (ADR-0031). When its `step` is `stale-after-execute`, the design or the plan changed after a part was committed: BDK does not plan again on top of built parts. Go to step 8 and name the two ways on: revert the branch to its base and run `/bdk:run` again, or start a new Change for the edit.
3. `done`: tell the user the `PR:` line of `close/pr.md` and go back to step 4. Done because it was split into sub-issues (`design/split.json`): add one queue entry per entry of `split.json` right after the Change, with Edit: `"change": "<change>-<key>"`, `"issue"` the number of the `url` in `.bdk/runs/<change>-<key>/issue.json`, and `"blocked-by"` naming `<change>-<key>` of each key in its `blocked-by`, unless the queue holds them already. Tell the user the sub-issues in one line, and go back to step 4.
4. **Stop point.** When the run file holds `"until"` (`bdk run status` shows it as `until`) and the stage comes after it in the order `propose`, `design`, `plan`, `execute`, `auto-review`, `close`, the Change has reached its stop point: call no stage for it. When `git status --porcelain` lists files (a design leaves its ADRs and docs uncommitted), call the Skill tool with `bdk:commit` and the arguments `the files the design of Change <change> left in the tree`, so the next Change switches from a clean tree. Tell the user in one line (`run: 2-mark-void-entries stopped after design - next: plan`) and go back to step 4. Gates and questions before the stop point still reach the user as `policy.*` says.
5. Stage `execute`: the execute lead builds only on a clean tree, and the design stage may leave files in it (ADRs, docs); the spec and the plan are under the ignored `.bdk/runs/`. When `git status --porcelain` lists files, call the Skill tool with `bdk:commit` and the arguments `the files the design of Change <change> left in the tree` first.
6. Before every stage call, check the scope log as step 6.5 says (propose may just have written an open entry): with an open entry, mark the Change `needs-user` and go back to step 4.
7. Tell the user in one line which stage runs and why (`run: bdk:plan 1-skip-void-in-balance - design verify-2.md PASS, gate approved`), and call the stage's skill from the table. Follow it to its end.
8. Run the status again. When the Change's stage changed (it moved on, the design gate is now approved, or a light design is back at `design` for its one gate after the plan), go back to 2. When it is the same stage, check the scope log as step 6.5 says: with an open entry, mark the Change `needs-user` there and go back to step 4; otherwise go to step 8.

Done when the Change is done (step 4 next), or a stage stopped (step 8 next).

## 8. Stop on a stage that did not reach its end

A stage that ends without moving the Change on, with no open scope-log entry (step 6.5 handles that one), is waiting for something only the user can give: a gate or a question, a blocked part, a spent budget, a failing spec-conformance report, a failed push. Stop the run here; do not start another Change. Reply with:

- the Change, its branch and the stage;
- the stage's own reason, in its words (its report, its blockers, its command);
- what the other Changes of the queue are: done with their pull request, not started, or waiting;
- that `/bdk:run` continues the queue once the cause is resolved.

End your turn there.

## 9. Final report

Every Change is done, waits, stopped at the stop point or needs the user. Reply with:

1. One line per Change in queue order: the `PR:` and `Base:` lines of its `close/pr.md`; `split into` with its sub-issue Changes; `stopped after <stage>` with its next stage, and that `/bdk:run` without `--until` continues it there; `waiting` with each blocker that is not merged and its pull request; or `needs-user` with each open scope-log entry (its id, its AC and its question) and that `/bdk:design <change>` in a session that can ask answers it, after which `/bdk:run` continues it.
2. Every decision taken without the user, per Change, from `.bdk/runs/<change>/close/pr.md` (the same on every branch): the decisions part of its pull request body, where `/bdk:close` gathers the proposal's, the design's and the review's, so read no other file for them and list each once. Write `none` when a Change has none.
3. Blockers outside the queue that are still open, from step 3.
4. When a Change waits: that `/bdk:run` continues it after its blockers are merged.

The pull requests wait for the user's review; you merge nothing. End your turn there.
