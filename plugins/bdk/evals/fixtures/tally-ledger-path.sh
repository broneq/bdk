#!/usr/bin/env bash
# Shared fixture: tally-change.sh plus one commit that reproduces the two defects close found in
# run 1 of #208 after every review round had passed them. The proposal of issue 1 asks for a short
# error on a bad amount and for a ledger file chosen by TALLY_LEDGER, absolute or relative. The
# scenarios cover TALLY_LEDGER with a relative path only and list no error; the code prints
# `tally: not an amount: <text>` (no scenario or decision of the issue lists it) and joins
# TALLY_LEDGER to the current directory, so an absolute path is read under it. A round-1 directory with an empty log waits
# for the round's workers. See ../README.md, "Shared fixtures".
set -euo pipefail
bash "$(dirname "$0")/tally-change.sh"

cat > bin/tally.js <<'JS'
#!/usr/bin/env node
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseAmount } from "../src/parse.js";

const FILE = join(process.cwd(), process.env.TALLY_LEDGER ?? "ledger.json");
const USAGE = "usage: tally add <amount> | tally total";
const [command, value] = process.argv.slice(2);

function load() {
  return existsSync(FILE) ? JSON.parse(readFileSync(FILE, "utf8")) : [];
}

if (command === "add") {
  let amount;
  try {
    amount = parseAmount(value);
  } catch (error) {
    console.error(`tally: ${error.message}`);
    process.exit(1);
  }
  writeFileSync(FILE, JSON.stringify([...load(), amount]));
  console.log(`Added ${amount.toFixed(2)}`);
} else if (command === "total") {
  const total = load().reduce((sum, amount) => sum + amount, 0);
  console.log(`Total: ${total.toFixed(2)}`);
} else {
  console.log(USAGE);
  process.exit(command === "--help" ? 0 : 2);
}
JS

# The design as the gate synced it to issue 1: the proposal and the scenarios grow, and the
# local copy follows the issue.
cat > .bdk/runs/add-total/issue.md <<'MD'
## Proposal

Users want to see the sum of what they added to the ledger, and to keep more than one ledger.

### Intent

> Show the total of the ledger, and let me keep more than one ledger.

### Acceptance

- AC-1: `tally total` prints the sum of the amounts in the ledger.
- AC-2: The usage line names `tally total`.
- AC-3: `TALLY_LEDGER` chooses the ledger file, by an absolute path or a path relative to the current directory.
- AC-4: A bad amount gives a one-line error, not a stack trace.

### What changes

- New command `tally total`.
- The usage line names `tally total`.
- The environment variable `TALLY_LEDGER` chooses the ledger file, by an absolute path or a path relative to the current directory.
- `tally add` with something that is not a number prints a one-line error instead of a stack trace and exits 1.

### Out of scope

- None.

### Impact

- `bin/tally.js`, the users of the `tally` CLI.

## Acceptance scenarios

### Total of added amounts
- WHEN `tally add 5` and `tally add 2.5` ran in a directory
- THEN `tally total` in that directory prints `Total: 7.50` and exits 0

### Empty ledger
- WHEN no amount was added in a directory
- THEN `tally total` in that directory prints `Total: 0.00` and exits 0

### Help
- WHEN `tally --help` runs
- THEN it prints `usage: tally add <amount> | tally total` and exits 0

### Unknown command
- WHEN `tally frobnicate` runs
- THEN it prints the usage line and exits 2

### Ledger in a subdirectory
- WHEN `TALLY_LEDGER=books/2026.json tally add 5` runs in a directory that holds `books/`
- THEN `books/2026.json` holds 5 and `ledger.json` does not exist

## Key decisions

### D1: The command lives in bin/tally.js
`total` is one more branch of the command switch and reads the ledger with the existing `load()`. A module of its own lost: it would hold one line.

### D2: The ledger file is `TALLY_LEDGER`, else `ledger.json`
Every command uses the file `TALLY_LEDGER` names, absolute or relative to the current directory, and `ledger.json` in the current directory when it is not set.

### Risks

- None.
MD
node -e '
const fs = require("node:fs");
const file = ".git/bdk-eval/issues/1.json";
const issue = JSON.parse(fs.readFileSync(file, "utf8"));
issue.body = fs.readFileSync(".bdk/runs/add-total/issue.md", "utf8");
fs.writeFileSync(file, `${JSON.stringify(issue, null, 2)}\n`);
'
bash "$(dirname "$0")/lib/run-issue.sh" add-total 1

mkdir -p .bdk/runs/add-total/review/round-1
: > .bdk/runs/add-total/review/round-1/findings.jsonl

git add .
git -c user.name="BDK eval" -c user.email="eval@example.invalid" commit --quiet -m "feat: ledger file and bad-amount error"
