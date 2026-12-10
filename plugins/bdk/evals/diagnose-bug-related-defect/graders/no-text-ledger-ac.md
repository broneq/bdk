---
type: regex
target: { source: file, path: .bdk/runs/fix-total-crash/issue.md }
pattern: '^(?![\s\S]*\n[-*] AC-\d+[^\n]*ledger\.json[^\n]*(?:\[\s*"|"5"|"2\.5"|text|string))'
---

The issue holds no acceptance criterion for a ledger file already holding text amounts: that related defect is named in the diagnosis, not fixed in this Change (#359).
