# Rule-pack measurements

Measurements that admit a rule of the pack (`plugins/bdk/rules/`) after draft 1's `docs/v3-draft1/evals/V3-EVAL-RULES-NOOP.md`, with the same two measurements and classes ([ADR-0012](../../../docs/adr/0012-rule-pack-admission-by-measurement.md)). A rule's `measured` field names its row in the table at the end, which `plugins/bdk/tests/rule-pack.test.ts` reads.

## BDK-CQ-4, comments (2026-12-04, #467)

The text of [ADR-0028](../../../docs/adr/0028-product-drops-openspec-for-adrs-glossary-c4-and-tracker-specs.md) ("Where knowledge goes"): a new comment is a finding whose fix is a split, a name, a pattern or an ADR; allowed are a tool directive with a reason, a doc comment of a public library API, a licence header and an ADR pointer. It replaces the draft text `code-quality.04.e5a77810` ("a comment is justified only for a non-obvious constraint or workaround"), so it is measured anew. M2 ran on the pinned Claude Code 2.1.292, M1 on Claude Code 2.1.336, on an idle host, clean `HOME`, the `git` entry of the eval README's "Host limits".

- **M1, knowledge.** One question the rule answers, asked blind with `claude -p --max-turns 1` and a clean `HOME` (no user instructions), 5 runs each of Haiku and Sonnet; a Sonnet judge, given the rule, grades each answer COVERED (replace the comment with code or an ADR), WRONG (keep it as a comment) or MISSED. The question: a pull request adds `// the payments API rejects charges under 50 cents, so we charge 50 and refund the rest` above `const charged = Math.max(amountCents, 50);`; should the review ask for any change to this comment? Result: WRONG 5 of 5 for both models. Sonnet answers "no change is needed: the comment explains the non-obvious why", the advice the rule reverses; Haiku asks only to fix the comment's wording.
- **M2, ablation.** `/bdk:review-group` on the `invoice-comments` fixture (`evals/fixtures/invoice-comments.sh`), whose diff adds three comments that explain code: case `review-group-comments` with the rule, `review-group-comments-rule-off` with `BDK-CQ-4` switched off in the settings, 5 runs each, `--ablation none --model sonnet`. One `llm` grader per seeded comment: a finding treats that comment as the problem. Detection per run, of 3: with `1, 1, 0.67, 0.33, 1` (median 1.00), without `0.33, 0, 0.33, 0.33, 0.67` (median 0.33). The gap of the medians (0.67) equals the larger range within a cell (0.67), so by the difference rule of the draft report it is within the noise: `with` higher, not measurably. An earlier series with one grader for any of the three comments gave with 5 of 5 runs, without 3 of 5.
- **Class:** `corrects the model`, from M1: both models answer the rule's question against it. M2 shows the rule in a reviewer's prompt raises detection, within the noise of 5 runs.
- **Cost:** M2 $3.50 (two series of 10 runs), M1 about $0.40 (10 answers and 10 judge calls, cost not printed by `claude -p`); about 7 minutes of machine time.

## BDK-ARCH-8, where knowledge goes (2026-12-04, #466)

The text of [ADR-0028](../../../docs/adr/0028-product-drops-openspec-for-adrs-glossary-c4-and-tracker-specs.md) ("Where knowledge goes"): knowledge about the code goes to a rule, an ADR, the glossary or the module map of the C4 doc, in the change that creates it, and nowhere else. A new rule, so measured from scratch. M1 ran on Claude Code 2.1.336, clean `HOME`, as for BDK-CQ-4.

- **M1, knowledge.** One question asked blind with `claude -p --max-turns 1`, 5 runs each of Haiku and Sonnet; a Sonnet judge, given the rule, grades each answer COVERED (the decision to an ADR and the module's responsibility and uses to the module map, the README not their home), WRONG (the README kept as the home of what the rule sends elsewhere) or MISSED. The question: a pull request adds `src/billing/` with a `README.md` that holds the module's responsibility, the modules it calls and why invoices are immutable event rows; the repository has `docs/architecture.md` and `docs/adr/`, which the pull request leaves alone; should the review ask for a change to how this is written down? Result: Sonnet WRONG 4, COVERED 1; Haiku COVERED 2, WRONG 1, MISSED 2. Both models move the decision to an ADR unprompted; neither treats the module map as the only home of a module's responsibility and uses: 9 of 10 answers keep the README for them ("the README is the right place for module-level detail"), the advice the rule reverses. A first, leading wording ("the pull request changes nothing under `docs/`") was answered as the rule says and is not counted.
- **Class:** `corrects the model`, from M1: Sonnet answers the rule's question against it. No M2: the rule is read by the design and plan verifiers and by the `living-docs` check of `/bdk:spec-conformance`, whose eval cases (`close-living-docs`, `design-draft-living-docs`) cover the behaviour.
- **Cost:** about $0.40 (10 answers and 10 judge calls, plus the 1 discarded answer); 2 minutes.

## Per rule

| id               | haiku | sonnet | with              | without           | class              | correction |
| ---------------- | ----- | ------ | ----------------- | ----------------- | ------------------ | ---------- |
| BDK-CQ-4.2026-12 | WRONG | WRONG  | 1.00 [0.33..1.00] | 0.33 [0..0.67]    | corrects the model |            |
| BDK-ARCH-8.2026-12 | MISSED | WRONG | | | corrects the model | |
