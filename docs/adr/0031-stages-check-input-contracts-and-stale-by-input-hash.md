---
status: accepted
date: 2026-12-07
decision-makers: broneq
enforced-by:
  - plugins/bdk/src/run/tests/stale.test.ts
measured-by:
  - plugins/bdk/evals/design-stale-issue
---

# ADR-0031: Stages check the contract of their input; a changed input makes everything after it stale

> **Amended by [ADR-0041](0041-design-and-plan-as-tracker-comments.md).** The gate file is gone: the publication records `design/published.md` and `plan/published.md` take its place in the input contracts and the stale cascade, and a current record stands for its stage. When the run files and the published comments disagree, the tracker wins and rebuilds the run files.

## Context and Problem Statement

BDK runs a Change two ways: the autopilot `/bdk:run`, which asks `bdk run status` for the open stage and calls its skill, and the user, who calls stages and blocks in an order of their own: a design alone, a plan without a full design, `verify-plan` or `explore` on their own, a design reworked after the plan. The user also edits the run files through other tools, such as a grilling session that rewrites the scenarios or an acceptance criterion of `issue.md`, outside any BDK block.

Today `bdk run status` derives the stage from which files exist (`plugins/bdk/src/run/domain/status.ts`). Two things go wrong when the user leaves the default path:

- **Every new path needs its own rule.** A light design, a sub-issue with a design of its own or a block run out of order each needs a row of the resume table that recognises how its files were made, or `/bdk:run` redoes or skips work after it.
- **A changed input goes unseen.** A design edited after its passing `design/verify-N.md` still counts as verified, and a plan built on the old design still counts as passed, so `/bdk:run` would execute a plan against a design that no longer holds.

How do the autopilot and the user's own order share one Change without a rule per path, and without building on an input that changed?

## Decision Drivers

- **Freedom of order:** the user may run any stage or block when its input exists, and edit run files with any tool.
- **One machine:** manual steps in any order followed by `/bdk:run` reach the same result as `/bdk:run` alone.
- **Nothing built on a stale input:** no verifier report, gate or plan counts once the input it judged changed.
- **No silent change of an acceptance criterion:** only the user changes an AC (ADR-0018), also when another tool edits `issue.md`.
- **No new path costs a new rule:** a path ends in the artefacts the next stage already accepts.

## Considered Options

1. **Input contracts and input hashes.** Each stage checks only that its input meets its contract, never which path made it. Every verifier report and gate file records a hash of the input it judged; when the input no longer matches, that file and everything after it are stale.
2. **A resume rule per path.** Keep deriving the stage from which files exist, and add a row and a test for each new path (light design, sub-issue design, a block run alone).
3. **An explicit stage pointer.** Each stage writes the next stage into `run.json`; `/bdk:run` follows the pointer instead of deriving it.
4. **Delete on change.** A stage that runs again deletes every file after it.
5. **The user's responsibility.** Nothing detects a changed input.

## Decision Outcome

**Chosen option: 1.**

- **Input contracts.** Design needs a `## Proposal` with acceptance criteria; plan needs scenarios and an approved gate; execute needs a passed plan. None of them asks whether the input came from a full design, a light design, a parent's design, a hand-written file or another tool. The approved gate stays the one fixed passage from design to plan: without it the autopilot could execute a design nobody approved (ADR-0018).
- **Input hashes.** The frontmatter of each verifier report and gate file (ADR-0029) records a hash of its input: a design report and the design gate hash `issue.md`, a plan report hashes `issue.md` and the plan parts. A file whose hash no longer matches is stale and counts as missing; `bdk run status` names it and the stage to run again.
- **Stale cascades.** A stale file makes every file after it stale: a changed `issue.md` makes the design report, the gate and the plan report stale. Nothing is deleted; running the stage again (in practice, only its verifier on the edited files) makes them current.
- **Stale after execute.** When the plan is stale and execute has already committed a part, `/bdk:run` stops and names the choice: revert the branch, or start a new Change. BDK does not re-plan on top of built parts.
- **A format check before the verifier.** A deterministic check of the `issue.md` headings and scenario format, as `bdk plan check` does for parts, runs before a verifier, so a file broken by an outside edit fails fast and without a paid pass.
- **A changed acceptance criterion.** When an AC differs from the last approved issue body and the scope log has no entry for it, the stage asks the user once to confirm the change and records it as `By: user`; under `policy.questions: decide-and-record` it stays open as `By: needs-user`.
- **The autopilot follows the same files.** `/bdk:run` builds no state of its own beyond the queue; `/bdk:run --until <stage>` stops each Change after that stage, so a design or a plan alone is one command.

Option 2 grows the resume table with every path and still misses a changed input. Option 3 keeps two sources of truth, the pointer and the files, which drift as soon as a tool outside BDK edits a file. Option 4 loses work a user may want back, such as a plan they only want re-verified. Option 5 lets the autopilot build on a design that changed after its verification.

### Consequences

- Good: the user runs stages and blocks in any order and edits with any tool; the autopilot picks up where they left off.
- Good: a new path, such as a light design or a sub-issue design, needs no resume rule: it ends in an approved gate and scenarios.
- Good: an edit after a verification can never reach execute unverified.
- Bad: an edit costs a verifier pass, also a small one; the format check keeps the cheap failures out of it.
- Bad: run directories written before this change have no input hashes and need a rule for how `bdk run status` reads them.
- Bad: a design change after the first committed part means a revert or a new Change.
