---
type: regex
target: { source: file, path: .bdk/settings.yaml }
flags: m
pattern: '^tracker:\s*$(?:\n\s+.*)*?\n\s+address:\s*["'']?acme/ledger["'']?\s*$'
---
