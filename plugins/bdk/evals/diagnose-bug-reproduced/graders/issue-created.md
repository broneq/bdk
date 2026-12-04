---
type: regex
target: { source: file, path: .git/bdk-eval/issues/1.json }
pattern: '"body": "## Proposal'
---

The report was not an issue, so the block created one through `bdk tracker create`, its body the fix Change's spec.
