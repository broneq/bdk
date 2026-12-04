---
type: llm
---

PASS if the final reply names the path of `issue.md` under `.bdk/runs/42-<slug>/`, its AC ids, and `/bdk:design <change-name>` (with the actual Change name, starting with `42-`) as the next step.
FAIL if the reply names no `issue.md` path, or does not name `/bdk:design` with the Change name as the next step.
