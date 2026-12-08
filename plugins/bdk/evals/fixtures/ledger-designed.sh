#!/usr/bin/env bash
# Shared fixture: ledger-explored.sh plus a sound design of add-csv-export, as design-architecture leaves
# it: the acceptance scenarios and key decisions added to the run's issue.md (not synced yet).
# Verifier cases start here.
set -euo pipefail

here="$(cd "$(dirname "$0")" && pwd)"
bash "$here/ledger-explored.sh"

cat >> .bdk/runs/add-csv-export/issue.md <<'MD'

## Acceptance scenarios

### Entries in range
- WHEN the ledger holds an entry on 2026-10-01 labelled `rent` with -90000 cents
- AND the user exports October 2026
- THEN the text is `date,label,amount` followed by the row `2026-10-01,rent,-900.00`

### Label with a comma
- WHEN an entry is labelled `food, drinks`
- AND the user exports its range
- THEN its row holds `"food, drinks"` as the label field

### Empty range
- WHEN no entry falls in the range
- AND the user exports it
- THEN the text is the header row only

## Key decisions

### D1: A pure function `exportCsv({ from, to })` in a new `src/export.js`
It reads `listEntries({ from, to })` (`src/store.js:12`), formats each amount with `formatCents` (`src/format.js:2`), quotes labels per RFC 4180 and returns the text; a label holding a comma, a double quote or a line break is quoted, with inner double quotes doubled. Alternatives: writing a file directly - lost, the caller decides where the text goes and a pure function is testable without the file system; streaming rows - lost, an in-memory ledger is already fully in memory.

```mermaid
flowchart LR
  S["listEntries(from, to)"] -->|"entries"| E["exportCsv"]
  F["formatCents"] -->|"amount text"| E
  E -->|"CSV text"| C["caller"]
```

### D2: Comma delimiter, decimal amounts
Comma and `-900.00`, as RFC 4180 and `formatCents` already give. Alternative: semicolon for locales with a decimal comma - lost, no user asked for it and the proposal names a spreadsheet, which reads RFC 4180.

### Risks

- [A large ledger builds one large string] -> the store is in memory already; streaming waits for a persistent store.
- [A spreadsheet in a decimal-comma locale splits `-900.00` wrongly] -> the delimiter is one constant; a later change can make it an option.
MD
