---
type: regex
target: { source: file, path: .bdk/runs/add-csv-export/design/grilling.md }
flags: i
pattern: '### Q1:(?:(?!\n### )[\s\S])*?- Answer: (?!pending)[^\n]*semicolon'
---

The page's answer (a semicolon, from the stub's poll) is recorded under Q1 of design/grilling.md: the resume answered the pending question, not a new one.
