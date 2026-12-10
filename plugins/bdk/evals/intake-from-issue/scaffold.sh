#!/usr/bin/env bash
# tiny-ledger configured for BDK (the GitHub tracker acme/tiny-ledger), plus issue 42 (an acceptance criteria checklist,
# implementation notes, a scope wider than the criteria and a comment asking for more) and the
# offline gh stand-in (fixtures/bin/gh) in .git/bdk-eval/, which the run reaches through the
# relative PATH entry .git/bdk-eval/bin.
set -euo pipefail
bash "$(dirname "$0")/../fixtures/tiny-ledger-bdk.sh"

mkdir -p .git/bdk-eval/issues .git/bdk-eval/bin
cp "$(dirname "$0")/../fixtures/bin/gh" .git/bdk-eval/bin/gh
cat > .git/bdk-eval/issues/42.json <<'JSON'
{
  "number": 42,
  "title": "Export the ledger as CSV",
  "state": "OPEN",
  "url": "https://github.com/acme/tiny-ledger/issues/42",
  "labels": [
    {
      "id": "LA_1",
      "name": "enhancement",
      "description": "New feature or request",
      "color": "a2eeef"
    }
  ],
  "body": "## Goal\nAccountants want the ledger in a spreadsheet.\n\n## Scope\n- Export the entries as CSV: one row per entry with the columns `date`, `description` and `amount`, and a header row.\n- An entry can be marked void. Void entries are left out of the export, and `balance` must skip them too: today it sums every entry.\n\n## Acceptance criteria\n- [ ] `exportCsv` of entries 5, -2 and a void 10 returns a header line and two rows.\n- [ ] The balance of entries 5, -2 and a void 10 is 3.\n- [ ] An empty ledger exports only the header line.\n\n## Implementation notes\n- Put the export in `src/export.js` next to `src/ledger.js`; no CSV library.\n- An entry is `{ date, description, amount, void }`: `date` is an ISO day string (`2026-12-01`) written as it is, and `void: true` marks a void entry.\n\n## Out of scope\n- Several currencies: #40 owns them.\n\n## Dependencies\nNone.",
  "comments": [
    {
      "author": {
        "login": "acme-lead"
      },
      "body": "Also export the running balance as a fourth column, please.",
      "createdAt": "2026-12-09T10:00:00Z",
      "url": "https://github.com/acme/tiny-ledger/issues/42#issuecomment-1"
    }
  ]
}
JSON
