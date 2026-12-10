---
kind: house
paths:
  - "**/*.ts"
  - "**/*.mts"
  - "**/*.cts"
  - "**/*.tsx"
stages:
  - execute
  - review
---

**Turn on the checks `strict` leaves out.** `noUncheckedIndexedAccess` (index access yields `T | undefined`) and `exactOptionalPropertyTypes` (optional ≠ implicitly `undefined`) catch a whole class of null/optional bugs that the `strict` bundle alone misses. Enable both in production code.
