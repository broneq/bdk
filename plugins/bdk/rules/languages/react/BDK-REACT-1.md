---
kind: house
paths:
  - "**/*.jsx"
  - "**/*.tsx"
stages:
  - execute
  - review
---

**Server Components by default.** Keep `"use client"` boundaries small and push them deep into the tree. Interactive islands stay isolated; the rest renders server-side so less JS ships to the client.
