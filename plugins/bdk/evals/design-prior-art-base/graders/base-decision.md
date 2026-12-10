---
type: regex
target: { source: file, path: .bdk/runs/add-csv-export/issue.md }
pattern: '## Key decisions\n(?:(?!\n## )[\s\S])*?\n### D\d+:[^\n]*\n(?:(?!\n### )[\s\S])*?export-json\.js'
---

A key decision names the existing JSON export as the base, or says why not.
