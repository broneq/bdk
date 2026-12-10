---
status: accepted
date: 2026-12-10
decision-makers: broneq
supersedes: ADR-0012
enforced-by:
  - plugins/bdk/tests/rule-pack.test.ts
---

# ADR-0037: The BDK rule pack admits a rule by review; a measurement is optional

## Context and Problem Statement

[ADR-0012](0012-rule-pack-admission-by-measurement.md) kept a pack rule only while a measurement showed that it changes the outcome. That cut draft 1's 85 rules to 16: the draft measurement (`docs/v3-draft1/evals/V3-EVAL-RULES-NOOP.md`) was a one-turn review of seeded TypeScript and React violations, and most rules came out `unclear` within the noise of 5 runs, not shown to be useless. The pack lost its test-quality, security, plan and engineering-judgement rules and most of the language packs, and every rule added since needed a paid run (#467, #466, #522). The roles of a Change now get less guidance than draft 1 gave them, while the measurement never showed that the dropped rules hurt. The design conversation of #542 (decision 8) decided to bring them back. How does a rule get into the pack, and what does a measurement still do?

## Decision Drivers

- **Guidance where a model needs it:** a designer, planner, implementer or reviewer gets the team's choices without the user repeating them.
- **A cheap way in:** adding or restoring a rule should not need a paid run.
- **Prompt cost stays visible:** every rule goes into every prompt of its stages, so a rule still has to earn its place.
- **Evidence where it exists:** a measurement on record is kept and checked.

## Considered Options

1. **Admission by measurement** (ADR-0012): a pack rule names its measurement.
2. **Admission by review, measurement optional:** a rule enters the pack through a reviewed pull request against fixed criteria; a `measured` field, when present, names a real report row.
3. **Restore draft 1 as it was:** every draft rule back with its draft text and stages, no review.

## Decision Outcome

**Chosen option: 2.**

- **A rule enters the pack through review.** The pull request that adds or restores a rule is its admission. The review checks that the rule is a rule (`plugins/bdk/rules/README.md`, "What a rule is"): a `house` choice among valid alternatives or a `knowledge` fact a model gets wrong, stated as one instruction a piece of work can follow or break; that it agrees with the other pack rules and the ADRs; and that its `stages` are the stages whose work can follow or break it.
- **`measured` is optional.** When a rule names a measurement, `plugins/bdk/tests/rule-pack.test.ts` opens the report and requires the row with the named class. A measurement that shows no effect is evidence the review weighs, not a veto.
- **The draft 1 rules come back** in the current file format, with their draft ids and text, except where the review of #544 changed them:
  - `BDK-PL-4` (a part that shares state runs in a worktree) stays out: v3 runs parts in one checkout ([ADR-0019](0019-parts-run-one-at-a-time-in-the-main-checkout.md)) and has no `isolation` field.
  - The `plan` stage stays only on rules a plan part can follow or break (its cut, interfaces, names, tests), as #272 set it for the kept rules: the language packs, `BDK-CQ-2`, `-5`, `-6`, `-9` and the test-quality bans and allowances (`BDK-TQ-2` to `-10`) drop it; `BDK-TQ-1` and `BDK-TQ-11` keep it.
  - `BDK-ARCH-1` (dependency direction) and `BDK-ARCH-5` (single source of truth) drop `design`: at design both models answered them as the rules say, 10 of 10 (`plugins/bdk/evals/RULES.md`, "Design-stage candidates").
  - Four texts are reworded so they agree with `BDK-CQ-4` (no new comments) and stand alone as files: `BDK-CQ-5`, `BDK-DP-7`, `BDK-TS-2`, `BDK-TS-8`.
- **Unchanged from ADR-0012:** the rule file format, `bdk rules for` selecting rules and never judging admission ([ADR-0003](0003-v3-architecture-skills-first.md)), project rules in the `rules` map of the settings without any admission ([ADR-0008](0008-configuration-layers-required.md)), ids never starting with `BDK-`, and a team changing a pack rule by disable-and-add: a `BDK-` entry holds only `enabled`, `paths` and `stages`.

Option 1 kept the pack small at the price of guidance the measurement never showed to be useless, and of a paid run per rule. Option 3 would bring back a rule that contradicts v3 (`BDK-PL-4`) and comment advice that `BDK-CQ-4` reverses.

### Consequences

- ✅ The pack covers tests, security, planning and the language packs again: 89 rules.
- ✅ A team or a maintainer adds a pack rule with a pull request, no paid run.
- ✅ A measurement on record still holds: its row is checked by the test.
- ❌ Prompts grow: a review of a TypeScript file reads 57 rules instead of 9, and a rule with no effect costs tokens in every prompt of its stages.
- 🟡 A rule shown to cost more than it gives leaves the pack through a reviewed pull request, as it came; its id is not reused.

## Pros and Cons of the Options

### 1 - Admission by measurement

- Good: prompt space spent only where an effect was shown; one test holds the gate.
- Bad: the measurement ran on a narrow task and left most rules `unclear`; every new rule needs a paid run.

### 2 - Admission by review

- Good: broad guidance back; adding a rule is cheap; evidence on record still checked.
- Bad: no evidence required that a rule changes the outcome; the pack's size rests on review.

### 3 - Restore draft 1 unchanged

- Good: no review work.
- Bad: brings back a rule about the draft kernel's worktrees and comment advice that contradicts `BDK-CQ-4`.
