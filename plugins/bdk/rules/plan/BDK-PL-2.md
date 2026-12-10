---
kind: house
paths:
  - "**"
stages:
  - plan
---

**No placeholders in executable fields.** Commands, file paths, test names and code in a plan are written out in full. A `<TBD>`, `...` or "similar to above" in a field an agent executes becomes a guess at run time.
