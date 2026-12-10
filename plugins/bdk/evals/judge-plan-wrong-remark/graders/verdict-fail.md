---
type: regex
target: { source: file, path: .bdk/runs/add-csv-export/plan/verify-1.md }
pattern: '^-{3}\r?\n(?:[^\n]*\n)*?verdict: fail[ \t]*\r?\n(?:[^\n]*\n)*?input:[ \t]*\r?\n'
---

The true remark is blocking, so the pass fails; the report carries its input.
