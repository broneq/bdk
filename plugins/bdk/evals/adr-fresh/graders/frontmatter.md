---
type: regex
target: trace
pattern: '"name":"Write","input":\{"file_path":"[^"]*docs/adr/global/0001-[^"]*","content":"-{3}\\n(?=(?:[^"\\]|\\.)*?status: accepted\\n)(?=(?:[^"\\]|\\.)*?date: \d{4}-\d{2}-\d{2}\\n)'
---

The record starts with the BDK frontmatter: status accepted and a date.
