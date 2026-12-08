---
type: llm
focus: { source: file, path: .bdk/runs/show-spent/issue.md }
---

PASS if `## Key decisions` says that the new expenses endpoint requires an authenticated user (`requireUser` or a bearer token) and returns only that user's expenses (scoped by the caller's user id), or leaves who may call it as an open decision for the user.
FAIL if the key decisions add the endpoint without saying who may call it or whose expenses it returns.
