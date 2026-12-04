#!/usr/bin/env bash
# The Change count-entries (changes total and the usage line, 5 scenarios, 3 already true in the code), no plan.
set -euo pipefail
bash "$(dirname "$0")/../fixtures/tally-modified.sh"
