---
status: superseded by ADR-0038
date: 2026-12-07
decision-makers: broneq
enforced-by:
  - plugins/bdk/tests/tracker.test.ts
measured-by:
  - plugins/bdk/evals/design-revisions
  - plugins/bdk/evals/design-split-sub-design
---

# ADR-0032: A Change with nothing open gets a light design; a sub-issue may get a design of its own

> **Superseded by [ADR-0038](0038-design-or-straight-to-the-plan.md).** The light design and `/bdk:scenarios-draft` are gone: a Change runs a design or goes straight to the plan, whose parts own its scenarios or, without them, its `AC-n`. The sub-issue designs and the revisions before the gate stay, a sub-issue's `light` now named `none`.

## Context and Problem Statement

Every Change runs the full design stage: `explore` maps the code, `design-architecture` writes the scenarios and key decisions with their alternatives, and `verify-design` on opus checks them until a report passes. For a simple, obvious Change most of that is paid for nothing: there is no decision to weigh and no code to map beyond what propose names. Only `/bdk:debug` skips it today, through the one-part fix Change of ADR-0016.

The scenarios are still needed. They are the acceptance criterion of the whole run: each plan part owns scenarios (`bdk plan check`), and the review, the E2E check and close check the product against them.

At the other end, a large refactor split into sub-issues at the design gate gives each sub-issue its scenarios from the parent's design, and the sub-issue starts at the plan (ADR-0028). A user who designs a refactor of five modules one module at a time has no stage for each module's design.

Iterating on a design costs a full verifier pass per revision: each `Request changes` runs `design-architecture` and then `verify-design` again.

How much design does a Change need, and who decides?

## Decision Drivers

- **Speed** (problem 1 of v3): a simple Change does not pay for a design loop.
- **Correctness** (problem 2 of v3): every Change still has runnable scenarios that answer its acceptance criteria, and a checker other than their author.
- **The user decides the shortcut:** a size heuristic is argued about on every issue (ADR-0005) and fails both ways.
- **One way to write scenarios without a design loop**, shared with `/bdk:debug`.

## Considered Options

1. **A light design, proposed by propose and approved by the user.** One block writes only the scenarios, without `explore`, key decisions or `verify-design`; the gate moves after the plan.
2. **The planner writes the scenarios** when there is no design.
3. **No scenarios** for a simple Change: the plan works from the acceptance criteria alone.
4. **A size heuristic** (files, lines) that skips the design without asking.
5. **The full design for every Change**, as today.

## Decision Outcome

**Chosen option: 1.**

- **When.** `/bdk:propose` proposes a light design when the proposal leaves no product or architecture decision open, changes no data model and touches no public interface something outside the Change uses. The number of files does not count: a rename across forty files is simple, a format change in two is not. The user approves it; under `policy.questions: decide-and-record` the stage records the choice.
- **What runs.** One block writes the `## Acceptance scenarios` of the issue and `None.` under `## Key decisions`. `/bdk:diagnose-bug` uses the same block, with the reproduction as its input in place of the acceptance criteria, which amends ADR-0016. No `explore` and no `verify-design` run.
- **Who checks.** `verify-plan` checks the scenarios against the acceptance criteria, the source and the scope log, as `verify-design` does today, so the author of the scenarios never checks them.
- **The gate after the plan.** The user approves the scenarios and the plan in one gate; the issue is written to the tracker there.
- **Sub-issue designs.** The parent's design marks each sub-issue in `design/split.json` with `design: full` or `design: light`, by the same rule, and the user approves it with the split. A `light` sub-issue gets its scenarios from the parent's design and starts at the plan; a `full` one runs a design stage of its own before its plan, bound by the parent's key decisions, and its verifier fails a decision that contradicts one. This amends ADR-0028, under which every sub-issue starts at the plan.
- **Revisions before the gate.** Before the gate, the user may ask `/bdk:design <change>` for revisions any number of times; each runs `design-architecture` only. `verify-design` runs once the user asks for the gate, and the gate still needs a passing report, current by ADR-0031.

Option 2 makes the planner define what "done" means and then plan to it, so the author checks its own work. Option 3 leaves the plan, the review and close without a criterion they can run. Option 4 is the size rule ADR-0005 rejected. Option 5 keeps the cost this ADR removes.

### Consequences

- Good: a simple Change costs one scenario-writing block in place of a design loop with an opus verifier.
- Good: `/bdk:debug` and the light design share one block, so there is one way to write scenarios without a design.
- Good: a large refactor can be designed module by module, under one parent's decisions.
- Bad: a Change wrongly judged simple finds its open decision late, at `plan-draft` as a design gap; the plan stage then names `/bdk:design` as today.
- Bad: two gate positions, after the design or after the plan, which the docs and `bdk run status` must both describe.
- Bad: revisions without a verifier can drift through several rounds before the one verifier pass finds it.
