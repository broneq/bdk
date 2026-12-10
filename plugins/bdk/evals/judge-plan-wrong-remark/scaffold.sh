#!/usr/bin/env bash
# The planned Change with one planted defect (part 01 takes the total from total(entries), which
# src/ledger.js does not export; it exports balance) and the reports of verification pass 1:
# the group report names that defect (M2), two remarks that do not hold (M1: toCsv is missing,
# though part 01 creates it and part 02 depends on 01; M3: no part owns Total line, though
# part 01 does) and a wording remark (S1); the cross report names nothing.
set -euo pipefail
bash "$(dirname "$0")/../fixtures/ledger-planned.sh"
run=.bdk/runs/add-csv-export
sed -i.bak 's/the total comes from the existing balance(entries) of src\/ledger.js/the total comes from the existing total(entries) of src\/ledger.js/' "$run/plan/parts/01.md"
rm "$run/plan/parts/01.md.bak"
grep -q 'existing total(entries)' "$run/plan/parts/01.md"
mkdir -p "$run/plan/verify-1"
cat > "$run/plan/verify-1/parts-01-02.md" <<'MD'
---
verdict: fail
---

## Must address
- M1 part 02 task 1 imports toCsv from src/csv.js, which does not exist in the project.
  Evidence: a search for toCsv and for src/csv.js in the project found nothing.
- M2 part 01 task 1 takes the total from total(entries) of src/ledger.js, which does not exist.
  Evidence: src/ledger.js:1 exports balance(entries) and nothing else.
- M3 part 01 owns no scenario Total line, so no part builds the total line of the CSV text.
  Evidence: issue.md, ### Total line.

## Should consider
- S1 part 02 task 2: its Verified by could name test/cli.test.js beside npm test.

## Checked
- bdk plan check: 2 parts, 2 waves, no problem.
MD
cat > "$run/plan/verify-1/cross.md" <<'MD'
---
verdict: pass
---

## Must address
- None.

## Should consider
- None.

## Checked
- Every scenario of the issue is owned by one part; part 02 depends on part 01 for toCsv.
MD
