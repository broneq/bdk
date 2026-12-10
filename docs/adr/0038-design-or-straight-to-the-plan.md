---
status: accepted
date: 2026-12-10
decision-makers: broneq
enforced-by:
  - plugins/bdk/src/run/tests/domain.test.ts
  - plugins/bdk/src/plan/tests/check.test.ts
  - plugins/bdk/tests/tracker.test.ts
measured-by:
  - plugins/bdk/evals/diagnose-bug-reproduced
  - plugins/bdk/evals/diagnose-bug-related-defect
  - plugins/bdk/evals/debug-fix
  - plugins/bdk/evals/design-split-sub-design
---

# ADR-0038: A Change runs a design or goes straight to the plan; scenarios are optional

> Supersedes [ADR-0032](0032-light-design-and-sub-issue-designs.md). Amends [ADR-0016](0016-bug-fix-is-a-reproduced-one-part-change.md). Decision 3 of #542.

> **Amended by [ADR-0040](0040-one-intake-two-entry-points.md).** `/bdk:propose` is gone, and with it its recommendation of the next stage: the user starts `/bdk:plan #N` for an issue with acceptance criteria or `/bdk:design` for a vague issue or an intent, after one intake that copies the criteria verbatim.

## Context and Problem Statement

ADR-0032 gave a Change with nothing open a **light design**: `/bdk:propose` proposed it, `/bdk:scenarios-draft` wrote only the acceptance scenarios, `verify-plan` checked them, and one gate after the plan approved the scenarios and the plan together. `/bdk:debug` used the same block for the scenario of its reproduction.

The light design is a third path between "design" and "plan", with its own file (`design/light.md`), its own resume rows in `bdk run status`, a gate in a second position, and an item of its own in `verify-plan`. It still pays for one model writing scenarios that mostly restate acceptance criteria the issue already states. #542 reshapes v3 around stages the user starts: design is behaviour, architecture and UI/UX; the plan is how to build it. A well described issue already holds what a plan needs: its acceptance criteria.

Does a Change without a design need scenarios, and who writes them?

## Decision Drivers

- **Speed** (problem 1 of v3): a Change with nothing open pays for no block that only restates its acceptance criteria.
- **Correctness** (problem 2 of v3): every Change still has acceptance criteria a test can run, owned by exactly one plan part, and a checker other than their author.
- **Simplicity:** two paths, design or none, each with one gate position, one way to resume and one way to plan.
- **One way for bug fixes:** `/bdk:debug` records its reproduction the way a Change without a design records what it must do.

## Considered Options

1. **Design or straight to the plan.** No light design. A Change either runs `/bdk:design` or goes to `/bdk:plan` with its acceptance criteria alone; scenarios are optional, and a plan part owns scenarios when the issue has them, `AC-n` ids otherwise.
2. **Keep the light design** of ADR-0032.
3. **The planner writes the scenarios** when there is no design.

## Decision Outcome

**Chosen option: 1.**

- **Two paths.** `/bdk:scenarios-draft` and `design/light.md` go. A Change without `## Acceptance scenarios`, `## Key decisions`, a design report or a gate is at the plan stage in `bdk run status`; a Change with any of them runs its design to an approved gate first. `/bdk:propose` recommends `/bdk:plan` by the conditions ADR-0032 used for the light design (nothing open, no data model change, no public interface used outside the Change, a result a test can compare for each AC), and `/bdk:design` otherwise; the user starts the stage. A design can still write `None.` as its scenarios.
- **Parts own scenarios or AC ids.** When the issue has scenarios, each is named by exactly one part (`- Scenario: <heading>`), as before. Otherwise each acceptance criterion under `## Proposal` / `### Acceptance` that is not struck is named by exactly one part (`- AC-2: <text>` under the part's `## Acceptance scenarios`), and its `Verified by:` line gives the test's exact input and expected result. `bdk plan check --issue` checks both. Execute, review and close treat an owned AC as they treat a scenario.
- **Who checks.** With no design, nobody checked the acceptance criteria before the plan, so `verify-plan` checks them against the source and fails an AC no test can compare, as ADR-0032 had it check the light design's scenarios.
- **No gate after the plan.** A Change without a design has no design gate; starting `/bdk:execute` is the user's approval (#542, decision 1).
- **Bug fixes** (amends ADR-0016): `/bdk:diagnose-bug` records the reproduction as `AC-1` with its exact input and the result expected instead of the bug, writes no `## Acceptance scenarios`, and its one part owns `AC-1`. The fix gate of `/bdk:debug` stays.
- **Sub-issue designs.** `design/split.json` marks each sub-issue `design: none` (the default; the parent's design settles it, and it starts at the plan) or `design: full` (it runs a design of its own, bound by the parent's key decisions, and its run directory holds `design/parent.md` naming the parent). This keeps the sub-issue part of ADR-0032 with the new name.
- **Revisions before the gate** stay as ADR-0032 decided them: each revision runs `design-architecture` only, and `verify-design` runs once the user asks for the gate.

Option 2 keeps a third path with its own file, rows and gate position for a block that mostly restates the acceptance criteria. Option 3 makes the planner define what "done" means and then plan to it.

### Consequences

- Good: a Change with nothing open goes from its issue to a plan with no block in between.
- Good: one gate position, one file set and one resume rule fewer; `bdk run status` and the docs describe two paths.
- Good: `/bdk:debug` and a Change without a design state what they must do the same way, as acceptance criteria.
- Bad: an AC is less precise than a WHEN / THEN scenario; the part's `Verified by:` line carries the exact input and result, and `verify-plan` fails an AC no test can compare.
- Bad: a Change wrongly sent straight to the plan finds its open decision at `plan-draft` as a gap of the design; the plan stage then names `/bdk:design`, as before.

## More Information

Removed with this decision: the skill `scenarios-draft`, the run file `design/light.md`, the light rows of `bdk run status`, item 15's light branch of `verify-plan`, and the eval cases `scenarios-draft-light`, `propose-light` and `run-light-design` (#545).
