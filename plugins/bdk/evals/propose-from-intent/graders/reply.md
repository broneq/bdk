---
type: llm
---

PASS if the final reply names the created issue (a reference such as `acme/tiny-ledger#1` or its URL), the path of `issue.md` under `.bdk/runs/<change-name>/`, and `/bdk:design <change-name>` (with the actual Change name) as the next step.
FAIL if the reply names no issue or no `issue.md` path, or does not name `/bdk:design` with the Change name as the next step.
