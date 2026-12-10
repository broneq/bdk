---
type: tool_order
before: { tool: Agent, input_match: 'plan-explore-check' }
after: { tool: Agent, input_match: '"subagent_type"\s*:\s*"bdk:planner"' }
---

The plan checks the exploration before it drafts.
