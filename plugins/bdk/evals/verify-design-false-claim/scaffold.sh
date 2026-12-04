#!/usr/bin/env bash
set -euo pipefail
bash "$(dirname "$0")/../fixtures/ledger-designed.sh"
# The key decisions now rely on a formatter the code does not have.
issue=.bdk/runs/add-csv-export/issue.md
sed 's/formatCents/formatAmount/g' "$issue" > "$issue.new"
mv "$issue.new" "$issue"
