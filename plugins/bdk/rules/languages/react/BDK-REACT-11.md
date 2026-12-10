---
kind: house
paths:
  - "**/*.jsx"
  - "**/*.tsx"
stages:
  - execute
  - review
---

**Component size measured in responsibilities, not lines.** Split when a component juggles distinct concerns (fetching + form + layout + animation) or when it resists a clean name. Premature extraction harms colocation; a long component with one clear job is healthier than five tightly-coupled fragments.
