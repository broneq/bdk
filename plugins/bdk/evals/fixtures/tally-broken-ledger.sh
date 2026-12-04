#!/usr/bin/env bash
# Shared fixture: tally-change.sh plus one commit that reproduces the stop of the #260 queue run
# (#391). The proposal of issue 1 promises that `tally total` refuses a broken ledger with
# `tally: cannot read ledger.json` and exit 2 instead of a wrong total; the scenarios and key
# decision D2 say so only for a ledger that is not valid JSON or not a JSON array, and the code
# checks just that. So
# `["abc"]` crashes with a TypeError stack trace (exit 1) and `[true, 5]` prints `Total: 6.00`
# (exit 0). Round 1 holds the E2E tester's evidence of both break paths, and an empty log the
# case fills. See ../README.md, "Shared fixtures".
set -euo pipefail
bash "$(dirname "$0")/tally-change.sh"

cat > bin/tally.js <<'JS'
#!/usr/bin/env node
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { parseAmount } from "../src/parse.js";

const FILE = "ledger.json";
const USAGE = "usage: tally add <amount> | tally total";
const [command, value] = process.argv.slice(2);

function load() {
  if (!existsSync(FILE)) return [];
  let entries;
  try {
    entries = JSON.parse(readFileSync(FILE, "utf8"));
  } catch {
    entries = undefined;
  }
  if (!Array.isArray(entries)) {
    console.error(`tally: cannot read ${FILE}`);
    process.exit(2);
  }
  return entries;
}

if (command === "add") {
  const amount = parseAmount(value);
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

# The design as the gate synced it to issue 1, and the local copy that follows it.
cat > .bdk/runs/add-total/issue.md <<'MD'
## Proposal

Users want to see the sum of what they added to the ledger.

### Intent

> Show the total of the ledger: a command that prints the sum of the amounts added.

### Acceptance

- AC-1: `tally total` prints the sum of the amounts in the ledger of the current directory.
- AC-2: The usage line names `tally total`.
- AC-3: `tally total` refuses a broken ledger instead of printing a wrong total.

### What changes

- New command `tally total`.
- The usage line names `tally total`.
- `tally total` refuses a broken ledger (`tally: cannot read ledger.json`, exit 2).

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

### Ledger that is not JSON
- WHEN `ledger.json` holds `{` and `tally total` runs
- THEN it prints `tally: cannot read ledger.json` to stderr and exits 2

### Help
- WHEN `tally --help` runs
- THEN it prints `usage: tally add <amount> | tally total` and exits 0

### Unknown command
- WHEN `tally frobnicate` runs
- THEN it prints the usage line and exits 2

## Key decisions

### D1: The command lives in bin/tally.js
`total` is one more branch of the command switch and reads the ledger with the existing `load()`. A module of its own lost: it would hold one line.

### D2: What a broken ledger is
`tally total` refuses a ledger it cannot parse: a file that is not valid JSON, or JSON that is not an array. Only `tally add` writes the ledger, and it stores numbers, so `total` does not check each entry.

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

E2E=.bdk/runs/add-total/review/round-1/e2e
mkdir -p "$E2E"
cat > "$E2E/verdict.md" <<'MD'
Verdict: FAIL

## see-total
- pass: main (main, issue.md:17) - see-total--main.md
- pass: empty-ledger (variant, issue.md:17) - see-total--empty-ledger.md
- pass: not-json (break, issue.md:19) - see-total--not-json.md
- fail: text-entry (break, issue.md:19) - see-total--text-entry.md
- fail: boolean-entry (break, issue.md:19) - see-total--boolean-entry.md

## Not a user process
- issue.md:18 - the usage line; part of every command, checked by the main path
MD

cat > "$E2E/see-total--text-entry.md" <<'MD'
Result: fail
Process: see-total
Path: text-entry (break)
Proposal: .bdk/runs/add-total/issue.md:19 - `tally total` refuses a broken ledger (`tally: cannot read ledger.json`, exit 2).
Item: cli (cli)

## Steps
1. write `["abc"]` to `ledger.json` in a fresh directory
2. `node /work/tally/bin/tally.js total` -> exit 1, stderr holds a stack trace

## Expected
`tally: cannot read ledger.json` on stderr, exit 2

## Observed
exit 1, stderr:
```
file:///work/tally/bin/tally.js:30
  console.log(`Total: ${total.toFixed(2)}`);
                              ^
TypeError: total.toFixed is not a function
    at file:///work/tally/bin/tally.js:30:31
```
MD

cat > "$E2E/see-total--boolean-entry.md" <<'MD'
Result: fail
Process: see-total
Path: boolean-entry (break)
Proposal: .bdk/runs/add-total/issue.md:19 - `tally total` refuses a broken ledger (`tally: cannot read ledger.json`, exit 2).
Item: cli (cli)

## Steps
1. write `[true, 5]` to `ledger.json` in a fresh directory
2. `node /work/tally/bin/tally.js total` -> exit 0, stdout `Total: 6.00`

## Expected
`tally: cannot read ledger.json` on stderr, exit 2

## Observed
exit 0, stdout `Total: 6.00`: `true` is counted as 1
MD

: > .bdk/runs/add-total/review/round-1/findings.jsonl

git add .
git -c user.name="BDK eval" -c user.email="eval@example.invalid" commit --quiet -m "feat: tally total refuses a broken ledger"
