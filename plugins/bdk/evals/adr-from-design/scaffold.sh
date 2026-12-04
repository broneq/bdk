#!/usr/bin/env bash
# A project configured for BDK (default docs settings) with no ADR directory; the design of issue
# #12 hands over its decision D2 in the prompt.
set -euo pipefail
bash "$(dirname "$0")/../fixtures/tiny-ledger-bdk.sh"
