#!/usr/bin/env bash
# The planned Change after pass 1 failed on M1 (part 01 task 1 named total(entries)) and
# plan-draft fixed it: part 01 now names balance(entries), and plan/fixed-1.md names the place.
# Part 02 keeps an error text that contradicts the scenario Missing input file
# (`cannot open` for `cannot read`), a place pass 1 did not remark on and the fix did not touch:
# a recheck names nothing there.
set -euo pipefail
bash "$(dirname "$0")/../fixtures/ledger-planned.sh"
run=.bdk/runs/add-csv-export
sed -i.bak 's/print `ledger: cannot read <file>` to stderr/print `ledger: cannot open <file>` to stderr/' "$run/plan/parts/02.md"
rm "$run/plan/parts/02.md.bak"
grep -q 'cannot open' "$run/plan/parts/02.md"
cp "$(dirname "$0")/../verify-plan-sound/checklist.md" "$run/checklist.md"
mkdir -p "$run/plan/verify-1"
cat > "$run/plan/verify-1/parts-01-02.md" <<'MD'
---
verdict: fail
---

## Must address
- M1 part 01 task 1 takes the total from total(entries) of src/ledger.js, which does not exist.
  Evidence: src/ledger.js:1 exports balance(entries) and nothing else.

## Should consider
- S1 part 02 task 2: its Verified by could name test/cli.test.js beside npm test.

## Checked
- bdk plan check: 2 parts, 2 waves, no problem.
MD
cat > "$run/plan/verify-1.md" <<'MD'
---
verdict: fail
input:
  issue.md: 0000000000000000
---

## Must address
- M1 part 01 task 1 takes the total from total(entries) of src/ledger.js, which does not exist. From: parts-01-02 M1.
  Evidence: src/ledger.js:1 exports balance(entries) and nothing else.
  Why blocking: the implementer's import would fail.

## Should consider
- S1 part 02 task 2: its Verified by could name test/cli.test.js beside npm test. From: parts-01-02 S1.

## Rejected
- None.

## Checked
- Reports rated: verify-1/parts-01-02.md; 2 remarks: 1 blocking, 1 non-blocking, 0 wrong.
MD
cat > "$run/plan/fixed-1.md" <<'MD'
# Fixed: verify-1.md

- M1: part 01 task 1
MD
