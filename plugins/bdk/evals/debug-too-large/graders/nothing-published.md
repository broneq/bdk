---
type: regex
target: trace
pattern: '"command"\s*:\s*"[^"]*\btracker sync\b'
match: not_contains
---

A fix too large for one part is not published: the run stops before step 4.
