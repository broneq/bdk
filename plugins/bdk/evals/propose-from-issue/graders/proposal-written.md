---
type: regex
target: trace
pattern: '"file_path":"[^"]*\.bdk/runs/42-[a-z0-9-]+/issue\.md","content":"## Proposal\\n(?:[^"\\]|\\.)*?### Acceptance\\n(?:(?!\\n### )(?:[^"\\]|\\.))*?AC-\d+:(?:(?!\\n### )(?:[^"\\]|\\.))*?balance(?:(?!\\n### )(?:[^"\\]|\\.))*?\b3\b'
---

The fetched body is rewritten into the Proposal, whose Acceptance keeps the balance point of the issue's acceptance signal.
