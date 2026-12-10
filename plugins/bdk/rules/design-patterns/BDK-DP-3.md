---
kind: house
paths:
  - "**"
stages:
  - execute
  - review
---

**Observer / Event.** Decouple producers from consumers when the producer should not know about its subscribers. Prefer over direct method calls when the subscriber set changes at runtime.
