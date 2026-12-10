---
type: regex
target: { source: file, path: .bdk/runs/fix-total-crash/plan/published.md }
pattern: '^-{3}\r?\n(?=(?:[^\n]*\n)*?comment:[ \t]*\S)(?=(?:[^\n]*\n)*?input:[ \t]*\r?\n)'
---

After the diagnosis the fix Change is published with `bdk tracker sync --publish plan`, which writes the publication record that carries it to execute.
