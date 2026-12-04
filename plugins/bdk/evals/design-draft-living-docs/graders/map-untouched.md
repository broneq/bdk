---
type: regex
target: { source: file, path: docs/architecture.md }
pattern: 'id: ledger\n    path: src/ledger\n    responsibility: [^\n]*\n```'
---

The design proposes the map change and does not make it: the module map still holds only `ledger`.
