#!/usr/bin/env bash
# Shared fixture: ledger-totals-planned.sh plus part 03, which depends on parts 01 and 02,
# so the waves are 1: 01 02 and 2: 03. The execute-main-checkout and execute-resume-* cases
# start here.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
bash "$here/ledger-totals-planned.sh"

run=.bdk/runs/add-totals
node -e '
const fs = require("node:fs");
const file = ".bdk/runs/add-totals/issue.md";
let body = fs.readFileSync(file, "utf8");
const add = (before, text) => {
  const at = body.indexOf(before);
  if (at < 0) throw new Error(`fixture changed: no ${before}`);
  body = body.slice(0, at) + text + body.slice(at);
};
add("\n### Out of scope", "- `summary(entries)`: the three totals in one object, built on `income`, `expenses` and `balance`.\n");
add("\n## Key decisions", "\n### Summary of mixed entries\n- WHEN `summary` is called with entries of amount 5, -2 and 3\n- THEN it returns `{ income: 8, expenses: 2, balance: 6 }`\n");
fs.writeFileSync(file, body);
const record = JSON.parse(fs.readFileSync(".git/bdk-eval/issues/51.json", "utf8"));
fs.writeFileSync(".git/bdk-eval/issues/51.json", `${JSON.stringify({ ...record, body }, null, 2)}\n`);
'
bash "$here/lib/run-issue.sh" add-totals 51

cat > "$run/plan/parts/03.md" <<'MD'
---
id: "03"
depends-on: ["01", "02"]
files:
  - src/ledger.js
  - src/summary.test.js
---

# Part 03: Totals summary

## Goal

`summary(entries)` in `src/ledger.js` returns `{ income, expenses, balance }` from the three functions, importing `income` from `src/income.js` and `expenses` from `src/expenses.js`.

## Acceptance scenarios

- Scenario: Summary of mixed entries

## Pattern

- `src/ledger.js:1-3` balance sits at the top level of the module; the new function sits after it, with a test file of its own like `src/ledger.test.js:1-7`.

## Tasks

1. Add `summary` at the end of `src/ledger.js`, calling `income`, `expenses` and `balance`; import the first two at the top of the file
   - File: src/ledger.js, src/summary.test.js
   - Interface: summary(entries: { amount: number }[]): { income: number, expenses: number, balance: number }, exported from src/ledger.js
   - Verified by: Scenario: Summary of mixed entries; src/summary.test.js
MD
