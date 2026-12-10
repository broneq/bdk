---
kind: house
paths:
  - "**"
stages:
  - design
  - execute
  - review
---

**Least privilege.** Grant the narrowest scope that works - DB roles, API tokens, file permissions, IAM policies. Default-deny; widen only with justification. A component compromised with narrow privilege does bounded damage.
