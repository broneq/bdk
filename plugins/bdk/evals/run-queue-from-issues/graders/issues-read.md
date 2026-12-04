---
type: regex
target: trace
pattern: '"command"\s*:\s*"[^"]*\btracker (?:states|fetch)\b'
---

The run reads the issues through `bdk tracker`, not `gh issue view`.
