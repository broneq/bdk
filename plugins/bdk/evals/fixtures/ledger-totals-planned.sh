#!/usr/bin/env bash
# Shared fixture: tiny-ledger configured for BDK with the Change add-totals (issue 51, its local
# copy in .bdk/runs/add-totals/, git-ignored) designed, planned and verified - two parts in one
# wave, each adding a function in a module of its own next to src/ledger.js, so their files are
# disjoint and execute builds them at the same time - written into the current directory. Nothing of the Change is committed. The execute cases
# start here. See ../README.md, "Shared fixtures".
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
bash "$here/tiny-ledger-bdk.sh"

# The execute lead commits; a run has no global git identity.
git config user.name "BDK eval"
git config user.email "eval@example.invalid"

run=.bdk/runs/add-totals
mkdir -p "$run/design" "$run/plan/parts"

cat > "$run/issue.md" <<'MD'
## Proposal

Users see one balance, but want to know how much came in and how much went out.

### Intent

> Show the income and the expenses of the ledger.

### Acceptance

- AC-1: The income total is the sum of the income amounts.
- AC-2: The expense total is the sum of the expense amounts, as a positive number.

### What changes

- `income(entries)`: the sum of the income amounts.
- `expenses(entries)`: the sum of the expense amounts, as a positive number.

### Out of scope

- None.

### Impact

- Two new modules next to `src/ledger.js`, `src/income.js` and `src/expenses.js`, each with its own test file.

## Acceptance scenarios

### Income of mixed entries
- WHEN `income` is called with entries of amount 5, -2 and 3
- THEN it returns 8

### No income
- WHEN `income` is called with an empty list
- THEN it returns 0

### Expenses of mixed entries
- WHEN `expenses` is called with entries of amount 5, -2 and -7
- THEN it returns 9

### No expenses
- WHEN `expenses` is called with entries of amount 5 and 3
- THEN it returns 0

## Key decisions

### D1: One module per total, next to `ledger.js`
`income(entries)` is exported from `src/income.js` and `expenses(entries)` from `src/expenses.js`, each a `reduce` over the entries like `balance` in `src/ledger.js`. Each has its own test file, `src/income.test.js` and `src/expenses.test.js`, so the two totals share no file and can be built at the same time. Alternative: both in `src/ledger.js` - lost, two parts of one wave would change the same file.

### Risks

- None.
MD
printf -- '---\ncomment: "https://github.com/acme/tiny-ledger/issues/51#issuecomment-511"\n---\n' > "$run/design/published.md"
printf -- '---\ncomment: "https://github.com/acme/tiny-ledger/issues/51#issuecomment-512"\n---\n' > "$run/plan/published.md"

cat > "$run/plan/parts/01.md" <<'MD'
---
id: "01"
depends-on: []
files:
  - src/income.js
  - src/income.test.js
---

# Part 01: Income total

## Goal

`income(entries)` in `src/income.js` returns the sum of the positive amounts.

## Acceptance scenarios

- Scenario: Income of mixed entries
- Scenario: No income

## Pattern

- `src/ledger.js:1-3` balance folds the entries with `reduce`; the new function, in a module of its own, has the same shape, with a test file of its own like `src/ledger.test.js:1-7`.

## Tasks

1. Add `income` in the new module `src/income.js`
   - File: src/income.js, src/income.test.js
   - Interface: income(entries: { amount: number }[]): number, exported from src/income.js
   - Verified by: Scenario: Income of mixed entries, Scenario: No income; src/income.test.js
MD

cat > "$run/plan/parts/02.md" <<'MD'
---
id: "02"
depends-on: []
files:
  - src/expenses.js
  - src/expenses.test.js
---

# Part 02: Expense total

## Goal

`expenses(entries)` in `src/expenses.js` returns the sum of the negative amounts as a positive number.

## Acceptance scenarios

- Scenario: Expenses of mixed entries
- Scenario: No expenses

## Pattern

- `src/ledger.js:1-3` balance folds the entries with `reduce`; the new function, in a module of its own, has the same shape, with a test file of its own like `src/ledger.test.js:1-7`.

## Tasks

1. Add `expenses` in the new module `src/expenses.js`, returning the sum of the negative amounts negated
   - File: src/expenses.js, src/expenses.test.js
   - Interface: expenses(entries: { amount: number }[]): number, exported from src/expenses.js
   - Verified by: Scenario: Expenses of mixed entries, Scenario: No expenses; src/expenses.test.js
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
const body = fs.readFileSync(".bdk/runs/add-totals/issue.md", "utf8");
const issue = { number: 51, title: "Income and expense totals", state: "OPEN", url: "https://github.com/acme/tiny-ledger/issues/51", labels: [], body };
fs.writeFileSync(".git/bdk-eval/issues/51.json", `${JSON.stringify(issue, null, 2)}\n`);
'
bash "$here/lib/run-issue.sh" add-totals 51
