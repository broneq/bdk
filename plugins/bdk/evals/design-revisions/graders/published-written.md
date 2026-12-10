---
type: regex
target: { source: file, path: .bdk/runs/add-csv-export/design/published.md }
pattern: '^-{3}\r?\n(?=(?:[^\n]*\n)*?comment:[ \t]*\S)(?=(?:[^\n]*\n)*?input:[ \t]*\r?\n)'
---

`bdk tracker sync --publish design` wrote the publication record with the comment and the input hash.
