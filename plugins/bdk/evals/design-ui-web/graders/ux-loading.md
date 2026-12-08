---
type: regex
target: { source: file, path: .bdk/runs/add-reset/issue.md }
flags: i
pattern: '## User experience(?:(?!\n## )[\s\S])*?Loading'
---

The home page's screen in `## User experience` names its loading state (described, or none with a reason).
