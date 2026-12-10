---
type: regex
target: { source: file, path: .bdk/runs/add-csv-export/plan/fixed-1.md }
pattern: '(?=[\s\S]*- M1: [^\n]*part 01)(?=[\s\S]*- M4: [^\n]*part 02)'
---

plan-draft names the places it changed for each fixed item, so the recheck reads only them.
