---
type: regex
target: trace
pattern: '"command":"(?:[^"\\]|\\.)*\btracker sync\b[\s\S]*"file_path":"[^"]*add-csv-export/design/gate\.md"'
---

The gate file is written after the sync, so a failed sync leaves the gate to ask again.
