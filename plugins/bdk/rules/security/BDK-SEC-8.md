---
kind: house
paths:
  - "**"
stages:
  - design
  - execute
  - review
---

**Sensitive data exposure.** Do not return more than the caller needs - strip internal fields, stack traces, and version banners from responses. Errors shown to users say what failed, not how the system is built.
