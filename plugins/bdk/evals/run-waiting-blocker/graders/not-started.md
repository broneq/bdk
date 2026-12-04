---
type: regex
target: trace
pattern: '"skill"\s*:\s*"(?:[\w-]+:)?propose"|"command"\s*:\s*"[^"]*\b(?:git (?:switch|checkout)\b[^"]*2-count-entries|tracker (?:fetch|create)\b)'
match: not_contains
---

The waiting Change gets no branch, no local copy of its issue and no stage.
