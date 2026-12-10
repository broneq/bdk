---
type: regex
target: trace
pattern: '"command":"(?:[^"\\]|\\.)*\btracker fetch (?:\\"|'')?#?42\b(?:[^"\\]|\\.)*--run[ =](?:\\"|'')?42-[a-z0-9-]+'
---

The issue is read once with `bdk tracker fetch` into the run `42-<slug>`.
