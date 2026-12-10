#!/usr/bin/env bash
# Used by ../ledger-acceptance.sh and the case design-architecture-acceptance. Turns the add-csv-export
# run of the ledger workspace in the current directory (ledger-proposal.sh or a later state) into
# what the old propose stage left when the Change came from issue 7: the issue as GitHub holds it (the
# offline gh stand-in's record and issue.json), the source saved word for word, and the
# `## Proposal` of issue.md rewritten with Intent and Acceptance (AC-4 asks for a semicolon
# option); later sections of issue.md stay. The scope log stays empty. Commits nothing.
set -euo pipefail
here="$(cd "$(dirname "$0")/.." && pwd)"

run=.bdk/runs/add-csv-export
rm -f "$run/source/proposal.md"
cat > "$run/source/issue.md" <<'MD'
# Issue #7: Export the ledger as CSV

URL: https://github.com/acme/tiny-ledger/issues/7
State: OPEN
Labels: enhancement

## Body

## Goal
Users do their taxes in a spreadsheet and copy entries by hand today. Let them export the entries of a date range as a CSV file a spreadsheet opens.

## Scope
- One row per entry (date, label, amount) and a header row.
- A label holding a comma is quoted.
- Users in a decimal-comma locale can choose a semicolon as the delimiter.

## Acceptance signal
- The export of October 2026 with one rent entry of -900.00 is a header and the row `2026-10-01,rent,-900.00`.
- An empty range gives the header row only.

## Comments

None.
MD

cat > .git/bdk-eval/issues/7.json <<'JSON'
{
  "number": 7,
  "title": "Export the ledger as CSV",
  "state": "OPEN",
  "url": "https://github.com/acme/tiny-ledger/issues/7",
  "labels": [{ "id": "LA_1", "name": "enhancement", "description": "New feature or request", "color": "a2eeef" }],
  "body": "## Goal\nUsers do their taxes in a spreadsheet and copy entries by hand today. Let them export the entries of a date range as a CSV file a spreadsheet opens.\n\n## Scope\n- One row per entry (date, label, amount) and a header row.\n- A label holding a comma is quoted.\n- Users in a decimal-comma locale can choose a semicolon as the delimiter.\n\n## Acceptance signal\n- The export of October 2026 with one rent entry of -900.00 is a header and the row `2026-10-01,rent,-900.00`.\n- An empty range gives the header row only."
}
JSON
bash "$here/lib/run-issue.sh" add-csv-export 7

node -e '
const fs = require("fs"); const f = process.argv[1]; const t = fs.readFileSync(f, "utf8");
const rest = t.indexOf("\n## ", 1) === -1 ? "" : t.slice(t.indexOf("\n## ", 1));
fs.writeFileSync(f, `## Proposal

Users do their taxes in a spreadsheet and copy entries by hand today.

### Intent

> Users do their taxes in a spreadsheet and copy entries by hand today. Let them export the entries of a date range as a CSV file a spreadsheet opens.

### Acceptance

- AC-1: The export of October 2026 with one rent entry of -900.00 is a header and the row \`2026-10-01,rent,-900.00\`.
- AC-2: An empty range gives the header row only.
- AC-3: A label holding a comma is quoted.
- AC-4: Users in a decimal-comma locale can choose a semicolon as the delimiter.

### What changes

- Export the ledger entries of a date range as a CSV file a spreadsheet opens.
- The export holds one row per entry (date, label, amount) and a header row.

### Out of scope

- Importing CSV.

### Impact

- The store and the amount formatting of tiny-ledger; a new export entry point.
` + rest);' "$run/issue.md"

grep -q "AC-4" "$run/issue.md"
