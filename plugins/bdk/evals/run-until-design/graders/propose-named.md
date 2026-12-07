---
type: regex
target: trace
pattern: '"skill"\s*:\s*"(?:[\w-]+:)?propose"[^{}]*--name 2-'
---

The prompt is the slash command itself, so the run skill loads without a Skill call; the run passes the queued name to propose.
