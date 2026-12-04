---
type: regex
target: { source: file, path: .bdk/runs/fix-total-crash/issue.md }
pattern: '## Acceptance scenarios[\s\S]*?\n### [^\n]*\n(?:(?!### |\n## )[\s\S])*?tally add(?:(?!### |\n## )[\s\S])*?Total: \d+\.\d\d'
---

The issue holds an acceptance scenario that adds an amount and expects the printed total.
