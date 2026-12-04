---
type: regex
target: { source: file, path: .git/bdk-eval/issues/1.json }
pattern: '"body": "## Proposal(?:[^"\\]|\\.)*## Acceptance scenarios[\s\S]*"comments": \[\s*\{'
---

The fix gate put the approved spec on the issue diagnose-bug created, with a gate comment.
