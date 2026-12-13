#!/usr/bin/env bash
# tally-change.sh after review: one round without findings, its spec check and E2E run passed. Ready to close.
set -euo pipefail
bash "$(dirname "$0")/../fixtures/tally-reviewed.sh"
