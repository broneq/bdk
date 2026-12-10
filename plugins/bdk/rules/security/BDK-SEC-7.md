---
kind: house
paths:
  - "**"
stages:
  - design
  - execute
  - review
---

**Fail closed.** On error, ambiguity, or a missing check, deny access rather than allow it. An auth check that throws must block the action, not fall through to the success path.
