#!/usr/bin/env bash
# implement-part-csv with the opt-in of ADR-0045: the user's local layer sets execution.checks: cli,
# so the implementer runs each check point as one bdk check run call.
set -euo pipefail
bash "$(dirname "$0")/../fixtures/ledger-planned.sh"
printf 'execution:\n  checks: cli\n' > .bdk/settings.local.yaml
