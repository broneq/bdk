#!/usr/bin/env bash
# Shared fixture: budget-api-bdk.sh plus one Change, show-spent, proposed from issue 12 and
# explored: a new public endpoint that lists a month's expenses, and what is left of the limit in
# GET /budgets/:month, which the released mobile app reads. The run dir holds the issue, its
# proposal, an empty scope log and the code map; a design-architecture case starts here (#522).
set -euo pipefail

here="$(cd "$(dirname "$0")" && pwd)"
bash "$here/budget-api-bdk.sh"

run=.bdk/runs/show-spent
mkdir -p "$run/source" "$run/explore" "$run/design" .git/bdk-eval/issues
cat > "$run/source/issue.md" <<'MD'
# Show what was spent

Users see their monthly limit but not what they spent. Let a client list the expenses of a month
(date, label, amount), and let the budget of a month tell how much of the limit is left.
MD

cat > "$run/scope-log.md" <<'MD'
# Scope log: show-spent

Append only. An AC changes only through an entry By: user.
MD

cat > "$run/source/proposal.md" <<'MD'
## Proposal

Users see their monthly limit in the app but not what they spent against it.

### Intent

> Let a client list the expenses of a month (date, label, amount), and let the budget of a month tell how much of the limit is left.

### Acceptance

- AC-1: A client lists the expenses of a month over the API, each with its date, label and amount.
- AC-2: The budget of a month tells how much of the limit is left.

### What changes

- A new endpoint lists the expenses of a month.
- `GET /budgets/:month` tells how much of the limit is left.

### Out of scope

- Adding or editing expenses over the API.

### Impact

- `src/app.js` (routes), `src/expenses.js`, `src/budgets.js`.
MD

node -e '
const fs = require("node:fs");
const body = fs.readFileSync(process.argv[1], "utf8");
fs.writeFileSync(".git/bdk-eval/issues/12.json", JSON.stringify({
  number: 12,
  title: "Show what was spent",
  state: "OPEN",
  url: "https://github.com/acme/budget-api/issues/12",
  labels: [],
  body,
}, null, 2) + "\n");' "$run/source/proposal.md"
bash "$here/lib/run-issue.sh" show-spent 12

cat > "$run/explore/design-code.md" <<'MD'
---
question: What code does show-spent touch?
summary: Routes live in src/app.js behind requireUser; expenses and limits are per user in memory; the mobile app reads GET /budgets/:month.
stage: design
files: [src/app.js, src/auth.js, src/budgets.js, src/expenses.js, README.md]
---
# Explore: show-spent

## Touches

- `src/app.js:9` `GET /budgets/:month` sits behind `requireUser` and returns `{ month, limit }`; the only budget route.
- `src/auth.js:3` `requireUser` maps a bearer token to `req.userId` and answers 401 without one.
- `src/expenses.js:7` `listExpenses({ userId, month })` returns one user's expenses of a month (`{ userId, date, label, amount }`), every one of them.
- `src/budgets.js:7` `getLimit(userId, month)` returns the limit, 0 when none is set.
- `README.md:5` the mobile app 2.3, already released, reads `GET /budgets/:month` and expects `{ month, limit }`.

## Patterns

- ES modules with named exports; one concern per file under `src/`.
- Every route but `/health` uses `requireUser`.

## Tests

- `node --test` through `npm test`; tests next to the code as `*.test.js` (`src/expenses.test.js:1`).

## Gaps

- No route lists expenses; nothing computes what is left of a limit.

## Unsure

- How many expenses a user has in a month: the store keeps no count.
MD
