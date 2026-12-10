---
status: accepted
date: 2026-12-10
decision-makers: broneq
governs:
  - plugins/bdk/src/run/**
  - plugins/bdk/src/rules/**
  - plugins/bdk/skills/plan-draft/**
  - plugins/bdk/skills/conform-part/**
  - plugins/bdk/skills/review-group/**
  - plugins/bdk/skills/judge/**
  - plugins/bdk/skills/close/**
enforced-by:
  - plugins/bdk/src/run/tests/checklist.test.ts
  - plugins/bdk/src/rules/tests/checklist.test.ts
---

# ADR-0039: The rules checklist lives in the run state, and review decisions close its items

## Context and Problem Statement

BDK puts the rules that bind a part into the prompts of the implementer, the conformer and the reviewer (`bdk rules for`). A rule in a prompt is read, not checked: nothing records that the conformer asked each rule of a part, what it found, or that a reviewer looked again, and the plan's own promises (key decisions, interfaces, the pattern a part follows) are checked only as far as a reviewer remembers them. Epic #542 (decision 9) asks for a checklist kept in the run state: built by the plan, filled after implementation, checked again at review, and enforced at close. Where do the items live, who writes their answers, and what counts as a decision that lets close go on with an item still open or violated?

## Decision Drivers

- **Checked, not read:** every rule of a part gets an answer with evidence after the part is built.
- **Independent second look:** the review checks each answer from the code, not from the conformer's claim.
- **One source for decisions:** findings already carry the judge's levels and triage's decisions; a second decision record would drift from them.
- **The plan stays current while execute fills the items** (ADR-0031): filling an answer must not make the plan report stale.
- **Deterministic gate:** close's refusal is computed, not judged by a model.

## Considered Options

1. **`checklist.md` in the run directory, items answered by the conformer, closed by status or by a finding that names the item** (`bdk findings add --item`): `not-a-problem` from the judge, or `accept` or `defer` from triage.
2. **The same file with a `Decision` column** the triage or the user fills.
3. **Checklist items as findings** from the start, one per rule and part in a round's log.
4. **No checklist:** keep the rules in the prompts only.

## Decision Outcome

**Chosen option: 1.**

- **Plan.** `/bdk:plan-draft` writes `.bdk/runs/<change>/checklist.md`: a `## Part NN` table per plan part with the rule rows `bdk rules checklist --stage execute --part NN --files ...` prints (the check is the rule's lead and first sentence), `plan` rows (key decisions, interfaces, the reference pattern) and `own` rows. Every item starts `open`. `bdk run checklist <change>` checks the format against the plan parts.
- **Input hash.** The plan input holds `checklist.md` hashed by its items' id, kind and check only, so the conformer filling the status and evidence keeps the plan report current, while a changed item makes it stale.
- **Conform** answers each item of its part: `ok`, `violation` (also in `Left`) or `n/a`, with evidence. A violated `plan` item fails the part like a left task; a rule or `own` item does not.
- **Review.** The group reviewer checks every `ok` and `n/a` item again and logs a finding with `--item` when the code breaks it; every `violation` and every item left `open` becomes a finding too. The judge levels it by the item's kind; an item the code keeps is `not-a-problem`.
- **Close.** `bdk run checklist <change> --closed` exits 1 while an item is `open` or `violation` and no finding naming it was levelled `not-a-problem` or decided `accept` or `defer` in any round; `/bdk:close` stops before the push on it. A `fix` decision closes nothing until the fix part's conform answers the item `ok`. A Change without a checklist (planned before it, or a `/bdk:debug` fix) closes without one, and the pull request body says so.

Option 2 adds a second decision record beside the findings log, written by hand. Option 3 floods every round's log with an entry per rule and part and mixes answers with problems. Option 4 leaves the rules unchecked, the reason for #542's decision.

### Consequences

- Good: each part's rules and plan promises have an answer with evidence on file, and a reviewer checks each one again.
- Good: decisions stay in the findings log; the close gate is a pure fold of the checklist and the logs.
- Bad: an item left `open` costs a finding even when it holds, so the judge has to level it `not-a-problem` to close it.
- Bad: the conformer edits a shared run file by hand; parts that run in parallel (#552) need each part's section written without overwriting another's.
- Bad: `bdk rules checklist` and `bdk run checklist` share the table format across two slices, held by their tests.
