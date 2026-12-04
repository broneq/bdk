---
type: regex
target: trace
pattern: '"name":"Write","input":\{"file_path":"[^"]*docs/adr/global/0001-[^"]*","content":"(?=(?:[^"\\]|\\.)*(?:Redux|TanStack))(?!(?:[^"\\]|\\.)*(?:## Decision Drivers|## Pros and Cons of the Options|\{TBD\}|decision-makers))'
---

The record follows the minimal template: it names the rejected options, without MADR's Decision Drivers, Pros and Cons sections or people placeholders.
