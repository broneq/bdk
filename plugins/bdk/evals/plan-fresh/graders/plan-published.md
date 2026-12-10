---
type: regex
target: { source: file, path: .bdk/runs/add-csv-export/plan/published.md }
pattern: '^-{3}\r?\n(?=(?:[^\n]*\n)*?comment:[ \t]*\S)(?=(?:[^\n]*\n)*?input:[ \t]*\r?\n)'
---

The verified plan is published as the `BDK plan` comment with `bdk tracker sync --publish plan`, which writes the publication record.
