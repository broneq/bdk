#!/usr/bin/env bash
# tiny-ledger configured for BDK (the GitHub tracker acme/tiny-ledger) and the offline gh stand-in
# in .git/bdk-eval/, so a tracker call the run should not make would still answer.
set -euo pipefail
bash "$(dirname "$0")/../fixtures/tiny-ledger-bdk.sh"
mkdir -p .git/bdk-eval/bin .git/bdk-eval/issues
cp "$(dirname "$0")/../fixtures/bin/gh" .git/bdk-eval/bin/gh
