---
status: accepted
date: 2026-12-10
decision-makers: broneq
governs:
  - plugins/bdk/skills/plan/**
  - plugins/bdk/skills/plan-draft/**
  - plugins/bdk/skills/verify-plan/**
  - plugins/bdk/skills/judge-plan/**
  - plugins/bdk/skills/plan-explore-check/**
  - plugins/bdk/agents/judge.md
  - plugins/bdk/src/plan/**
enforced-by:
  - plugins/bdk/src/plan/tests/check.test.ts
  - plugins/bdk/tests/plan.test.ts
measured-by:
  - plugins/bdk/evals/plan-explore-check-gap
  - plugins/bdk/evals/judge-plan-wrong-remark
  - plugins/bdk/evals/verify-plan-recheck-fixed-places
---

# ADR-0042: Plan verification in parallel shares, rated by a judge

> Refines [ADR-0023](0023-agent-block-starts-its-own-agent.md) for the plan loop, which no longer continues one verifier with `SendMessage`. Decisions 5, 6, 7 and 10 of #542.

## Context and Problem Statement

`/bdk:plan` verified a plan with one `bdk:verifier` that read every part, the issue and the code the parts name, wrote `verify-N.md`, and after each fix was continued with `SendMessage` to verify again. On a plan of seven parts that verifier read far more than fits a focused context, and each pass found new remarks on text no fix had touched: a fix of every `Must address` item started the next pass on new items, and the loop ran until the verifier budget was spent (the run of #541, and the cases `plan-budget-spent` and `verify-plan-household-book` of #492). Every remark went back to the planner, whether it would make an implementer build the wrong thing or only read better.

How is a plan verified so that the verification is fast, its context stays small, and the loop converges?

## Decision Drivers

- **Speed** (problem 1 of v3): verification runs in parallel and a pass after a fix reads only what changed.
- **Correctness** (problem 2 of v3): every part is still checked against the code, and what parts promise each other is checked once across the plan.
- **Convergence:** a pass after a fix cannot find remarks on text the fix did not touch, and only what blocks an implementer is fixed.

## Considered Options

1. **Shares and a judge.** Verifiers in parallel over groups of parts within a token budget plus one cross-part verifier; a judge rates every remark; only blocking ones are fixed; the next pass rechecks only the fixed places.
2. **One verifier, continued** with `SendMessage` after each fix (the loop as it was).
3. **Shares without a judge:** the verifiers' own `Must address` sections decide what is fixed.

## Decision Outcome

**Chosen option: 1.**

- **Shares.** `bdk plan check` cuts the parts into verify groups in wave order, each within `plan.verify.max-context-tokens` (default 120000), counting the part files, the project files they list (about four bytes a token) and the issue; a part above the budget is a group alone. A full pass starts one `bdk:verifier` per group (`/bdk:verify-plan --parts`), which checks each task against the code, and one across the plan (`--cross`): coverage of the scenarios or AC, key decisions, dependencies and the facts parts give each other, callers, living documentation, the checklist and the overview. Each writes its remarks to `plan/verify-<N>/`.
- **Judge.** `/bdk:judge-plan` on `bdk:judge` (role `judge` of `models`, default model `fable`) rates each remark blocking, non-blocking or wrong against the code and the issue, and writes the pass report `plan/verify-<N>.md` in the verifier report format: `## Must address` holds only blocking remarks, with IDs carried from pass to pass; `## Should consider` the non-blocking ones, for the summary; `## Rejected` the wrong ones with the reason. The verdict fails only on a blocking remark. `bdk run status`, `plan-draft` and publication read that file as before.
- **Fix and recheck.** `plan-draft` fixes only the blocking items and records the places it changed in `plan/fixed-<N>.md`. The next pass is one `--recheck` verifier that reads only those places, says for each blocking ID whether it is fixed, and names nothing outside them; the judge rejects a recheck remark outside them. `policy.budgets.verifier` still counts passes.
- **What the parts must hold** for parallel building and for the verifiers: parts of one wave list disjoint files (`shared-file` of `bdk plan check`, decision 10 of #542), and every part names its reference pattern under `## Pattern` (`path:from-to` and a sentence, a `BDK-DP-<n>` rule, or `New:` with its reason; `pattern` of `bdk plan check` checks that a code range exists).
- **Exploration before the draft.** `/bdk:plan-explore-check` reads `explore/index.md`, states per dimension whether the exploration is enough at the level of a part, and `/bdk:plan` orders its follow-ups from explorers in parallel, once per Change; a Change planned straight from its issue gets the code map and the prior art first.

Option 2 is the loop that circled. Option 3 keeps the verifiers' habit of filing wording under `Must address`, and gives no one the job of rejecting a remark that does not hold: the planner would still fix every remark, right or wrong.

### Consequences

- 🟢 A pass takes as long as its slowest share, and no verifier holds the whole plan and its code.
- 🟢 A pass after a fix reads a few places, so the loop ends when the blocking remarks are fixed.
- 🟢 Wrong remarks are named and kept out of the plan; non-blocking ones reach the user in the report instead of growing the parts.
- 🔴 A pass costs one more agent, the judge, on a stronger model.
- 🔴 A problem a recheck does not look at, outside the fixed places, waits for the review; the cross verifier of the first pass is where such problems are caught.
- 🔴 A plan cut for parallel waves has slightly more waves than one whose parts of a wave shared files.
