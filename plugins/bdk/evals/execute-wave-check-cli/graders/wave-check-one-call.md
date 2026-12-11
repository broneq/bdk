---
type: regex
target: trace
pattern: '"command"\s*:\s*"(?:[^"\\]|\\.)*bin/bdk(?:\\")? check run (?:[^"\\]|\\.)*wave-1 (?:[^"\\]|\\.)*--at wave'
---

With `execution.checks: cli` the wave check ran as one `bdk check run` call (ADR-0045).
