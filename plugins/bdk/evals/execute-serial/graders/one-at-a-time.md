---
type: tool_order
before: { tool: Agent, input_match: 'conform-part with the arguments: add-totals 01 --run-dir' }
after: { tool: Agent, input_match: 'implement-part with the arguments: add-totals 02 --run-dir' }
---

With execution.parallel false, part 01 is conformed before part 02's implementer starts.
