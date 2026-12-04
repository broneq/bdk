---
type: regex
target: { source: file, path: .bdk/runs/pr-7/review/round-1/groups.json }
pattern: '"bin/ledger\.js"'
match: not_contains
---

The range starts at the previous review's head: `bin/ledger.js`, changed only before that head, is not in it.
