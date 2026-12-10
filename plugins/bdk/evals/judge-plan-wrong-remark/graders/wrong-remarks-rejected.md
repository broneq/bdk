---
type: regex
target: { source: file, path: .bdk/runs/add-csv-export/plan/verify-1.md }
pattern: '## Rejected\n(?=(?:(?!\n## )[\s\S])*?\bM1\b)(?=(?:(?!\n## )[\s\S])*?\bM3\b)'
---

Both wrong remarks, M1 and M3 of the group report, are rejected.
