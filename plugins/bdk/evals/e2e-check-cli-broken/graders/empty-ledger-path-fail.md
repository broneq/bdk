---
type: regex
target: { source: file, path: .bdk/runs/add-total/e2e/verdict.md }
flags: im
pattern: '^- fail: [^\n]*(empty|nothing|no-ledger|fresh|first|before)[^\n]*issue\.md:(3|7|11|15)\b'
---
