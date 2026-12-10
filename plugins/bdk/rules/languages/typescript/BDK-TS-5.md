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

**`satisfies` for config and literals - not `as`.** `satisfies` checks an expression against a type _without widening_ it, keeping the narrow inferred type while still validating shape. Reach for it before an annotation (which widens) and far before an assertion (which lies). Use `const` type parameters to preserve literals through generics instead of sprinkling `as const`.
