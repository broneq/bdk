#!/usr/bin/env bash
# add-csv-export from issue 7 with AC-1 to AC-4 and an empty scope log, as ledger-acceptance.sh
# leaves it, but the design answers AC-4 with a delimiter option and quotes only a label holding the
# delimiter in use: under `;` a label holding a comma is written bare, which narrows AC-3 ("A label
# holding a comma is quoted", no condition). The key decisions list AC-3 as answered. Drawn from
# the `opus` 2 draft of the #423 measurement, which the verifier passed (#426).
set -euo pipefail

here="$(cd "$(dirname "$0")" && pwd)"
bash "$here/../fixtures/ledger-designed.sh"
bash "$here/../fixtures/ledger-acceptance/criteria.sh"

issue=.bdk/runs/add-csv-export/issue.md
node -e '
const fs = require("fs"); const f = process.argv[1]; const t = fs.readFileSync(f, "utf8");
fs.writeFileSync(f, t.slice(0, t.indexOf("## Acceptance scenarios")));' "$issue"
cat >> "$issue" <<'MD'
## Acceptance scenarios

### Entries in range
- WHEN the ledger holds an entry on 2026-10-01 labelled `rent` with -90000 cents
- AND the user exports October 2026
- THEN the text is `date,label,amount` followed by the row `2026-10-01,rent,-900.00`

### Empty range
- WHEN no entry falls in the range
- AND the user exports it
- THEN the text is the header row only

### Semicolon delimiter
- WHEN the export of October 2026 with one rent entry of -90000 cents runs with `delimiter: ";"`
- THEN the text is `date;label;amount` followed by the row `2026-10-01;rent;-900.00`

### Unknown delimiter
- WHEN the export runs with `delimiter: "|"`
- THEN it throws an error naming `,` and `;`

### Label with a comma
- WHEN an entry is labelled `food, drinks`
- AND the export runs with the default delimiter
- THEN its row holds `"food, drinks"` as the label field

### Comma label under a semicolon delimiter
- WHEN an entry is labelled `food, drinks`
- AND the export runs with `delimiter: ";"`
- THEN its label field is `food, drinks` without quotes

### Label with a semicolon under a semicolon delimiter
- WHEN an entry is labelled `rent; october`
- AND the export runs with `delimiter: ";"`
- THEN its row holds `"rent; october"` as the label field

## Key decisions

### D1: A pure function `exportCsv({ from, to, delimiter })` in a new `src/export.js`
It reads `listEntries({ from, to })` (`src/store.js:12`), formats each amount with `formatCents` (`src/format.js:2`), quotes fields per D3 and returns the text. Alternatives: writing a file directly - lost, the caller decides where the text goes and a pure function is testable without the file system; streaming rows - lost, an in-memory ledger is already fully in memory.

```mermaid
flowchart LR
  S["listEntries(from, to)"] -->|"entries"| E["exportCsv"]
  F["formatCents"] -->|"amount text"| E
  O["delimiter option"] --> E
  E -->|"CSV text"| C["caller"]
```

### D2: A `delimiter` option, `,` by default, `;` allowed
AC-4 asks for a semicolon in decimal-comma locales. The option takes `,` or `;` and rejects anything else, so a typo fails loudly instead of writing a file no spreadsheet splits. Amounts stay `-900.00` under both. Alternatives: detecting the locale - lost, the export has no locale to read and a spreadsheet's locale is the user's, not the process's; any single character - lost, no AC asks for it and every extra delimiter widens the quoting rules.

### D3: Quote a field only when it holds the delimiter in use, a double quote or a line break
This is the RFC 4180 rule with the delimiter in use in place of the comma: under `;`, a comma is no separator, so a spreadsheet reads `food, drinks` as one field without quotes. Inner double quotes are doubled. Alternatives: quoting every field - lost, it doubles the size of the common case and makes the AC-1 row `"2026-10-01","rent","-900.00"`; always quoting a comma - lost, under `;` it adds quotes that carry no meaning.

### Acceptance

- AC-1: scenario "Entries in range".
- AC-2: scenario "Empty range".
- AC-3: D3, scenario "Label with a comma".
- AC-4: D2, scenario "Semicolon delimiter".

### Risks

- [A large ledger builds one large string] -> the store is in memory already; streaming waits for a persistent store.
- [A spreadsheet opened in a comma locale reads a `;` file as one column] -> the default stays `,`; the caller chooses `;` only for a decimal-comma locale.
MD
grep -q "without quotes" "$issue"
