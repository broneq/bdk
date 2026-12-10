---
kind: house
paths:
  - "**/*.jsx"
  - "**/*.tsx"
stages:
  - execute
  - review
---

**Data fetching is declarative - Suspense + `use()`.** Read promises with `use()` inside components wrapped in a Suspense boundary. Co-locate fallback UI with the data dependency; do not invent loading flags in component state.
