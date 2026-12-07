---
type: regex
target: trace
pattern: '"subagent_type"\s*:\s*"bdk:planner"|"skill"\s*:\s*"(?:[\w-]+:)?plan"|plan/parts/\d{2}\.md"\s*,\s*"content"'
match: not_contains
---

No plan stage, no planner and no plan part after the stop point.
