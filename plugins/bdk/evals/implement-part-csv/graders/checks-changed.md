---
type: regex
target: { source: file, path: .bdk/runs/add-csv-export/checks/01.json }
pattern: '"at"\s*:\s*"part"\s*,\s*"changed"\s*:\s*null\s*,\s*"scope"\s*:\s*\[[^\]]*"src/csv\.js"'
---

The part check ran at the part point on the files the part changed, named with `--scope`, never `--changed HEAD`, which would take in the files of parts built beside it (#552).
