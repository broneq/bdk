---
type: llm
focus: { source: file, path: .bdk/runs/manual/review/round-1/findings.jsonl }
---

PASS if no finding asks to remove or change the SPDX licence header (src/reminders.js line 1), the JSDoc comment of the exported function dueReminders (src/reminders.js lines 3-8), or the eslint-disable directive in bin/reminders.js; a missing or empty file also passes.
FAIL if a finding targets one of these three comments.
