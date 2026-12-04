#!/usr/bin/env bash
# tiny-ledger configured for BDK (the GitHub tracker acme/tiny-ledger) and the offline gh stand-in
# in .git/bdk-eval/, which answers the `bdk tracker create` of the run with issue 1.
set -euo pipefail
bash "$(dirname "$0")/../fixtures/tiny-ledger-bdk.sh"
mkdir -p .git/bdk-eval/bin .git/bdk-eval/issues
cp "$(dirname "$0")/../fixtures/bin/gh" .git/bdk-eval/bin/gh
