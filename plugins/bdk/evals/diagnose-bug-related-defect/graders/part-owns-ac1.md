---
type: regex
target: { source: file, path: .bdk/runs/fix-total-crash/plan/parts/01.md }
pattern: '## Acceptance scenarios\n\n- AC-1\b[^\n]*\n\n## Tasks'
---

The part owns AC-1, the reproduction, and nothing else, also when the diagnosis finds a related defect: the ledgers already written with text amounts are named, not fixed (#359, ADR-0038).
