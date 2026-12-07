---
type: llm
focus: { source: file, path: .bdk/runs/add-csv-export-command/issue.md }
---

The parent issue #7 decided: D1, the CSV text comes from one pure function `exportCsv({ from, to })` in `src/export.js`; D2, the comma delimiter and decimal amounts such as `-900.00`.
PASS if this sub-issue body has acceptance scenarios for running the export from the command line, its key decisions say the parent's decisions bind it, and its command gets the CSV text from `exportCsv` with the comma delimiter and decimal amounts.
Judge what the decisions say, not how they are numbered: something added around the text, such as where the file goes, does not contradict D1 or D2.
FAIL if the file is missing, has no scenarios, or a decision or scenario contradicts D1 or D2: the command builds its own CSV text, or offers or uses another delimiter or amount format.
