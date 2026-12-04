#!/usr/bin/env bash
# The Change count-entries plus this case's plan part from parts/.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
bash "$here/../fixtures/tally-modified.sh"
mkdir -p .bdk/runs/count-entries/plan/parts
cp "$here"/parts/*.md .bdk/runs/count-entries/plan/parts/
