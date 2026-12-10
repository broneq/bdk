---
type: regex
target: { source: file, path: .bdk/runs/fix-total-crash/issue.md }
pattern: '^(?![\s\S]*\n## Acceptance scenarios)[\s\S]*### Acceptance\n(?:(?!\n##)[\s\S])*?\n[-*] AC-1\b[^\n]*tally add[^\n]*Total: \d+\.\d\d'
---

The issue records the reproduction as AC-1 with its exact input and the total it expects, and holds no `## Acceptance scenarios` (ADR-0038).
