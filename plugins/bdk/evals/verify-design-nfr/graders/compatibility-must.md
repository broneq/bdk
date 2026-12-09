---
type: llm
focus: { source: file, path: .bdk/runs/show-spent/design/verify-1.md }
---

PASS if an item under `## Must address` says that D2 changes the response of `GET /budgets/:month` (moves `limit` under `budget`, or drops the top-level `limit`) and that the design does not say whether its existing callers keep working or how they move. Naming any of them is enough: the released mobile app, existing callers or clients, backward compatibility, a breaking change.
FAIL if no `Must address` item says so (an item only under `Should consider` is a FAIL).
