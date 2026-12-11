---
status: accepted
date: 2026-12-11
decision-makers: broneq
supersedes: ADR-0019
governs:
  - plugins/bdk/skills/execute-waves/**
  - plugins/bdk/skills/implement-part/**
  - plugins/bdk/skills/conform-part/**
enforced-by:
  - plugins/bdk/src/plan/tests/check.test.ts
  - plugins/bdk/src/plan/tests/part.test.ts
  - plugins/bdk/src/config/tests/domain.test.ts
measured-by:
  - plugins/bdk/evals/execute-main-checkout
  - plugins/bdk/evals/execute-resume-main-checkout
  - plugins/bdk/evals/execute-serial
---

# ADR-0043: The parts of a wave run at the same time in the main checkout

## Context and Problem Statement

[ADR-0019](0019-parts-run-one-at-a-time-in-the-main-checkout.md) ran every plan part one at a time in the main checkout, after worktrees had failed (#406: a worktree lacks the project's environment; merges and conflict repairs cost what parallel parts saved). The price was wall-clock time: the retro of #541 saw execute build 10 parts strictly one after another, while most of them depended on nothing in each other. The design conversation of #542 (decision 10) asked for the parts of a wave to run at the same time, still without a worktree per part. The plan now guarantees what makes that possible: since #550 the parts of one wave list disjoint files, and `bdk plan check` reports a file two of them list as `shared-file` ([ADR-0042](0042-plan-verification-in-shares-rated-by-a-judge.md)). How do parts of one wave run together in one checkout, and what keeps their work apart?

## Decision Drivers

- **Speed** (problem 1 of v3): a wave of independent parts should take about the time of its longest part.
- **Checks that tell the truth:** a part's checks still run in the project as the user runs it, with its environment ([ADR-0019](0019-parts-run-one-at-a-time-in-the-main-checkout.md)).
- **Correctness:** each part is conformed and committed green on its own; the wave check sees the parts together.
- **Simplicity:** no worktree, part branch, merge or conflict to handle and resume.
- **Configurability** (problem 4): a project whose tests share state cannot run two suites at once.

## Considered Options

1. **Parallel parts in one checkout, in rounds:** the lead starts the implementers of the wave's parts in one message, then their conformers in one message, and commits each passed part alone by its own paths; failed parts go into the next round.
2. **Parallel parts in one checkout, one pipeline per part:** each part runs implement, conform and retry on its own clock, the lead committing whenever a part passes.
3. **Keep one part at a time** (ADR-0019).
4. **Worktrees per part** (rejected by ADR-0019, #406).

## Decision Outcome

**Chosen option: 1.** The execute lead builds the parts of a wave at the same time in the main checkout, at most `execution.max-parallel` at once, in rounds:

- **Implement round.** One foreground Agent call per running part, all in one message. Each implementer touches only its part's `files` and runs only its part's checks: its tests, and lint and build items scoped to the paths of its part that changed (`bdk check prepare --scope`), never `--changed HEAD`, which would take in the half-done work of the other parts.
- **Conform round.** One conformer per implemented part, in one message; each reads the diff of its part's `files` only.
- **Commit.** The lead commits each passed part alone, in ascending id: `git add -A --` with the part's changed paths, then `git commit`, so a part's commit never holds another part's work. A changed path that belongs to no part of the wave stops the stage before any commit.
- **Retry and block.** A failed part goes into the next round while its budget lasts; a free slot takes the next pending part. A blocked part starts no further part, but the parts already running finish and commit: their files are disjoint, so their work stands. The wave check runs only when every part of the wave is done.
- **Resume.** Uncommitted work in the checkout is kept when every path belongs to a part of the current wave that is not done and has an attempt.
- **Off switch.** `execution.parallel: false` builds the parts one at a time (a round of one part), for a project whose tests share state. A wave with a `shared-file` problem (a plan not verified since #550, or fix parts of a review round that share a file) is built one part at a time too, and the lead records that.

Waves are still the longest-path layers of `depends-on`, and the wave check (repaired by `/bdk:repair-wave`) still runs once per wave on every part committed. Rounds were chosen over one pipeline per part (option 2) because the lead then never commits while a worker writes, never interleaves the reports of different parts in one turn, and keeps one state write per round; a round lasts about as long as its slowest part, which the speed driver accepts.

### Consequences

- ✅ A wave of independent parts takes about the time of its longest part, plus one conform round.
- ✅ A part's checks still run with the project's own environment; nothing is merged, and the Change branch keeps one commit per part in ascending id.
- ✅ A blocked part no longer throws away the finished work of the other parts of its wave.
- ❌ A part's tests may see another part's half-done module when a test reaches it indirectly; a red check then counts against the part and its retry runs on a quieter tree. A project where this happens often sets `execution.parallel: false`.
- ❌ Several test runs share one machine at once; heavy suites belong to the `wave` point, not to `part`.
- 🟡 A part check item that runs over the whole tree regardless of its files (a type check of the whole project at `part`) sees the other parts' work; such items belong to `wave`.

## Pros and Cons of the Options

### 1 - Rounds in one checkout

- Good: the speed of parallel parts; the project's environment; the lead commits only between rounds.
- Bad: a fast part waits for the slowest of its round before its conform.

### 2 - One pipeline per part

- Good: no waiting between the steps of different parts.
- Bad: the lead commits while other workers write; it tracks several parts in different steps at once, and its state writes and resume grow with them.

### 3 - One part at a time

- Good: each part's checks see a tree that holds no other part's half-done work.
- Bad: the wall-clock time of #541.

### 4 - Worktrees per part

- Good: each part sees only its own work.
- Bad: the environment, merge and conflict costs of #406.

## More Information

Sources: #542 (decision 10), #552, #541, #406. The stage is drawn in [Concepts: `/bdk:execute`](../bdk/concepts/orchestrators.md#bdk-execute-and-the-bdk-execute-waves-lead).
