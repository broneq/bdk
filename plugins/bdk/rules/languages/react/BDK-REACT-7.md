---
kind: house
paths:
  - "**/*.jsx"
  - "**/*.tsx"
stages:
  - execute
  - review
---

**Semantic HTML first; ARIA only as repair.** Use `<button>`, `<nav>`, `<header>`, `<form>` and their native semantics before adding `role` / `aria-*`. ARIA enhances elements whose native semantics fall short - it does not substitute for them.
