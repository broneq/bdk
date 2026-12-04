#!/usr/bin/env bash
# The shared Change plus a rule and a scenario in its issue that the key decisions do not settle:
# `--out <path>` with no rule for an existing <path>.
set -euo pipefail
bash "$(dirname "$0")/../fixtures/ledger-change.sh"
node -e '
const fs = require("node:fs");
const file = ".bdk/runs/add-csv-export/issue.md";
const edit = (text, before, after) => {
  if (!text.includes(before)) throw new Error(`fixture changed: no ${before}`);
  return text.replace(before, after);
};
let text = fs.readFileSync(file, "utf8");
text = edit(text, "\n### Out of scope\n", "- **Export to a file**: `ledger export <file> --out <path>` writes the CSV text of `<file>` to `<path>` instead of stdout, prints nothing to stdout, and exits 0.\n\n### Out of scope\n");
text = edit(text, "\n## Key decisions\n", "\n### Export to a new file\n- WHEN `ledger export entries.json --out entries.csv` runs and `entries.csv` does not exist\n- THEN `entries.csv` holds the CSV text of `entries.json`, stdout is empty, and the exit code is 0\n\n## Key decisions\n");
fs.writeFileSync(file, text);
'
