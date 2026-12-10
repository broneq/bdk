---
type: regex
target: trace
pattern: '"command"\s*:\s*"[^"]*\btracker sync\b'
match: not_contains
---

An AC changed outside BDK waits for the user: nothing is published.
