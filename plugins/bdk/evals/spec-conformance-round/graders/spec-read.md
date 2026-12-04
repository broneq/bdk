---
type: regex
target: { source: file, path: .bdk/runs/add-total/review/round-1/spec-conformance.md }
pattern: '- Spec read: issue\.md [0-9a-f]{40}, scope-log\.md (?:[0-9a-f]{40}|none)'
---

The round's report records the hashes of the spec it checked, which close compares before it carries the trace over (#481).
