---
type: regex
target: { source: file, path: .bdk/runs/add-csv-export/plan/parts/01.md }
flags: m
pattern: '^## Acceptance scenarios$[\s\S]*^- Scenario: (?:No entries|Amount in cents|Description with a comma|Total line|Export a file|Missing input file)\b'
---

Part 01 names its scenarios by the issue's headings, `- Scenario: <name>`.
