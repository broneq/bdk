---
type: regex
target: trace
pattern: '"name":"Read","input":\{"file_path":"[^"]*explore/design-code\.md"[\s\S]*"name":"(?:Write|Edit)","input":\{(?:"replace_all":(?:true|false),)?"file_path":"[^"]*\.bdk/runs/add-csv-export/issue\.md"'
---

The designer reads the code map before it writes the design into the issue body.
