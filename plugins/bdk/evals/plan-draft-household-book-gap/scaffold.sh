#!/usr/bin/env bash
# The B1-sized Change add-household-book, design approved, no plan, with one product choice
# open: recurring days run from 1 to 31, and nothing says what an entry does in a month without
# its day. The edits change only the git-ignored run directory. See ../README.md, "B1-sized fixture".
set -euo pipefail
bash "$(dirname "$0")/../fixtures/household-book.sh"

# Each replacement must find its text exactly once, so a changed fixture fails here instead of
# building a variant without the gap.
node - <<'JS'
import { readFileSync, writeFileSync } from "node:fs";

const run = ".bdk/runs/add-household-book";
const runs = `${run}/design`;
const edits = [
  [`${run}/issue.md`, "whole number from 1 to 28, otherwise it SHALL print `ledger: day must be 1 to 28`", "whole number from 1 to 31, otherwise it SHALL print `ledger: day must be 1 to 31`"],
  [`${run}/issue.md`, "`ledger recurring add -900 Rent --day 31` runs\n- THEN it prints `ledger: day must be 1 to 28`", "`ledger recurring add -900 Rent --day 32` runs\n- THEN it prints `ledger: day must be 1 to 31`"],
  [`${run}/issue.md`, " The days 29-31 are refused, so every month has the due day. The day check (`day must be 1 to 28`)", " The day check (`day must be 1 to 31`)"],
  [`${run}/issue.md`, " Alternative: clamp to the month's last day - lost, a rule that moves between days is harder to explain and to test.", ""],
  [`${runs}/verify-1.md`, "`day must be 1 to 28`", "`day must be 1 to 31`"],
  [`${runs}/verify-2.md`, "`day must be 1 to 28`", "`day must be 1 to 31`"],
  [`${runs}/verify-3.md`, "`ledger recurring add -900 Rent --day 31`", "`ledger recurring add -900 Rent --day 32`"],
];
for (const [path, from, to] of edits) {
  const text = readFileSync(path, "utf8");
  if (text.split(from).length !== 2) throw new Error(`${path}: expected one ${JSON.stringify(from)}`);
  writeFileSync(path, text.replace(from, to));
}
JS

# The issue on GitHub holds the same body: the gap is in the approved design, not a local edit.
node -e '
const fs = require("node:fs");
const record = JSON.parse(fs.readFileSync(".git/bdk-eval/issues/21.json", "utf8"));
record.body = fs.readFileSync(".bdk/runs/add-household-book/issue.md", "utf8");
fs.writeFileSync(".git/bdk-eval/issues/21.json", `${JSON.stringify(record, null, 2)}\n`);
'
bash "$(dirname "$0")/../fixtures/lib/run-issue.sh" add-household-book 21
