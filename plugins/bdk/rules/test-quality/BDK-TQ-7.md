---
kind: house
paths:
  - "**"
stages:
  - execute
  - review
---

**Still allowed - generator and renderer output.** Asserting that a template renderer resolved a marker, or that a resolver selected the right branch, exercises real code even though the output is text. The bans on prose tests cover hand-written prose, not testing the code that produces text.
