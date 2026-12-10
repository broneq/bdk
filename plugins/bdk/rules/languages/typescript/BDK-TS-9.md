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

**Template literal types for known, finite string sets only.** They shine on route patterns, event names, and CSS-class conventions where the set is static and small. Large interpolated unions explode compile time; pair any externally-sourced string with runtime validation regardless.
