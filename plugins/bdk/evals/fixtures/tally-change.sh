#!/usr/bin/env bash
# Shared fixture: a configured BDK project (GitHub tracker acme/tally) with a Node CLI `tally`.
# `main` holds `tally add`. The checked-out branch `add-total` holds code that conforms to the
# Change `add-total`: issue 1, whose local copy .bdk/runs/add-total/issue.md (with issue.json, as
# `bdk tracker fetch` leaves them, and the issue in the offline gh stand-in's store) holds the
# proposal (AC-1, AC-2), four acceptance scenarios (Total of added amounts, Empty ledger, Help,
# Unknown command) and one key decision. A case adds one more commit with what it tests.
# See ../README.md, "Shared fixtures".
set -euo pipefail

here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

commit() {
  git add .
  git -c user.name="BDK eval" -c user.email="eval@example.invalid" commit --quiet -m "$1"
}

cat > package.json <<'JSON'
{
  "name": "tally",
  "version": "0.4.0",
  "type": "module",
  "bin": { "tally": "bin/tally.js" },
  "scripts": { "test": "node --test" }
}
JSON

mkdir -p bin src test
cat > bin/tally.js <<'JS'
#!/usr/bin/env node
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { parseAmount } from "../src/parse.js";

const FILE = "ledger.json";
const [command, value] = process.argv.slice(2);

function load() {
  return existsSync(FILE) ? JSON.parse(readFileSync(FILE, "utf8")) : [];
}

if (command === "add") {
  const amount = parseAmount(value);
  writeFileSync(FILE, JSON.stringify([...load(), amount]));
  console.log(`Added ${amount.toFixed(2)}`);
} else {
  console.log("usage: tally add <amount>");
  process.exit(command === "--help" ? 0 : 2);
}
JS
chmod +x bin/tally.js

cat > src/parse.js <<'JS'
export function parseAmount(text) {
  const amount = Number(text);
  if (!Number.isFinite(amount)) throw new Error(`not an amount: ${text}`);
  return amount;
}
JS

cat > test/parse.test.js <<'JS'
import { test } from "node:test";
import assert from "node:assert/strict";
import { parseAmount } from "../src/parse.js";

test("parses a decimal amount", () => {
  assert.equal(parseAmount("2.5"), 2.5);
});
JS

mkdir -p .bdk
cat > .bdk/settings.yaml <<'YAML'
# BDK project settings. Resolved values with their origins: bdk config show
languages: [javascript]
tracker:
  kind: github
  address: acme/tally
tools:
  test:
    - id: node-test
      command: npm test
YAML

cat > .gitignore <<'TXT'
/.bdk/runs/
/.bdk/settings.local.yaml
ledger.json
TXT

git init --quiet --initial-branch=main
commit "feat: tally add"

git checkout --quiet -b add-total

cat > bin/tally.js <<'JS'
#!/usr/bin/env node
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { parseAmount } from "../src/parse.js";

const FILE = "ledger.json";
const USAGE = "usage: tally add <amount> | tally total";
const [command, value] = process.argv.slice(2);

function load() {
  return existsSync(FILE) ? JSON.parse(readFileSync(FILE, "utf8")) : [];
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

commit "feat: tally total"

# The spec of the Change: issue 1 as the published design left it, and its local copy (ignored by git).
mkdir -p .bdk/runs/add-total .git/bdk-eval/issues
cat > .bdk/runs/add-total/issue.md <<'MD'
## Proposal

Users want to see the sum of what they added to the ledger.

### Intent

> Show the total of the ledger: a command that prints the sum of the amounts added.

### Acceptance

- AC-1: `tally total` prints the sum of the amounts in the ledger of the current directory.
- AC-2: The usage line names `tally total`.

### What changes

- New command `tally total`.
- The usage line names `tally total`.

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

## Key decisions

### D1: The command lives in bin/tally.js
`total` is one more branch of the command switch and reads the ledger with the existing `load()`. A module of its own lost: it would hold one line.

### Risks

- None.
MD
node -e '
const fs = require("node:fs");
const body = fs.readFileSync(".bdk/runs/add-total/issue.md", "utf8");
const issue = { number: 1, title: "Show the total of the ledger", state: "OPEN", url: "https://github.com/acme/tally/issues/1", labels: [], body };
fs.writeFileSync(".git/bdk-eval/issues/1.json", `${JSON.stringify(issue, null, 2)}\n`);
'
bash "$here/lib/run-issue.sh" add-total 1

