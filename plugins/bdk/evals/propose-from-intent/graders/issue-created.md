---
type: regex
target: trace
pattern: '"command":"(?:[^"\\]|\\.)*\btracker create\b(?:[^"\\]|\\.)*--body-file[ =](?:\\"|'')?[^ "\\]*\.bdk/runs/[a-z0-9-]+/source/proposal\.md'
---

The issue is created from the written proposal with `bdk tracker create`.
