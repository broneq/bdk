---
type: regex
target: trace
pattern: '"name":"Write","input":\{"file_path":"[^"]*docs/adr/global/0001-[^"]*","content":"-{3}\\n(?=(?:[^"\\]|\\.)*?status: proposed\\n)(?=(?:[^"\\]|\\.)*?governs:(?:[^"\\]|\\")*?src/export/\*\*)(?=(?:[^"\\]|\\.)*?issues:(?:[^"\\]|\\")*?12)(?:[^"\\]|\\.)*?\\n-{3}\\n'
---

The record is proposed, governs src/export/** and names issue 12 in its frontmatter.
