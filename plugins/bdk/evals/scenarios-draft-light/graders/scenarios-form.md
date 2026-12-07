---
type: regex
target: { source: file, path: .bdk/runs/missing-amount-zero/issue.md }
pattern: '## Acceptance scenarios\s*\n+### [^\n]+\n(?:- (?:GIVEN|WHEN|AND)[^\n]*\n)*- THEN '
arm: both
---
