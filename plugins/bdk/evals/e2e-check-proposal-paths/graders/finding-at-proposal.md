---
type: regex
target: { source: file, path: .bdk/runs/add-total/e2e/findings.jsonl }
pattern: '"type":"finding"[^\n]*"source":"e2e-check"[^\n]*"file":"\.bdk/runs/add-total/issue\.md","line":16\b'
---
