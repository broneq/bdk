#!/usr/bin/env bash
# Shared fixture, B1 size, queued and uncorrected: household-book-queued.sh with the Change as run 1
# of the B1 measurement found it, before design D6 of that measurement (#208) corrected it. The
# issue's rule "Options", key decision D2 and part 01 state no error for a missing positional
# argument and do not say that every command checks amounts, dates and months as `ledger add`
# does; part 04 reads join(io.cwd, file), so an absolute statement path is read under the current
# directory. verify-2.md is the last design report and plan/verify-1.md is the record of that plan.
# household-book/uncorrected.patch holds the difference; it changes only the git-ignored run
# directory, so no commit changes. See ../README.md, "B1-sized fixture".
set -euo pipefail

here="$(cd "$(dirname "$0")" && pwd)"
bash "$here/household-book-queued.sh"

# A patch that no longer applies fails here, so a changed fixture cannot build a different state.
git apply "$here/household-book/uncorrected.patch"
