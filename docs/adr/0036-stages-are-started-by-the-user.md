---
status: accepted
date: 2026-12-10
decision-makers: broneq
governs:
  - plugins/bdk/src/run/**
enforced-by:
  - plugins/bdk/src/run/tests/status.test.ts
---

# ADR-0036: Stages are started by the user - no autopilot, no queue

Supersedes [ADR-0018](0018-autopilot-adds-no-autonomy.md) and [ADR-0035](0035-one-run-file-per-checkout.md).

## Context and Problem Statement

`/bdk:run` drove a queue of Changes through propose, design, plan, execute, auto-review and close, one Change after another, each to its own pull request ([ADR-0018](0018-autopilot-adds-no-autonomy.md)). Its queue lived in a run file per checkout (`.bdk/runs/run.json`, `run.<worktree>.json`, [ADR-0035](0035-one-run-file-per-checkout.md)), `--until STAGE` stopped each Change after a stage, and every stage skill resolved "the current Change" through that file.

The autopilot paid for itself badly. A run is only as good as its weakest stage, and the stages it chained were not yet good enough to run unattended: a weak plan was executed and reviewed at full cost before anyone looked at it (#541, a retro of a `/bdk:run` in a user project). The queue, its run file, `--until`, the waiting on blockers, the `needs-user` mark and the per-checkout file each added rules every stage had to respect, and every one of them was about chaining stages, not about doing a stage well. The design conversation of #542 (2026-12-10) reshapes v3 around good planning and implementation skills first, automation later.

Who starts a stage, and how does a stage find its Change without a queue?

## Decision Drivers

- **Quality of each stage first:** the user sees the result of a stage before the next one spends on it.
- **One source of state:** the run directory of a Change, `.bdk/runs/<change>/`, already says which stage is open (ADR-0031); a second file that points at it drifts.
- **Parallel work:** several Changes in several worktrees never block each other.
- **Fewer rules:** no rule a stage follows only because an autopilot may call it.

## Considered Options

1. **The user starts every stage.** No `/bdk:run`, no run file. A stage ends with a short report naming the next command; running it is the user's approval. `bdk run status [<change>]` derives the open stage of one Change from its run directory.
2. **Keep `/bdk:run`, default to `--until design`.** The autopilot stays and stops early unless told otherwise.
3. **Keep the queue file, drop the driver.** A run file still names the current Change, so a stage without an argument finds it.

## Decision Outcome

Chosen: option 1, the user starts every stage.

- `/bdk:run`, its queue, `--until`, the run file (`run.json`, `run.<worktree>.json`) and the eval cases of the autopilot are removed.
- Each stage skill takes its Change as its argument; without one, the only run directory under `.bdk/runs/` that holds an `issue.md` (other than `pr-<N>/`). With several, the skill asks or names them.
- A stage ends with a short report and names the next stage's command. Starting it is the user's approval; loops inside a stage (verify, review rounds) stay, bounded by their budgets.
- `bdk run status [<change>]` reads one Change alone: its open stage, the stale files (ADR-0031) and its parts. Without an argument it takes the only Change, as the skills do. `bdk run inputs` is unchanged.

Option 2 keeps all the queue's rules for a path the user would no longer take by default. Option 3 keeps the second source of state that ADR-0035 had to split per checkout; the run directory and the argument already name the Change.

### Consequences

- Good: the user reviews the design and the plan before execute spends on them.
- Good: worktrees share `.bdk/runs/` without any file they could collide on; each Change has its own run directory and branch.
- Good: the stage skills lose the queue checks; `bdk run status` loses the run file, its schema and the worktree rule of ADR-0035.
- Bad: carrying a Change from issue to pull request takes one command per stage, and an unattended run of several Changes is not possible until automation comes back on top of better stages.
- Neutral: the rules of ADR-0018 that were about stages, not the queue, stay: the project's policy (`policy.questions`, `policy.gates.*`) sets how much a stage decides alone, and a stage never answers for the user.

## More Information

Source: #542 (decision 1) and #543. [ADR-0007](0007-no-stacked-pull-requests.md) still holds: every Change gets its own branch from the base and its own pull request. The stages are drawn in [Concepts: the workflow](../bdk/concepts/workflow.md).
