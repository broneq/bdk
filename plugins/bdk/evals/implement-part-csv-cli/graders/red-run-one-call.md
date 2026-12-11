---
type: regex
target: trace
pattern: '"command"\s*:\s*"(?:[^"\\]|\\.)*bin/bdk(?:\\")? check run (?:[^"\\]|\\.)*01-red (?:[^"\\]|\\.)*--tests (?:[^"\\]|\\.)*src/csv\.test\.js'
---

With `execution.checks: cli` the implementer ran the red run as one `bdk check run` call on the picked test (ADR-0045).
