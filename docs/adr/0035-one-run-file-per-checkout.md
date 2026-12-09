---
status: accepted
date: 2026-12-09
decision-makers: broneq
governs:
  - plugins/bdk/skills/run/**
  - plugins/bdk/src/run/**
enforced-by:
  - plugins/bdk/src/run/tests/worktree.test.ts
---

# ADR-0035: One run file per checkout

## Context and Problem Statement

`/bdk:run` kept its queue in one file per project, `.bdk/runs/run.json`, and refused a new queue while that file held a Change that was not done. Projects that work in several git worktrees share `.bdk/runs/` between them (a symlink to the main checkout's), so every worktree shared one queue: a `/bdk:run` in a second worktree could not start until the first queue finished (#538, seen in a project where task 2548 at its plan stage blocked task 2540 in another worktree). Running several tasks at once is normal work, so this is a design flaw, not a limit to work around. The run directories of the Changes (`.bdk/runs/<change>/`) were already separate; only the run file collided.

Where does a queue live, how does a resume without arguments find its own queue, and how are writes safe when several sessions write `.bdk/runs/` at once?

## Decision Drivers

- Independent queues never block or overwrite each other.
- A resume without arguments finds its queue from files alone, after a compaction, a break or a branch switch.
- Writes stay safe without a lock: `/bdk:run` writes its file with the host's Write and Edit tools, which cannot lock.
- Projects without worktrees, the eval fixtures and the docs see as little change as possible.

## Considered Options

1. **One file with several entries**, each with its own `queue`, `current`, `until` and `base`. Two sessions edit one file at once, so the writes need a lock or a CLI command that merges them; the skill's Write and Edit cannot do either, and a lost update drops another worktree's queue.
2. **One run file per queue, found by the current branch**: the queue whose `current` Change, or whose base, is the branch checked out. A branch is checked out in one worktree at a time, but the base is not unique: once the main checkout's queue has moved to a Change branch, a second worktree may check out `main` and start a queue on the same base. A user who switches branches by hand loses the queue.
3. **One run file per checkout**: `.bdk/runs/run.json` in the main worktree, `.bdk/runs/run.<worktree>.json` in a linked worktree, `<worktree>` the name git gives the worktree (the last part of `git rev-parse --git-dir`, unique in its repository). `bdk run status` resolves the file, so the skills and the CLI share one rule.
4. **The run file inside the worktree's git directory** (`git rev-parse --git-path`). Per worktree by construction, but hidden under `.git/`, where the host asks before writing, and away from the rest of the run state.

## Decision Outcome

Chosen: option 3, one run file per checkout.

- `bdk run status` reads the run file of the checkout it runs in and prints its path (`file` in `--json`, the first line of the text). Without one it fails with `env/no-run`, whose message names the file a new queue goes to. `/bdk:run` writes only that file; every other skill that needs the current Change reads it through `bdk run status --json`.
- Each checkout writes only its own file, so no two sessions write one file and no lock is needed.
- A Change belongs to one queue at a time: it has one run directory and one branch. `/bdk:run` refuses to queue a Change that another run file holds and that is not done.
- The main worktree keeps `run.json`, so a project without worktrees, the eval fixtures and the household-book fixture are unchanged.
- Migration: a `run.json` written from a linked worktree before this decision is the main worktree's file now. In that worktree `bdk run status` finds no run; when `run.json`'s current Change is the branch checked out there, its hint names the rename to `run.<worktree>.json`. Nothing is moved by itself.

### Consequences

- Good: worktrees that share `.bdk/runs/` run their queues in parallel, and `bdk run status` in each shows its own.
- Good: a branch switched by hand inside a worktree keeps the worktree's queue.
- Bad: the CLI runs `git rev-parse` for `bdk run status`; outside a git repository it falls back to `run.json`.
- Bad: a removed worktree leaves its run file behind; a worktree created again under the same name finds it, finished or not.
