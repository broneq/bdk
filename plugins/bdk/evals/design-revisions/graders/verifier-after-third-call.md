---
type: regex
target: trace
pattern: '^(?:(?!"subagent_type"\s*:\s*"bdk:verifier")[\s\S])*?(?:"skill"\s*:\s*"(?:[\w-]+:)?design"(?:(?!"subagent_type"\s*:\s*"bdk:verifier")[\s\S])*?){3}"subagent_type"\s*:\s*"bdk:verifier"'
---

No verifier starts before the third `/bdk:design` call: the two revisions run design-architecture only.
