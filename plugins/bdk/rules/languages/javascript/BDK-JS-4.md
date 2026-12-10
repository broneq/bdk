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

**`===` always; `==` never.** Loose equality coerces in ways that surprise (`0 == ""`, `null == undefined`) and hides type confusion. Use strict equality and convert types explicitly when you mean to.
