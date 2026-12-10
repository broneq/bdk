#!/usr/bin/env bash
set -euo pipefail
bash "$(dirname "$0")/../fixtures/tally-reviewed.sh"
# The plan's one part and its checklist: one item answered, one violation and one item the
# conformer left open, and no finding of round 1 names either.
runs=.bdk/runs/add-total
mkdir -p "$runs/plan/parts"
cat > "$runs/plan/parts/01.md" <<'MD'
---
id: "01"
depends-on: []
files:
  - bin/tally.js
---

# Part 01: tally total

## Goal

`tally total` prints the sum of the ledger's amounts.
MD
cat > "$runs/checklist.md" <<'MD'
# Checklist: add-total

## Part 01

| Item | Kind | Check | Status | Evidence |
|---|---|---|---|---|
| 01.BDK-CQ-1 | rule | Naming: Descriptive identifiers; no abbreviations unless idiomatic for the language. | ok | bin/tally.js: every identifier spelled out |
| 01.KD-1 | plan | Key decision D1 holds: the total is summed in integer cents | violation | bin/tally.js: sums the parsed floats; left, changes the output |
| 01.OWN-1 | own | An empty ledger prints Total: 0.00 | open |  |
MD
