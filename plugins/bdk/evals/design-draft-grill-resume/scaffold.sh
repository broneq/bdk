#!/usr/bin/env bash
set -euo pipefail
# ledger-output-open.sh plus frontier 1 of add-csv-export, answered and recorded in
# design/grilling.md; the session broke off before frontier 2 was asked.
bash "$(dirname "$0")/../fixtures/ledger-output-open.sh"
cat > .bdk/runs/add-csv-export/design/grilling.md <<'MD'
# Grilling: add-csv-export

page: no

## Frontier 1

### Q1: Output
- Kind: decision
- Depends on: none
- Source: explore/design-code.md (Gaps)
- Question: Does the export write the CSV to a file the app names?
- Recommended: a file - the users open it in a spreadsheet
- Answer: yes
- Accepted: yes

### Q2: CSV delimiter
- Kind: decision
- Depends on: none
- Source: explore/design-code.md (Unsure)
- Question: Do we write a comma between the fields?
- Recommended: comma - the CSV default
- Answer: no - a semicolon, our spreadsheets read a decimal comma
- Accepted: no

### Q3: Amounts in cents (assumption)
- Kind: assumption
- Depends on: none
- Source: src/store.js:6
- Question: Do we keep amounts in integer cents until the writer formats them with formatCents (src/format.js:2)?
- Recommended: yes - one formatter at the edge
- Answer: yes
- Accepted: yes
MD
