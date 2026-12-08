---
type: regex
target: { source: file, path: .bdk/runs/add-reset/issue.md }
flags: i
pattern: '## Acceptance scenarios(?:(?!\n## )[\s\S])*?WHEN[^\n]*Reset[\s\S]*?THEN[^\n]*Count: 0'
---

A scenario covers the success state: after a reset the page shows `Count: 0`.
