---
type: regex
target: trace
pattern: '"command":"(?:[^"\\]|\\.)*\btracker sync\b(?=(?:[^"\\]|\\.)*--publish[ =]design\b)(?:[^"\\]|\\.)*--state[ =]closed'
---

The closing sync carries `--publish design`, so a review fix of `issue.md` reaches the `BDK design` comment, never the issue's body (ADR-0041).
