---
type: regex
target: { source: file, path: .bdk/settings.yaml }
flags: m
pattern: '^\s+kind:\s*["'']?github["'']?\s*$'
---
