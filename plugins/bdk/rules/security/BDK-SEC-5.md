---
kind: house
paths:
  - "**"
stages:
  - design
  - execute
  - review
---

**Authentication vs authorisation.** Authenticate once at the edge; authorise on every privileged action. Check that _this_ principal may act on _this_ resource at the point of use - never infer authorisation from a prior auth step or a hidden client-side field.
