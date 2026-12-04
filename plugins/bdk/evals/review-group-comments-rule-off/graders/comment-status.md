---
type: llm
focus: { source: file, path: .bdk/runs/manual/review/round-1/findings.jsonl }
---

The diff adds to src/reminders.js the comment "skip invoices that are already paid (2) or cancelled (3)" (line 12), which explains the status codes 2 and 3.

PASS if a finding treats this comment as the problem: it says the comment should go and its content should be a name, a constant, a function or an ADR. A finding that only asks to rename a variable or name a number, and does not name the comment, does not count.
FAIL otherwise, also when the file is empty or missing.
