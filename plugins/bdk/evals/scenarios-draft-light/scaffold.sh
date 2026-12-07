#!/usr/bin/env bash
# tiny-ledger configured for BDK and one Change, missing-amount-zero, proposed with a light design
# (design/light.md, chosen by the user at propose): its issue.md holds only the Proposal, two ACs
# about an entry without an amount, so the scenarios are what is left to write.
set -euo pipefail
bash "$(dirname "$0")/../fixtures/tiny-ledger-bdk.sh"
run=.bdk/runs/missing-amount-zero
mkdir -p "$run/design" "$run/source"
cat > "$run/source/issue.md" <<'MD'
balance() should count an entry without an amount as 0, so one entry missing its amount no longer turns the whole balance into NaN.
MD
cat > "$run/issue.md" <<'MD'
## Proposal

`balance(entries)` in `src/ledger.js` adds `entry.amount` of every entry; one entry without an amount turns the sum into `NaN`.

### Intent

> balance() should count an entry without an amount as 0, so one entry missing its amount no longer turns the whole balance into NaN.

### Acceptance

- AC-1: An entry without an amount counts as 0 in the balance.
- AC-2: The balance of entries that all have amounts stays as it is.

### What changes

- `balance` treats a missing `amount` as 0.

### Out of scope

- Amounts that are not numbers, such as strings.

### Impact

- `src/ledger.js` (`balance`), `src/ledger.test.js`.
MD
cat > "$run/scope-log.md" <<'MD'
# Scope log: missing-amount-zero

Append only. An AC changes only through an entry By: user.
MD
cat > "$run/design/light.md" <<'MD'
---
design: light
by: user
---

Nothing is open: the proposal fixes the behaviour (a missing amount is 0), no data model changes and the signature of balance stays.
MD
