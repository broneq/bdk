#!/usr/bin/env bash
# tally-ledger-path.sh plus round 1 of add-total triaged and planned: the spec-conformance finding
# that no scenario of issue 1 lists the bad-amount error is a blocker decided fix, and fix part 01
# adds the scenario to .bdk/runs/add-total/issue.md, a part that changes spec text only (its check
# is the next round's spec conformance; the issue is synced at close).
set -euo pipefail
bash "$(dirname "$0")/tally-ledger-path.sh"
round=.bdk/runs/add-total/review/round-1
cat > "$round/findings.jsonl" <<'JSONL'
{"type":"finding","id":"f-4b2e91c07a35","source":"spec-conformance","summary":"No scenario of the issue lists the error tally add prints for a bad amount","file":".bdk/runs/add-total/issue.md","line":21,"evidence":"tally add abc prints `tally: not an amount: abc` to stderr and exits 1 (bin/tally.js:19-20); no scenario or key decision of the issue describes it. The proposal asks for this one-line error (issue.md:21), so the scenarios are the side that is missing it."}
{"type":"level","id":"f-4b2e91c07a35","level":"blocker","reason":"The issue would not describe the product once closed: close refuses it."}
{"type":"decision","id":"f-4b2e91c07a35","decision":"fix","reason":"policy.gates.review auto: blocker"}
JSONL
mkdir -p "$round/fixes/parts"
cat > "$round/fixes/parts/01.md" <<'MD'
---
id: "01"
depends-on: []
files:
  - .bdk/runs/add-total/issue.md
---

# Part 01: Fixes of review round 1 in the scenarios of issue 1

## Goal

The acceptance scenarios of the issue describe the error `tally add` prints for an amount that is not a number, as the proposal asks.

## Acceptance scenarios

- None.

## Pattern

- New: no code of the project does this yet; the part sets its own shape.

## Tasks

1. Fix f-4b2e91c07a35: add the scenario `### Amount that is not a number` under `## Acceptance scenarios` of `.bdk/runs/add-total/issue.md`: WHEN `tally add abc` runs, THEN it prints `tally: not an amount: abc` to stderr, exits 1 and the ledger is unchanged
   - File: .bdk/runs/add-total/issue.md
   - Interface: none
   - Verified by: the spec check of the next review round
MD
cat > "$round/fixes/index.md" <<'MD'
# Fixes of round 1

- f-4b2e91c07a35: part 01

## Not planned

- None.
MD
