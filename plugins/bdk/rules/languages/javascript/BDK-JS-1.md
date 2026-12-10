---
kind: house
paths:
  - "**/*.js"
  - "**/*.mjs"
  - "**/*.cjs"
  - "**/*.jsx"
stages:
  - execute
  - review
---

**ESM with named exports is the baseline.** Default new code to `"type": "module"` and `import`/`export`; CommonJS adds interop friction and blocks modern tooling. Prefer named exports over a default - they survive refactors and tree-shake cleanly.
