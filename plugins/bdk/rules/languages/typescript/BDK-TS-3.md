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

**Annotate the boundaries; infer the interior.** Declare parameter and return types on exported functions, public class members, and module APIs - they are the contract. Let inference handle local variables and implementation detail, where annotations are just noise that drifts.
