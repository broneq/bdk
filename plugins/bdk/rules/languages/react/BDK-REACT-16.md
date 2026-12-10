---
kind: house
paths:
  - "**/*.jsx"
  - "**/*.tsx"
stages:
  - execute
  - review
---

**Server Action errors: return for recoverable, throw for fatal.** Returning an error object from an action keeps optimistic UI and form state intact; throwing triggers rollback and the nearest ErrorBoundary. The choice is UX, not style - pick deliberately.
