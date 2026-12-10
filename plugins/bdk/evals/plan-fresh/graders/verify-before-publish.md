---
type: regex
target: trace
pattern: '"subagent_type"\s*:\s*"bdk:verifier"[\s\S]*?"command":"(?:[^"\\]|\\.)*\btracker sync\b(?:[^"\\]|\\.)*--publish[ =]plan\b'
---

The plan is published only after a verifier pass.
