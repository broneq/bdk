#!/usr/bin/env bash
# Shared fixture: budget-spent-explored.sh plus a design of show-spent whose scenarios and
# decisions answer the AC but leave out the non-functional answers: D1 adds a public expenses route
# without saying who may call it or whose expenses it returns, and D2 reshapes the response of
# GET /budgets/:month, which the released mobile app reads, without a word on its callers.
# Verifier cases start here (#522).
set -euo pipefail

here="$(cd "$(dirname "$0")" && pwd)"
bash "$here/budget-spent-explored.sh"

cat >> .bdk/runs/show-spent/issue.md <<'MD'

## Acceptance scenarios

### Expenses of a month
- WHEN October 2026 holds an expense on 2026-10-03 labelled `food` of 40
- AND a client requests `GET /budgets/2026-10/expenses`
- THEN the answer is `[{ "date": "2026-10-03", "label": "food", "amount": 40 }]`

### What is left
- WHEN the limit of October 2026 is 1000 and its expenses sum to 940
- AND a client requests `GET /budgets/2026-10`
- THEN the answer is `{ "month": "2026-10", "budget": { "limit": 1000, "spent": 940, "left": 60 } }`

## Key decisions

### D1: A route `GET /budgets/:month/expenses` in `src/app.js`
It answers with the expenses of the month from `listExpenses` (`src/expenses.js:7`), each as `{ date, label, amount }`. Alternatives: a query parameter on `GET /budgets/:month` (`?expenses=1`) - lost, one route per resource reads better and caches apart.

### D2: `GET /budgets/:month` answers `{ month, budget: { limit, spent, left } }`
The three numbers of a budget belong together, so they move into one object; `spent` sums `listExpenses` and `left` is `limit - spent`. Alternatives: computing `left` in the client - lost, every client would repeat the sum.

### Risks

- [A month with many expenses makes a long answer] -> months hold few expenses today.

### Living documentation

- None.
MD
