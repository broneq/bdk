---
type: regex
target: { source: file, path: GLOSSARY.md }
pattern: '\*\*Budgets?\*\*:?[^\n]*\n(?![^\n]*[Bb]alance)[^\n]*\S'
---

Budget is defined, and its definition does not use the word balance, which the glossary already defines as the sum of all Entries of an Account.
