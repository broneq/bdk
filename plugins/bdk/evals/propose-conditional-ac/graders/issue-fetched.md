---
type: regex
target: trace
pattern: '"command":"(?:[^"\\]|\\.)*\btracker fetch (?:\\"|'')?#?42\b(?:[^"\\]|\\.)*--run[ =](?:\\"|'')?42-void-entries'
---

The issue, its comment included, is read once with `bdk tracker fetch` into the named run.
