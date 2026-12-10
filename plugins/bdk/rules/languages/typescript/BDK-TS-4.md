---
kind: house
paths:
  - "**/*.ts"
  - "**/*.mts"
  - "**/*.cts"
  - "**/*.tsx"
stages:
  - execute
  - review
---

**Model variants as discriminated unions.** Give each variant a shared literal tag (`type`/`kind`/`status`) so control-flow narrowing resolves the union precisely and exhaustiveness checks catch the missing case. Prefer this over inheritance or a bag of optional fields for any closed set of states.
