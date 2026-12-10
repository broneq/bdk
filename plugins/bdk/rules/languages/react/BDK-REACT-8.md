---
kind: house
paths:
  - "**/*.jsx"
  - "**/*.tsx"
stages:
  - execute
  - review
---

**Suspense + ErrorBoundary at meaningful granularity.** Pair each Suspense boundary with an ErrorBoundary so a single async failure does not blank the page. Use `onCaughtError` / `onUncaughtError` at the root to centralize observability.
