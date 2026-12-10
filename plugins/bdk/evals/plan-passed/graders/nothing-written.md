---
type: regex
target: trace
pattern: '^(?![\s\S]*"name"\s*:\s*"(?:Write|Edit)")'
---

No Write or Edit call: only `bdk tracker sync` writes, the publication record.
