#!/usr/bin/env bash
# The shared Change plus this case's plan: the parts from parts/, their checklist and the overview.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
bash "$here/../fixtures/ledger-change.sh"
run=.bdk/runs/add-csv-export
mkdir -p "$run/plan/parts"
cp "$here"/parts/*.md "$run/plan/parts/"
cp "$here/overview.md" "$run/plan/overview.md"
cp "$here/checklist.md" "$run/checklist.md"
