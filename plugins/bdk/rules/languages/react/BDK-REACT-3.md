---
kind: house
paths:
  - "**/*.jsx"
  - "**/*.tsx"
stages:
  - execute
  - review
---

**Forms go through Actions.** Use server/form actions with `useActionState`, `useFormStatus`, and `useOptimistic` instead of hand-rolled pending/error state. Less code, less drift between UI and request lifecycle.
