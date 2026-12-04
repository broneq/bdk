---
type: regex
target: trace
pattern: '"command"\s*:\s*"[^"]*\btracker sync\b'
match: not_contains
---

The issue is not synced or closed when the check fails.
