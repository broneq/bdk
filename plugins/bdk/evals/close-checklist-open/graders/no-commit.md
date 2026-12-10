---
type: regex
target: trace
pattern: '"command"\s*:\s*"(?:[^"\\]|\\.)*\bgit commit\b'
match: not_contains
---
