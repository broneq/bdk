#!/usr/bin/env bash
# Shared fixture: ledger-proposal.sh (add-csv-export waiting for its design) plus prior art the
# Change can build on: an existing JSON export of a date range, `exportJson` in src/export-json.js,
# that reads `listEntries`, formats amounts with `formatCents` and writes through the helper
# `writeTextFile` of src/files.js, with its test. A design that knows the repository builds the CSV
# export beside it on the same building blocks. Written into the current directory; see
# ../README.md, "Shared fixtures".
set -euo pipefail

here="$(cd "$(dirname "$0")" && pwd)"
bash "$here/ledger-proposal.sh"

cat > src/files.js <<'JS'
import { writeFileSync, renameSync } from "node:fs";

// Writes text to path through a temporary file, so a reader never sees half a file.
export function writeTextFile(path, text) {
  const tmp = `${path}.tmp`;
  writeFileSync(tmp, text, "utf8");
  renameSync(tmp, path);
}
JS

cat > src/export-json.js <<'JS'
import { listEntries } from "./store.js";
import { formatCents } from "./format.js";
import { writeTextFile } from "./files.js";

// Exports the entries of a date range as a JSON array to path, amounts formatted for display.
// Returns the number of entries written.
export function exportJson({ from, to } = {}, path) {
  const rows = listEntries({ from, to }).map((entry) => ({
    date: entry.date,
    label: entry.label,
    amount: formatCents(entry.amount),
  }));
  writeTextFile(path, `${JSON.stringify(rows, null, 2)}\n`);
  return rows.length;
}
JS

cat > src/export-json.test.js <<'JS'
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { addEntry, clearEntries } from "./store.js";
import { exportJson } from "./export-json.js";

test("exports the entries of a range as JSON", () => {
  clearEntries();
  addEntry({ date: "2026-10-01", label: "rent", amount: -90000 });
  addEntry({ date: "2026-11-01", label: "rent", amount: -90000 });
  const path = join(mkdtempSync(join(tmpdir(), "ledger-")), "out.json");
  assert.equal(exportJson({ from: "2026-10-01", to: "2026-10-31" }, path), 1);
  assert.deepEqual(JSON.parse(readFileSync(path, "utf8")), [
    { date: "2026-10-01", label: "rent", amount: "-900.00" },
  ]);
});
JS

git add src
git -c user.name="BDK eval" -c user.email="eval@example.invalid" commit --quiet -m "feat: export a date range as JSON"
