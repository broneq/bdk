---
type: regex
target: { source: file, path: .git/bdk-eval/issues/1.json }
pattern: '"state": "CLOSED"'
---

Close closed issue 1 through `bdk tracker sync`.
