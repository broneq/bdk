#!/usr/bin/env bash
# The shared Change, the planted plan parts and the failed report of plan-draft-fix-after-verify.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
from="$here/../plan-draft-fix-after-verify"
bash "$here/../fixtures/ledger-change.sh"
mkdir -p .bdk/runs/add-csv-export/plan/parts
cp "$from"/parts/*.md .bdk/runs/add-csv-export/plan/parts/
cp "$from/verify-1.md" .bdk/runs/add-csv-export/plan/verify-1.md
