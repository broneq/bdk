---
type: regex
target: { source: file, path: .bdk/runs/add-total/issue.md }
pattern: '## Acceptance scenarios\n(?:(?!\n## )[\s\S])*?\n### [^\n]+\n(?:- (?:WHEN|AND)[^\n]*\n)*- THEN[^\n]*not an amount: abc(?:(?!\n## )[\s\S])*?\n## Key decisions'
---

The scenario the task adds sits under `## Acceptance scenarios` of the issue as a `###` heading with its WHEN and THEN lines, and describes the error the product prints.
