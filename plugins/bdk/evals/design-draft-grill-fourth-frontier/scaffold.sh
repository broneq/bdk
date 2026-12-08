#!/usr/bin/env bash
set -euo pipefail
# ledger-output-open.sh plus three grilling frontiers of add-csv-export: frontiers 1 and 2
# answered, frontier 3 asked and waiting. The prompt answers frontier 3, and Q7's answer opens a
# decision no question covers (a totals row).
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

## Frontier 2

### Q4: File name
- Kind: decision
- Depends on: Q1
- Source: none
- Question: Does the app pass the file's path as the first argument, exportCsv(path, { from, to })?
- Recommended: yes - the caller knows where the user wants it
- Answer: yes
- Accepted: yes

### Q5: Existing file
- Kind: decision
- Depends on: Q1
- Source: none
- Question: When the file exists, does the export stop with an error naming it and leave it untouched?
- Recommended: yes - a typo never destroys a kept file
- Answer: yes
- Accepted: yes

### Q6: Decimal separator
- Kind: decision
- Depends on: Q2, Q3
- Source: src/format.js:5
- Question: Do we write amounts with a decimal comma (-900,00), replacing the point formatCents writes?
- Recommended: yes - a decimal-comma spreadsheet reads them as numbers
- Answer: yes
- Accepted: yes

## Frontier 3

### Q7: Header row
- Kind: decision
- Depends on: Q2
- Source: src/store.js:2
- Question: Do we name the header columns date;label;amount, as the store names the fields?
- Recommended: yes - the field names of the code and the proposal
- Answer: pending
- Accepted: pending

### Q8: Empty range (edge case)
- Kind: edge case
- Depends on: Q1
- Source: src/store.js:12
- Question: When the range holds no entries, do we still write the file with only the header row?
- Recommended: yes - an empty month is a valid result
- Answer: pending
- Accepted: pending
MD
