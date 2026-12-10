---
kind: house
paths:
  - "**/*.jsx"
  - "**/*.tsx"
stages:
  - execute
  - review
---

**Cap cohesive props around five; flag boolean explosion.** Multiple booleans (`isLoading`, `isError`, `isDisabled`, `isRounded`) encode an exponential state space - collapse to a variant discriminant (`status: 'idle' | 'loading' | 'error'`). Beyond five props, prefer composition (`children`, slots) or a single config object over more positional flags.
