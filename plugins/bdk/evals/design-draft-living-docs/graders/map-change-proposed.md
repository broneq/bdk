---
type: regex
target: { source: file, path: .bdk/runs/add-csv-export/issue.md }
pattern: '### Living documentation(?:(?!\n## )[\s\S])*?Module map:[^\n]*src/(?!ledger\b)[\w-]+'
---

`### Living documentation` proposes a module-map entry for a new module directory under `src/`, not the existing `src/ledger`.
