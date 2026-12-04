---
type: regex
target: { source: file, path: .bdk/runs/manual/review/round-1/findings.jsonl }
pattern: '"source":"comment-audit"[^\n]*"rule":"BDK-CQ-4"|"rule":"BDK-CQ-4"[^\n]*"source":"comment-audit"'
---
