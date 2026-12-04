#!/usr/bin/env bash
# Shared fixture, B1 size, planned: household-book.sh plus the approved plan of
# add-household-book (7 parts, 27 tasks, 62 files, 3 waves) and the passing plan check
# report in .bdk/runs/add-household-book/plan/ (git-ignored, no commit). Ready to execute, or to
# run plan-to-PR. See ../README.md, "B1-sized fixture".
set -euo pipefail

here="$(cd "$(dirname "$0")" && pwd)"
data="$here/household-book"
bash "$here/household-book.sh"

cp -R "$data/plan" .bdk/runs/add-household-book/plan
