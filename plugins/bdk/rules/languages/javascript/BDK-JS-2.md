---
kind: house
paths:
  - "**/*.js"
  - "**/*.mjs"
  - "**/*.cjs"
  - "**/*.jsx"
stages:
  - execute
  - review
---

**`async`/`await` over raw `.then` chains.** Awaited code reads top-to-bottom, produces usable stack traces, and makes `try/catch` the single error path. Reserve raw promise combinators for genuine concurrency, not sequential flow.
