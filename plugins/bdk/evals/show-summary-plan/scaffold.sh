#!/usr/bin/env bash
# The planned, verified and published B1-sized fixture: a Change ready to execute.
set -euo pipefail
bash "$(dirname "$0")/../fixtures/household-book-planned.sh"
