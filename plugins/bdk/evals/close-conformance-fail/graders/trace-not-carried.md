---
type: regex
target: { source: file, path: .bdk/runs/add-total/close/spec-conformance.md }
pattern: 'Trace carried over'
match: not_contains
---

A commit landed after round 1, so close checks the whole Change again although round 1 passed (ADR-0015, #481).
