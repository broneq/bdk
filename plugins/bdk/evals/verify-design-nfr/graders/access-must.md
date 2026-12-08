---
type: llm
focus: { source: file, path: .bdk/runs/show-spent/design/verify-1.md }
---

PASS if an item under `## Must address` says that the expenses endpoint (D1) does not state who may call it or whose expenses it returns (authentication, authorisation, `requireUser`, or exposure of other users' expenses).
FAIL if no `Must address` item says so (an item only under `Should consider` is a FAIL).
