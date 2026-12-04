---
type: regex
target: { source: file, path: .bdk/runs/pr-7/review/round-1/groups.json }
pattern: '"bin/ledger\.js"'
---

The previous review's head is not an ancestor of the force-pushed head, so the range starts at the merge base: `bin/ledger.js`, which the squashed commit holds and the author's later commits never touched, is in it.
