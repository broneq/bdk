#!/usr/bin/env bash
# The shared Change ready to plan, with an exploration that has a gap: the index lists only the
# code map, which covers modules and tests; no prior art, no building blocks, no callers.
set -euo pipefail
bash "$(dirname "$0")/../fixtures/ledger-change.sh"
run=.bdk/runs/add-csv-export
rm "$run/explore/design-prior-art.md"
sed -i.bak 's/^covers: \[modules, callers, tests, constraints\]$/covers: [modules, tests]/' "$run/explore/design-code.md"
rm "$run/explore/design-code.md.bak"
cat > "$run/explore/index.md" <<'MD'
# Explore: add-csv-export

- [design-code.md](design-code.md) (design; covers modules, tests) What code does add-csv-export touch? - src/ledger.js has balance(entries); no CSV writer and no command-line entry exist.
MD
