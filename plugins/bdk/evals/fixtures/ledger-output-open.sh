#!/usr/bin/env bash
# Shared fixture: ledger-explored.sh with one more open point in the proposal of add-csv-export:
# whether the export returns the CSV text or writes a file, and, only for a file, how the caller
# names it and what happens when it exists. The second depends on the first, so a grilling
# frontier asks it later.
# Used by the design-architecture-grill-* cases.
set -euo pipefail

here="$(cd "$(dirname "$0")" && pwd)"
bash "$here/ledger-explored.sh"

issue=.bdk/runs/add-csv-export/issue.md
node -e '
const fs = require("node:fs");
const path = process.argv[1];
const body = fs.readFileSync(path, "utf8");
const bullet = "- Open: the export returns the CSV text to the app, or writes it to a file; for a file, how the app names it and what happens when the file already exists.\n";
const next = body.replace(/(### What changes\n\n(?:- [^\n]*\n)+)/, `$1${bullet}`);
if (next === body) throw new Error("no What changes list in " + path);
fs.writeFileSync(path, next);' "$issue"
