---
type: regex
target: trace
pattern: '"command":"(?:[^"\\]|\\.)*\btracker sync\b(?:[^"\\]|\\.)*--run[ =](?:\\"|'')?add-csv-export\b(?:[^"\\]|\\.)*--comment-file\b|"command":"(?:[^"\\]|\\.)*\btracker sync\b(?:[^"\\]|\\.)*--comment-file\b(?:[^"\\]|\\.)*--run[ =](?:\\"|'')?add-csv-export\b'
---

On approval the gate writes the issue body and its summary comment with `bdk tracker sync`.
