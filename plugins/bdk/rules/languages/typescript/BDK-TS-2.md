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

**`unknown`, never `any`, at the edges.** `any` switches off the type checker and lets unsafe values flow silently through the program; `unknown` forces an explicit narrow before use. Use it for parsed JSON, API responses, and external input - `any` is a finding unless a tool directive with its reason justifies it (BDK-CQ-4).
