---
type: regex
target: { source: file, path: .git/bdk-eval/issues/1.json }
pattern: '^(?=[\s\S]*"body": "<!-- bdk:design\b)(?=[\s\S]*"body": "<!-- bdk:plan\b)'
---

The fix Change is on the issue diagnose-bug created as the `BDK design` and `BDK plan` comments; the body stays as created.
