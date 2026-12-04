# The BDK rule pack

One Markdown file per rule; the file name is the rule's id. `bdk rules for --stage <stage> [--files <file>]...` selects the rules a role of that stage reads for those files, and the skill puts their text into the role's prompt. Why the pack is small: [ADR-0012](../../../docs/adr/0012-rule-pack-admission-by-measurement.md); how roles read the rules: [`docs/bdk/concepts/rules.md`](../../../docs/bdk/concepts/rules.md).

## Rule file

```markdown
---
kind: house # house: a choice among valid alternatives; knowledge: a fact about a library, language or tool
paths: ["**"] # globs relative to the project root; ** is every file
stages: [execute, review] # among design, plan, execute, review
source: "https://..." # knowledge only, required
verified: 2026-09-30 # knowledge only, required: the date the fact was last checked
measured: # the measurement that admits a pack rule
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

## Admission

A rule is in this pack only while a measurement shows that it changes the outcome: class `effective` (a review with the rule in its prompt finds the seeded violation measurably more often than without it) or `corrects the model` (a model answers the rule's question against it). `measured` names the report row, and `plugins/bdk/tests/rule-pack.test.ts` checks it. The 16 rules here are the draft 1 rules with a measured effect ([design D1 of the rule-pack Change](https://github.com/broneq/bdk/blob/8dced46ec79df99ba0900d3a7b6dd650c12e6ecc/openspec/changes/archive/2026-10-07-v3-184-rule-pack-rules-for/design.md), at `8dced46`); their ids keep the draft numbering, so the gaps are dropped rules. `BDK-CQ-4` was reworded for [ADR-0028](../../../docs/adr/0028-product-drops-openspec-for-adrs-glossary-c4-and-tracker-specs.md) and measured again; its row is in [`evals/RULES.md`](../evals/RULES.md). A dropped rule comes back through a new measurement.
