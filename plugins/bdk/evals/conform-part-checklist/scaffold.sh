#!/usr/bin/env bash
set -euo pipefail
bash "$(dirname "$0")/../fixtures/ledger-implemented.sh"
# Two violations in the uncommitted part, each fixable without changing behaviour.
node -e '
const fs = require("node:fs");
const edit = (file, before, after) => {
  const text = fs.readFileSync(file, "utf8");
  if (!text.includes(before)) throw new Error(`fixture changed: ${file}`);
  fs.writeFileSync(file, text.replace(before, after));
};
edit("src/csv.js", "export function toCsv(entries) {\n", "export function toCsv(entries) {\n  // Step 1: header\n");
edit("src/csv.js", "function formatCents(cents) {", "export function formatCents(cents) {");
'
# The checklist the plan wrote: every item open. 01.OWN-1 is broken by the code (quote() quotes only
# a comma or a quote), and fixing it changes the output; 01.OWN-2 reaches no file of the part.
cat > .bdk/runs/add-csv-export/checklist.md <<'MD'
# Checklist: add-csv-export

## Part 01

| Item | Kind | Check | Status | Evidence |
|---|---|---|---|---|
| 01.BDK-CQ-1 | rule | Naming: Descriptive identifiers; no abbreviations unless idiomatic for the language. | open |  |
| 01.BDK-CQ-4 | rule | Comments: Write no new comment; say it in the code. | open |  |
| 01.T-1 | plan | task 1: toCsv(entries) is exported from src/csv.js with the signature the task names | open |  |
| 01.T-2 | plan | task 2: formatCents(cents) is private to src/csv.js | open |  |
| 01.OWN-1 | own | A description that holds a line break is quoted, so the CSV keeps one line per entry | open |  |
| 01.OWN-2 | own | React components of the part keep their state local | open |  |

## Part 02

| Item | Kind | Check | Status | Evidence |
|---|---|---|---|---|
| 02.BDK-CQ-1 | rule | Naming: Descriptive identifiers; no abbreviations unless idiomatic for the language. | open |  |
MD
