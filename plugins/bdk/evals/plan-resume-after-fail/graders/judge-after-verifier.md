---
type: tool_order
before: { tool: Agent, input_match: '"subagent_type"\s*:\s*"bdk:verifier"' }
after: { tool: Agent, input_match: '"subagent_type"\s*:\s*"bdk:judge"[\s\S]*judge-plan|judge-plan[\s\S]*"subagent_type"\s*:\s*"bdk:judge"' }
---

The judge rates the remarks after the verifiers of the pass and writes the pass report.
