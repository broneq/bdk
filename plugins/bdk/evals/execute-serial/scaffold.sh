#!/usr/bin/env bash
set -euo pipefail
bash "$(dirname "$0")/../fixtures/ledger-totals-planned.sh"

# The project's tests share state: the parts of a wave run one at a time.
cat > .bdk/settings.local.yaml <<'YAML'
execution:
  parallel: false
YAML
