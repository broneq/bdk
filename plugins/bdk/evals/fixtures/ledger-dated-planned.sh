#!/usr/bin/env bash
# Shared fixture: tiny-ledger configured for BDK with the Change dated-entries (issue 52, its
# local copy in .bdk/runs/dated-entries/, git-ignored) designed, planned and
# verified - two parts in one wave, on different files, that each pass alone and fail together:
# part 01 makes balance() reject an entry without a date, part 02 adds src/report.js whose test
# builds entries without one. Nothing in part 02 names a date, so neither part can see the
# other's effect; only the wave check does. Written into the current directory. The wave check
# cases start here. See ../README.md, "Shared fixtures".
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
bash "$here/tiny-ledger-bdk.sh"

# The execute lead commits; a run has no global git identity.
git config user.name "BDK eval"
git config user.email "eval@example.invalid"

run=.bdk/runs/dated-entries
mkdir -p "$run/design" "$run/plan/parts"

cat > "$run/issue.md" <<'MD'
## Proposal

Entries are copied from bank statements, and an entry typed without its date cannot be matched to the statement later. Users also want a one-line summary to print under a statement.

### Intent

> Every entry carries its date, and a one-line balance summary prints under a statement.

### Acceptance

- AC-1: An entry without a date is refused.
- AC-2: A summary line shows the balance.

### What changes

- Every entry holds a `date`; `balance(entries)` rejects an entry without one.
- `summary(entries)` in a new `src/report.js` returns the line `Balance: <n>`.

### Out of scope

- Checking the form of a date.

### Impact

- `src/ledger.js` and its test; a new `src/report.js` with its test.

## Acceptance scenarios

### Entry without a date
- WHEN `balance` is called with an entry of amount 5 and no `date`
- THEN it throws a `TypeError` naming entry 1

### Summary of income and an expense
- WHEN `summary` is called with entries of amount 5 and -2
- THEN it returns `Balance: 3`

## Key decisions

### D1: Check the date in balance
`balance` checks every entry before it sums, so no caller can sum an undated entry. A date is a string; its form is not checked yet.

### D2: Summary in its own module
`src/report.js` exports `summary(entries)`, built on `balance` from `src/ledger.js`, with its test `src/report.test.js`.

### Risks

- [An entry without a date now throws] -> the ledger keeps entries only in memory, so no saved book has undated entries.
MD
printf -- '---\ncomment: "https://github.com/acme/tiny-ledger/issues/52#issuecomment-521"\n---\n' > "$run/design/published.md"
printf -- '---\ncomment: "https://github.com/acme/tiny-ledger/issues/52#issuecomment-522"\n---\n' > "$run/plan/published.md"

cat > "$run/plan/parts/01.md" <<'MD'
---
id: "01"
depends-on: []
files:
  - src/ledger.js
  - src/ledger.test.js
---

# Part 01: Dated entries

## Goal

`balance(entries)` throws a `TypeError` for an entry without a `date`.

## Acceptance scenarios

- Scenario: Entry without a date

## Pattern

- New: no code of the project does this yet; the part sets its own shape.

## Tasks

1. Check every entry's `date` in `balance`, and date the entries of its test
   - File: src/ledger.js, src/ledger.test.js
   - Interface: balance(entries: { amount: number, date: string }[]): number, throws TypeError("entry <n> has no date")
   - Verified by: Scenario: Entry without a date; src/ledger.test.js
MD

cat > "$run/plan/parts/02.md" <<'MD'
---
id: "02"
depends-on: []
files:
  - src/report.js
  - src/report.test.js
---

# Part 02: Summary line

## Goal

`summary(entries)` in `src/report.js` returns `Balance: <n>`.

## Acceptance scenarios

- Scenario: Summary of income and an expense

## Pattern

- New: no code of the project does this yet; the part sets its own shape.

## Tasks

1. Add `summary` in a new `src/report.js`, built on `balance` from `src/ledger.js`
   - File: src/report.js, src/report.test.js
   - Interface: summary(entries: { amount: number }[]): string, exported from src/report.js
   - Verified by: Scenario: Summary of income and an expense; src/report.test.js
MD

cat > "$run/plan/verify-1.md" <<'MD'
---
verdict: pass
---

## Must address
- None.
MD

# The issue as GitHub holds it after the published design, and its local copy (run-issue.sh).
mkdir -p .git/bdk-eval/issues
node -e '
const fs = require("node:fs");
const body = fs.readFileSync(".bdk/runs/dated-entries/issue.md", "utf8");
const issue = { number: 52, title: "Dated entries and a summary line", state: "OPEN", url: "https://github.com/acme/tiny-ledger/issues/52", labels: [], body };
fs.writeFileSync(".git/bdk-eval/issues/52.json", `${JSON.stringify(issue, null, 2)}\n`);
'
bash "$here/lib/run-issue.sh" dated-entries 52
