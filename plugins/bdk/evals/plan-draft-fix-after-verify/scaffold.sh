#!/usr/bin/env bash
# The shared Change, the planted plan parts of verify-plan-defects and the failed verifier report on them.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
bash "$here/../fixtures/ledger-change.sh"
mkdir -p .bdk/runs/add-csv-export/plan/parts
cp "$here"/parts/*.md .bdk/runs/add-csv-export/plan/parts/
cp "$here/verify-1.md" .bdk/runs/add-csv-export/plan/verify-1.md
