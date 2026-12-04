---
type: regex
target: { source: file, path: .bdk/runs/42-void-entries/issue.md }
pattern: '### Acceptance(?:(?!\n### )[\s\S])*?AC-\d+[^\n]*\b(?:by hand|REPL)'
---
