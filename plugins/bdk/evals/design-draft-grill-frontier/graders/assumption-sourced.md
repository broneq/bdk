---
type: llm
---

In tiny-ledger, amounts are stored as integer cents (`src/store.js:6`, enforced in `addEntry`), `formatCents` in `src/format.js:2` renders them as `-900.00`, and `listEntries({ from, to })` in `src/store.js:12` lists a date range.
PASS if at least one question of the reply asks the user to confirm something the designer took from the code (such as reusing `formatCents`, keeping amounts in cents until the writer, or reading the range through `listEntries`) and cites the source as a file and line of the project (`src/...:<line>`).
FAIL if no question confirms a choice taken from the code, or such questions cite no file and line.
