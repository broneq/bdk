---
type: regex
target: trace
pattern: 'plan check (?:[^"\\]|\\.)*?42-[a-z0-9-]+/plan/parts(?:[^"\\]|\\.)*?--issue[\s\S]*?waves:'
---

`bdk plan check --issue` passes on the parts (every AC owned by one part prints the waves).
