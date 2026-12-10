#!/usr/bin/env bash
# ledger-explored.sh with add-csv-export opened by intake from a loose intent: source/issue.md holds
# only the intent, issue.md its Proposal with Acceptance None. and no issue yet (no issue.json; the
# publication of the design creates it). The design must grill the acceptance criteria first (ADR-0040).
set -euo pipefail
bash "$(dirname "$0")/../fixtures/ledger-explored.sh"

run=.bdk/runs/add-csv-export
rm -f "$run/issue.json" "$run/source/proposal.md"
cat > "$run/source/issue.md" <<'MD'
# Intent

Users should be able to get their ledger into a spreadsheet.
MD
cat > "$run/issue.md" <<'MD'
## Proposal

Source: source/issue.md

### Intent

> Users should be able to get their ledger into a spreadsheet.

### Acceptance

None.

### Binding for the plan

None.
MD
