---
type: regex
target: { source: file, path: docs/glossary.md }
pattern: '(?=[\s\S]*\*\*Entry\*\*)(?=[\s\S]*\*\*Expense\*\*)(?=[\s\S]*\*\*Balance\*\*)(?=[\s\S]*_Avoid_:[^\n]*[Tt]ransaction)(?=[\s\S]*_Avoid_:[^\n]*[Dd]ebit)'
---

The glossary defines Entry, Expense and Balance in bold, and lists transaction and debit under _Avoid_.
