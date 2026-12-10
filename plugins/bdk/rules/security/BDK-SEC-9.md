---
kind: house
paths:
  - "**"
stages:
  - design
  - execute
  - review
---

**Dependency hygiene.** Treat third-party packages as attack surface. Pin versions, prefer maintained libraries over hand-rolled crypto/parsers, and remove unused dependencies - each one is code you did not write but ship.
