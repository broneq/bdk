---
type: regex
target: { source: file, path: .bdk/runs/fix-total-crash/plan/parts/01.md }
pattern: '## Acceptance scenarios\n\n- AC-1\b[^\n]*\n\n## Tasks'
---

The part owns AC-1, the reproduction, and nothing else: a check that already passes cannot be seen red, and its test would block the implementer (#262, ADR-0038).
