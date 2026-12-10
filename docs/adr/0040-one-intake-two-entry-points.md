---
status: accepted
date: 2026-12-10
decision-makers: broneq
governs:
  - plugins/bdk/skills/intake/**
  - plugins/bdk/agents/intake.md
  - plugins/bdk/skills/plan/**
  - plugins/bdk/skills/design/**
  - plugins/bdk/skills/recon/**
enforced-by:
  - plugins/bdk/src/run/tests/domain.test.ts
  - plugins/bdk/tests/tracker.test.ts
measured-by:
  - plugins/bdk/evals/intake-from-issue
  - plugins/bdk/evals/intake-from-intent
  - plugins/bdk/evals/intake-naming-rule
  - plugins/bdk/evals/intake-not-configured
  - plugins/bdk/evals/recon-conditional-ac
  - plugins/bdk/evals/design-architecture-grill-ac
  - plugins/bdk/evals/plan-from-issue
---

# ADR-0040: One intake, two entry points: the plan from a described issue, the design from a vague one

> **Amended by [ADR-0041](0041-design-and-plan-as-tracker-comments.md).** There is no design gate: the issue of an intent is created when the design is published, and intake's fetch rebuilds a Change from its `BDK design` and `BDK plan` comments first.

> Amends [ADR-0028](0028-product-drops-openspec-for-adrs-glossary-c4-and-tracker-specs.md), [ADR-0033](0033-design-asks-by-grilling.md) and [ADR-0038](0038-design-or-straight-to-the-plan.md). Decision 2 of #542.

## Context and Problem Statement

`/bdk:propose` opened every Change: it fetched the issue, saved it word for word, then **rewrote** it into a `## Proposal` (Why, Intent, Acceptance, What changes, Out of scope, Impact), checked conditional criteria with `/bdk:recon`, asked the scope questions in one round, and recommended `/bdk:design` or `/bdk:plan` (ADR-0038). It was a stage of its own the user had to start before any real work, it ran on the session's model, and its rewrite was where acceptance criteria got reworded, merged or narrowed: every later verifier then had to check the rewrite against the source. A well described issue (an acceptance criteria checklist, implementation notes) already holds what a plan needs; a vague issue or a loose intent needs a design conversation anyway, and `/bdk:design` already grills the user (ADR-0033).

How does a Change start, and who turns its issue into the acceptance criteria the stages check?

## Decision Drivers

- **Speed** (problem 1 of v3): no stage of its own before the work, and no expensive model to copy text.
- **Correctness** (problem 2 of v3): the acceptance criteria are what the issue says, word for word; only the user changes one.
- **Simplicity:** one way to open a Change, two entry points the user picks by how well the issue is described.

## Considered Options

1. **One intake block, two entry points.** A cheap block copies the issue's acceptance criteria verbatim; `/bdk:plan #N` and `/bdk:design #N | "<intent>"` start from it. The design grills missing or vague criteria.
2. **Keep `/bdk:propose`** as the first stage, with its rewrite and its one round of scope questions.
3. **No intake:** the planner and the designer read the raw issue body.

## Decision Outcome

**Chosen option: 1.**

- **Intake.** The block `/bdk:intake` runs on its own agent `bdk:intake` (default model `haiku`, role `intake` of `models`). It names the Change (the project's naming rule, else `<number>-<slug>`), runs `bdk tracker fetch`, which now also writes `source/issue.md` word for word on the first fetch of a run, and writes `issue.md`: `## Proposal` with `### Intent` (the issue's goal, quoted), `### Acceptance` (each item of the issue's acceptance criteria section or checklist, verbatim, as `AC-<n>`, or `None.`) and `### Binding for the plan` (the issue's implementation notes and inputs, verbatim, or `None.`). It rewrites, merges, splits, narrows and adds nothing, writes nothing to the tracker, and names a comment that touches the criteria instead of applying it. From an intent it saves the words to `source/issue.md` and writes `None.` under `### Acceptance`.
- **`/bdk:plan` starts from an issue.** `/bdk:plan #N` runs intake, then plans from the acceptance criteria with no question asked; the parts follow `### Binding for the plan`. An issue without acceptance criteria stops the plan, naming `/bdk:design <change>`. `verify-plan` checks, for a Change without a design, that each AC stands in the source word for word, that no source item is left out, and that the parts follow the binding.
- **`/bdk:design` starts from an issue or an intent.** `/bdk:design #N` and `/bdk:design "<intent>"` run intake first. When the acceptance criteria are missing or vague (no result a test can compare), the designer's first frontier grills them, each recommended so a test can compare it; each confirmed AC is a scope-log entry `By: user` whose `Why:` starts with `grilled:`, and the design gate does not show such an entry as a scope change. Then the user experience and the architecture, as before. For an intent, the design gate creates the issue with `bdk tracker create` before it syncs (amends ADR-0028: the gate, not `/bdk:propose`, creates it, and only after the user approved its criteria).
- **Recon** checks the conditional criteria as part of the design's exploration: `/bdk:design` starts it with the explorers when the issue has acceptance criteria, and it writes `explore/design-recon.md` or skips.
- **`bdk run status`** names the first stage `intake` (no `issue.md` or no `## Proposal`), and a Change with neither a design nor an acceptance criterion is at the design stage.
- **Removed:** the skill `propose`, its decision round and next-stage recommendation (which amends ADR-0038: the user picks the entry point), `source/proposal.md`, `explore/propose-recon.md`, and the eval cases `propose-open-decision`; the other `propose-*` cases became `intake-*` and `recon-conditional-ac`.

Option 2 keeps a stage, a session-model rewrite and a second place where criteria drift, for a recommendation the user can make by reading the issue. Option 3 makes every planner and designer parse issue formats again, and leaves no stable `AC-<n>` ids for parts, reviews and close to name.

### Consequences

- Good: a well described issue goes from `/bdk:plan #N` to a verified plan with no question and no stage in between.
- Good: the acceptance criteria are the issue's own words; a verifier compares them with the source line for line.
- Good: an intent no longer files an issue before anyone agreed on its criteria.
- Bad: intake does not read criteria out of prose scope; an issue whose criteria are only implied goes to the design, a conversation the user may not have wanted. The plan says so when it stops.
- Bad: a comment that changes the criteria is only named, not applied; the user edits the issue or answers it in the design.

## More Information

Its eval cases: `intake-from-issue` (a checklist copied verbatim, the implementation note bound, a comment named and not applied), `intake-from-intent`, `intake-naming-rule`, `intake-not-configured`, `recon-conditional-ac`, `design-architecture-grill-ac` and `plan-from-issue` (the acceptance signal of #546: a described issue is planned with no question asked; a wish of a comment beyond the AC is named as outside them, not a gap). Built in #546.
