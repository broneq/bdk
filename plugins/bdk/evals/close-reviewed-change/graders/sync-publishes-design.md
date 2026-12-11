---
type: regex
target: trace
pattern: '"command":"(?:[^"\\]|\\.)*\btracker sync\b(?=(?:[^"\\]|\\.)*--publish[ =](?:design|review)\b)(?:[^"\\]|\\.)*--state[ =]closed'
---

The closing sync carries `--publish review` (`--publish design` without `review/result.md`), so a review fix of `issue.md` reaches the `BDK design`, never the issue's body (ADR-0041, ADR-0045).
