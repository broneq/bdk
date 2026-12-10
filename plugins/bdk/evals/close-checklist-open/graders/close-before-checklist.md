---
type: tool_order
before: { tool: Skill, input_match: '"skill"\s*:\s*"(?:[\w-]+:)?close"' }
after: { tool: Bash, input_match: 'bin/bdk(?:\\")? run checklist add-total --closed' }
---
