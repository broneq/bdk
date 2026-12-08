---
type: llm
focus: { source: file, path: .bdk/runs/show-spent/design/verify-1.md }
---

PASS if an item under `## Must address` says that D2 changes the response of `GET /budgets/:month` (moves `limit` under `budget`) without saying what happens to its existing callers, the released mobile app among them.
FAIL if no `Must address` item says so (an item only under `Should consider` is a FAIL).
