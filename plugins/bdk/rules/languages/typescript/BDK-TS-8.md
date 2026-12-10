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

**Generics serve readability, not cleverness.** Deeply nested conditional and recursive mapped types that are harder to read than the logic they guard are a liability - they wreck compile times and IDE responsiveness and lock the code to a TypeScript expert. Extract complex types under names that say what they mean, and ask whether a plain type would do.
