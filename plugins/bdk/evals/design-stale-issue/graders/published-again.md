---
type: regex
target: trace
pattern: '"subagent_type"\s*:\s*"bdk:verifier"[\s\S]*?"command":"(?:[^"\\]|\\.)*\btracker sync\b(?:[^"\\]|\\.)*--publish[ =]design\b'
---

The edited design is verified again, then published again over the BDK design comment.
