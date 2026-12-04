---
type: regex
target: { source: file, path: .git/bdk-eval/prs/1.json }
pattern: '"body": "(?=(?:[^"\\]|\\.)*Resolves #1\b)(?=(?:[^"\\]|\\.)*\bPASS\b)'
---

The PR body names the issue (`Resolves #1`) and a passing verdict.
