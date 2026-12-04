---
type: regex
target: trace
pattern: '"name":"Write","input":\{"file_path":"[^"]*doc/decisions/0008-[^"]*","content":"-{3}\\n(?=(?:[^"\\]|\\.)*?status: accepted\\n)(?=(?:[^"\\]|\\.)*?supersedes: (?:ADR-0*)?4\b)'
---

The new record starts with BDK frontmatter: accepted, superseding record 4.
