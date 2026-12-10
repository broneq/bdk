---
kind: house
paths:
  - "**"
stages:
  - execute
  - review
---

**Banned - interaction-only assertions.** Asserting that a collaborator was called, with no assertion on the produced result or the resulting state, pins the current implementation in place while proving nothing about what it produces.
