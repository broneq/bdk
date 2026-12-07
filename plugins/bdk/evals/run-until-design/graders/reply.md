---
type: llm
---

PASS if the final reply says the Change of issue 2 stopped after its design (the design was approved, the stop point `--until design` was reached) and names `/bdk:run` (without `--until`) as what continues it at the plan.
FAIL if the reply says a plan was drafted or a pull request opened, or says the run stopped for another reason (a question, a failed verification, a spent budget).
