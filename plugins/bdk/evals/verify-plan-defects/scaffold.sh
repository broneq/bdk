#!/usr/bin/env bash
# The shared Change plus this case's plan parts from parts/.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
bash "$here/../fixtures/ledger-change.sh"
mkdir -p .bdk/runs/add-csv-export/plan/parts
cp "$here"/parts/*.md .bdk/runs/add-csv-export/plan/parts/
