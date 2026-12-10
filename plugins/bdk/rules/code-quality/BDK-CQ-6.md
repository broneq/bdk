---
kind: house
paths:
  - "**"
stages:
  - execute
  - review
---

**Error handling.** Validate at system boundaries (user input, external APIs). Trust internal calls and framework guarantees. No defensive try/except around code that can't fail.
