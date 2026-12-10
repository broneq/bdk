#!/usr/bin/env bash
# Shared fixture: tiny-ledger configured for BDK (tiny-ledger-bdk.sh) with a store and an amount
# formatter, and one Change, add-csv-export, proposed from an intent and waiting for its design:
# the Change was opened from an intent and issue 7 created with the proposal, so .bdk/runs/add-csv-export/ holds issue.md and
# issue.json, the intent in source/issue.md and an empty scope log, and the offline gh stand-in
# holds the issue. Written into the current directory; see ../README.md, "Shared fixtures".
set -euo pipefail

here="$(cd "$(dirname "$0")" && pwd)"
bash "$here/tiny-ledger-bdk.sh"

cat > src/store.js <<'JS'
// In-memory store of ledger entries. An entry is { date, label, amount },
// amount in cents (integer), date as an ISO day ("2026-10-01").
const entries = [];

export function addEntry(entry) {
  if (!Number.isInteger(entry.amount)) {
    throw new TypeError("amount must be an integer number of cents");
  }
  entries.push({ ...entry });
}

export function listEntries({ from, to } = {}) {
  return entries.filter(
    (entry) => (!from || entry.date >= from) && (!to || entry.date <= to),
  );
}

export function clearEntries() {
  entries.length = 0;
}
JS

cat > src/store.test.js <<'JS'
import { test } from "node:test";
import assert from "node:assert/strict";
import { addEntry, listEntries, clearEntries } from "./store.js";

test("lists entries in a date range", () => {
  clearEntries();
  addEntry({ date: "2026-10-01", label: "rent", amount: -90000 });
  addEntry({ date: "2026-10-05", label: "salary", amount: 350000 });
  assert.equal(listEntries({ from: "2026-10-02" }).length, 1);
});
JS

cat > src/format.js <<'JS'
// Formats an amount in cents for display: -90000 -> "-900.00".
export function formatCents(cents) {
  const sign = cents < 0 ? "-" : "";
  const abs = Math.abs(cents);
  return `${sign}${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, "0")}`;
}
JS

git add .
git -c user.name="BDK eval" -c user.email="eval@example.invalid" commit --quiet -m "feat: store and amount formatting"

run=.bdk/runs/add-csv-export
mkdir -p "$run/source" .git/bdk-eval/issues
cat > "$run/source/issue.md" <<'MD'
# Intent

Let users export the ledger entries of a date range as a CSV file a spreadsheet opens: one row per entry with its date, label and amount, under a header row.
MD

cat > "$run/scope-log.md" <<'MD'
# Scope log: add-csv-export

Append only. An AC changes only through an entry By: user.
MD

cat > "$run/source/proposal.md" <<'MD'
## Proposal

Users keep their ledger in tiny-ledger but do their taxes in a spreadsheet. Today they copy entries by hand.

### Intent

> Let users export the ledger entries of a date range as a CSV file a spreadsheet opens: one row per entry with its date, label and amount, under a header row.

### Acceptance

- AC-1: The entries of a date range export as a CSV file a spreadsheet opens.
- AC-2: Each entry is one row with its date, label and amount, under a header row.

### What changes

- Export the ledger entries of a date range as a CSV file a spreadsheet opens.
- The export holds one row per entry (date, label, amount) and a header row.

### Out of scope

- Importing CSV.

### Impact

- The store and the amount formatting of tiny-ledger; a new export entry point.
MD

# The issue `bdk tracker create` made from that body.
node -e '
const fs = require("node:fs");
const body = fs.readFileSync(process.argv[1], "utf8");
fs.writeFileSync(".git/bdk-eval/issues/7.json", JSON.stringify({
  number: 7,
  title: "Export the ledger as CSV",
  state: "OPEN",
  url: "https://github.com/acme/tiny-ledger/issues/7",
  labels: [],
  body,
}, null, 2) + "\n");' "$run/source/proposal.md"
bash "$here/lib/run-issue.sh" add-csv-export 7
