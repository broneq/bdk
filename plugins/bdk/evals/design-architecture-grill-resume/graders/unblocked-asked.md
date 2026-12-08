---
type: regex
target: { source: file, path: .bdk/runs/add-csv-export/design/grilling.md }
flags: i
pattern: '## Frontier 2\n[\s\S]*### Q\d+:[^\n]*(?:exist|name|path)'
---

The answer to Q1 made the export write a file, which unblocks how the app names the file and what happens when it already exists: frontier 2 asks at least one of them.
