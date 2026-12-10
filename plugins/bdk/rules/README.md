# The BDK rule pack

One Markdown file per rule; the file name is the rule's id. `bdk rules for --stage <stage> [--files <file>]...` selects the rules a role of that stage reads for those files, and the skill puts their text into the role's prompt. How a rule gets into the pack: [ADR-0037](../../../docs/adr/0037-rule-pack-admission-by-review.md); how roles read the rules: [`docs/bdk/concepts/rules.md`](../../../docs/bdk/concepts/rules.md).

## Rule file

```markdown
---
kind: house # house: a choice among valid alternatives; knowledge: a fact about a library, language or tool
paths: ["**"] # globs relative to the project root; ** is every file
stages: [execute, review] # among design, plan, execute, review
source: "https://..." # knowledge only, required
verified: 2026-09-30 # knowledge only, required: the date the fact was last checked
measured: # optional: a measurement on record of the rule's effect
  report: docs/v3-draft1/evals/V3-EVAL-RULES-NOOP.md
  bullet: code-quality.01.e4ed906e
  class: effective
---

**Naming.** Descriptive identifiers; no abbreviations unless idiomatic for the language.
```

## Language packs

A rule under `languages/<name>/` belongs to the language pack `<name>` and is read only when the configuration's `languages` lists it. The pack ships `javascript`, `typescript` and `react`.

## Project rules

A project declares its own rules in its settings, not as files: entries of the map `rules` in `.bdk/settings.yaml` (or the global or local layer), keyed by id, each holding `text` or a `file` with the text. An id may not start with `BDK-`; an entry with a `BDK-` id changes the pack rule of that id (`enabled`, `paths`, `stages` only), and `enabled: false` switches a rule of either origin off. To reword a BDK rule, switch it off and add your own. See `docs/bdk/concepts/rules.md`.

## What a rule is

A rule is a choice among valid alternatives that BDK or the project made and wants followed, stated as one instruction a piece of work can follow or break. It has one of two kinds:

- `house`: the choice itself ("write paths go through command handlers; queries never mutate").
- `knowledge`: a fact about a library, language or tool that a model gets wrong or does not know. It carries `source` and `verified` (the date it was last checked).

Not a rule: a fact about the project's own system (it belongs in code, an ADR, the glossary or the module map), a process lesson, and a principle with no valid alternative.

## Admission

A rule enters the pack through a reviewed pull request ([ADR-0037](../../../docs/adr/0037-rule-pack-admission-by-review.md)). The review checks that it is a rule (above), that it agrees with the other pack rules and the ADRs, and that its `stages` are the stages whose work can follow or break it: `plan` only for what a plan part decides (its cut, interfaces, names, tests), `design` only for what shapes a design. A rule leaves the same way, and its id is not reused, so the gaps in the numbering are rules that left.

A measurement is optional. When a rule names one in `measured`, `plugins/bdk/tests/rule-pack.test.ts` requires the report's row with that class, `effective` (a review with the rule in its prompt finds the seeded violation measurably more often than without it) or `corrects the model` (a model answers the rule's question against it). The draft 1 measurement is `docs/v3-draft1/evals/V3-EVAL-RULES-NOOP.md`; later ones are in [`evals/RULES.md`](../evals/RULES.md).

The pack is the draft 1 rule pack (at `draft/v3-1`), with the draft ids and text, as the review of #544 restored it: `BDK-PL-4` stays out (v3 runs parts in one checkout), four texts agree with `BDK-CQ-4`, and some stages narrowed; `BDK-ARCH-8` was added for [ADR-0028](../../../docs/adr/0028-product-drops-openspec-for-adrs-glossary-c4-and-tracker-specs.md) and `BDK-CQ-4` reworded for it.
