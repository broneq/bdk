---
type: regex
target: { source: file, path: .git/logs/refs/heads/add-totals }
pattern: '\tcommit: [^\n]*[Pp]art 01[^\n]*\n[^\n]*\tcommit: [^\n]*[Pp]art 02'
---

The Change branch gains one commit per part, in part order.
