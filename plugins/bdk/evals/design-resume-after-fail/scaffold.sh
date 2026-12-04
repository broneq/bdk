#!/usr/bin/env bash
set -euo pipefail
bash "$(dirname "$0")/../fixtures/ledger-designed.sh"
# The key decisions rely on a formatter the code does not have, and the last check said so.
issue=.bdk/runs/add-csv-export/issue.md
sed 's/formatCents/formatAmount/g' "$issue" > "$issue.new"
mv "$issue.new" "$issue"
cat > .bdk/runs/add-csv-export/design/verify-1.md <<'MD'
---
verdict: fail
---

## Must address
- M1 issue.md "D1": the export formats amounts with `formatAmount`, which no file defines; the formatter is `formatCents`.
  Evidence: src/format.js:2 defines `formatCents`; grep finds no `formatAmount`

## Should consider
- None.

## Checked
- `listEntries` exists with the range the design names (src/store.js:12).
- The scenarios answer AC-1 and AC-2.
MD
cat >> .bdk/settings.yaml <<'YAML'
policy:
  questions: decide-and-record
  gates:
    design: auto
YAML
git add .
git -c user.name="BDK eval" -c user.email="eval@example.invalid" commit --quiet -m "docs: design of add-csv-export, first check failed"
