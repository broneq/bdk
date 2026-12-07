---
name: scenarios-draft
description: 'Writes only the acceptance scenarios of a BDK Change into its issue body (issue.md in the run directory), without a design loop - from the acceptance criteria of a light design, adding None. as its key decisions, or from the reproduction of a bug fix for diagnose-bug; revises them on a request, and hands a Change with an open decision back to the full design. Use when a Change approved for a light design needs its scenarios, when /bdk:design runs a light design, or when /bdk:diagnose-bug writes the scenario of a fix.'
argument-hint: "<change> [--reproduction <file> | <revision request>]"
allowed-tools: Read Grep Glob Edit
---

Arguments: $ARGUMENTS

# Scenarios draft

The scenarios are the acceptance criterion of everything after them: each plan part owns scenarios, the implementer writes a failing test from each before the code, and the review, the E2E check and close hold the product to them. So they say what the product does, in terms a test can drive, and nothing about how it is built. You write the `## Acceptance scenarios` of `.bdk/runs/<change>/issue.md` and, for a light design, `None.` under `## Key decisions`; nothing else: no other section of the issue, no code, no test, no other run file. Someone else checks what you write (`verify-plan` for a light design, the fix gate for a bug), so write for a reader who will run each line.

## 1. Read the Change and the mode

The first word of the arguments is the Change; all paths below are under `.bdk/runs/<change>/`. When `issue.md` is missing or has no `## Proposal`, write nothing, reply that the proposal comes first (`/bdk:propose`), and stop.

- `--reproduction <file>`: a **bug fix**. The input is that reproduction (its steps, expected and observed result) and `AC-1` of the Proposal. Write the scenarios only; the caller writes the key decisions.
- Other text after the Change: a **revision** of scenarios already written. Change what it asks and keep the rest.
- Nothing more: a **light design**. The input is the Proposal.

Read `issue.md`, `scope-log.md` and `source/issue.md` when present, and `explore/propose-recon.md` when present. List every AC of `### Acceptance` under `## Proposal` that no `By: user` entry of the scope log dropped: an AC changes only through such an entry, never through you.

## 2. Ground each AC in the product

A scenario has to run against the product as it will be, so read what it touches: the code and docs the Proposal's `### Impact` and `### What changes` name, the command, endpoint, page or function a user reaches it through, and one existing test of that entry point to see how the project drives it. Use the names, inputs and outputs the project uses (a real command and flag, a real field, a real message), so the test written from the scenario needs no guessing.

**An open decision ends a light design here.** A light design was approved because nothing was open. When grounding shows otherwise, do not settle it yourself: a product or architecture choice the Proposal leaves open (two behaviours a user would notice, such as a format, a limit, a default or what a failure shows), a change of a data model (new or changed fields, tables, a migration), or a change of a public interface something outside the Change uses. Write nothing and end with one line, `Needs full design: <the decision, with the file and line that opened it>`. The design stage then runs the full design. A choice that only follows the code's existing pattern is not open.

## 3. Write the scenarios

Write `## Acceptance scenarios` into `issue.md` with Edit, right after the `## Proposal` section (replacing it when it exists, before `## Key decisions` when that exists): one `###` heading per scenario, its name unique in the issue (plan parts refer to it as `Scenario: <name>`), then `- WHEN` and `- THEN` lines, `- AND` continuing either:

```markdown
## Acceptance scenarios

### Export skips void entries
- WHEN the ledger holds entries of 5, -2 and a void 10
- AND the user exports it as CSV
- THEN the file holds a header row and two entry rows
```

- Concrete values, not classes of them: `entries of 5, -2 and a void 10`, not `some entries`. A THEN states the output a test compares against.
- Behaviour only, observed from outside: what the user does and what they get. No function names a user never sees, no internal state.
- Every listed AC is answered by at least one scenario; a conditional AC by a scenario of its condition. Cover the failure a user can cause when the AC implies one (a missing file, an empty input). Add no behaviour no AC asks for.
- A bug fix: one scenario, the reproduction with its exact input and the expected output, the behaviour the project promised (never what the code does today). No scenario for a related defect.
- A Change with no behaviour to test (a rename, tooling, docs) writes `None.` under the heading; then `## Key decisions` ends with `### Acceptance`, one line per AC id naming what meets it.

For a light design, when `issue.md` has no `## Key decisions`, add it after the scenarios with `None.` under it (and the `### Acceptance` lines when the scenarios are `None.`). A light design takes no decisions: nothing was open.

## 4. Reply

Reply briefly: the scenarios written or revised, by heading, each with the AC ids it answers; or the `Needs full design:` line and nothing else.
