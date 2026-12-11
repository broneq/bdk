#!/usr/bin/env bash
# execute-wave-check with the opt-in of ADR-0045: the user's local layer sets execution.checks: cli,
# so the lead and repair-wave run each check point as one bdk check run call.
set -euo pipefail
bash "$(dirname "$0")/../fixtures/ledger-dated-built.sh"
rm -r .bdk/runs/dated-entries/checks
printf 'execution:\n  checks: cli\n' > .bdk/settings.local.yaml
