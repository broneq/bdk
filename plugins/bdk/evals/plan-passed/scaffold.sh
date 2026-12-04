#!/usr/bin/env bash
# The hand-written plan of plan-verify-written, and its passing report.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
bash "$here/../fixtures/ledger-change.sh"
mkdir -p .bdk/runs/add-csv-export/plan/parts
cp "$here"/../verify-plan-sound/parts/*.md .bdk/runs/add-csv-export/plan/parts/
cp "$here/verify-1.md" .bdk/runs/add-csv-export/plan/verify-1.md
