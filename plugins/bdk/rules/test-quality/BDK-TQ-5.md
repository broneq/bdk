---
kind: house
paths:
  - "**"
stages:
  - execute
  - review
---

**Banned - type-declaration mirrors.** Asserting a value's type where the signature already declares it duplicates the type checker and fails only where the type checker would have failed first.
