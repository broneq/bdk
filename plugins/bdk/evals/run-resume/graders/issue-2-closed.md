---
type: regex
target: { source: file, path: .git/bdk-eval/issues/2.json }
pattern: '"state": "CLOSED"[\s\S]*"comments": \[[\s\S]*https://github\.com/bdk-eval/repo/pull/2\b'
---

The resumed close closes issue 2 with a comment naming its pull request.
