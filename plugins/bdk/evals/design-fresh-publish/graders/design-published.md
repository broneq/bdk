---
type: regex
target: trace
pattern: '"command":"(?:[^"\\]|\\.)*\btracker sync\b(?:[^"\\]|\\.)*--run[ =](?:\\"|'')?add-csv-export\b(?:[^"\\]|\\.)*--publish[ =]design\b|"command":"(?:[^"\\]|\\.)*\btracker sync\b(?:[^"\\]|\\.)*--publish[ =]design\b(?:[^"\\]|\\.)*--run[ =](?:\\"|'')?add-csv-export\b'
---

The verified design is published as the `BDK design` comment with `bdk tracker sync --publish design`.
