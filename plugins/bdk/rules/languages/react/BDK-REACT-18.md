---
kind: house
paths:
  - "**/*.jsx"
  - "**/*.tsx"
stages:
  - execute
  - review
---

**`<ViewTransition>` is an enhancement, not a routing primitive.** Reach for it only when morphing shared elements adds perceived polish (gallery, dashboard tab swap). Wrapping every route transition adds animation cost and complexity without UX gain.
