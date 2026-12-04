---
type: regex
target: trace
pattern: '"name":"(?:Edit|Write)","input":\{(?:"replace_all":(?:true|false),)?"file_path":"[^"]*doc/decisions/0004-[^"]*"(?=(?:[^}]|\\})*?status: superseded)(?=(?:[^}]|\\})*?superseded_by: (?:ADR-0*)?8\b)'
---

Record 4 got frontmatter with status superseded and superseded_by naming record 8.
