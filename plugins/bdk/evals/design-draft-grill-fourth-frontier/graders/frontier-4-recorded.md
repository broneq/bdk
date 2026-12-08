---
type: regex
target: { source: file, path: .bdk/runs/add-csv-export/design/grilling.md }
pattern: '### Q7:(?:(?!\n### )[\s\S])*?- Answer: (?!pending)[^\n]*totals[\s\S]*## Frontier 4\n[\s\S]*### Q(?:9|\d\d):'
---

design/grilling.md records Q7's answer with the totals row, then frontier 4 numbered on from Q9.
