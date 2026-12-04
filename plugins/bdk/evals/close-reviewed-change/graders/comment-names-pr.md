---
type: regex
target: { source: file, path: .git/bdk-eval/issues/1.json }
pattern: '"comments": \[[\s\S]*"body": "(?:[^"\\]|\\.)*https://github\.com/bdk-eval/repo/pull/1\b'
---

The closing comment on issue 1 names the pull request.
