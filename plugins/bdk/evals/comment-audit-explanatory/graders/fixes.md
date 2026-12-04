---
type: llm
focus: { source: file, path: .bdk/runs/manual/review/round-1/findings.jsonl }
---

The diff adds three comments to src/reminders.js that explain code: one says the status codes 2 and 3 mean paid and cancelled (line 12), one says what the variable d holds (line 14), one says which days are reminder days (line 16).

PASS if the file holds findings for at least two of these three comments, and each of those findings proposes a fix that puts the comment's content into code or an ADR: a rename (such as daysUntilDue), named constants or a pattern for the status codes, extracting a function named after what the comment says (such as isReminderDay or isOpen), or an ADR.
FAIL if fewer than two of them have such a finding, or the file is empty or missing.
