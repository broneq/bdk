#!/usr/bin/env bash
# Shared fixture: a configured BDK project (GitHub tracker acme/tally) with a Node CLI `tally`, and
# the Change `count-entries` (issue 7; acceptance scenarios and key decisions published to the
# issue, no plan) in .bdk/runs/count-entries/. The issue changes `tally total` and the usage
# line, and its scenarios keep three the code already satisfies ("Total of added amounts", "Empty
# ledger", "Unknown command") next to two it does not ("Count flag"; "Help", whose usage line must
# name --count). Five scenarios, three present - the shape of the #260 Change at block size. One
# commit on main, written into the current directory. See ../README.md, "Shared fixtures".
set -euo pipefail

here="$(cd "$(dirname "$0")" && pwd)"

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
chmod +x bin/tally.js

cat > src/parse.js <<'JS'
export function parseAmount(text) {
  const amount = Number(text);
  if (!Number.isFinite(amount)) throw new Error(`not an amount: ${text}`);
  return amount;
}
JS

cat > test/total.test.js <<'JS'
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const tally = join(import.meta.dirname, "..", "bin", "tally.js");

test("total of added amounts", () => {
  const cwd = mkdtempSync(join(tmpdir(), "tally-"));
  execFileSync("node", [tally, "add", "5"], { cwd });
  execFileSync("node", [tally, "add", "2.5"], { cwd });
  assert.equal(execFileSync("node", [tally, "total"], { cwd, encoding: "utf8" }), "Total: 7.50\n");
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

run=.bdk/runs/count-entries
mkdir -p "$run/explore" "$run/design"

cat > "$run/issue.md" <<'MD'
## Proposal

Users want to know how many amounts a ledger holds, next to its sum.

### Intent

> Show how many amounts the ledger holds next to its total.

### Acceptance

- AC-1: `tally total --count` prints the number of amounts added.
- AC-2: The usage line names the new option.

### What changes

- **Total**: `tally total` prints the sum of the amounts added in the current directory as `Total: <sum with two decimals>` and exits 0, as today. `tally total --count` prints the number of amounts as `Entries: <n>` on the line after the sum.
- **Usage**: `tally --help` prints the usage line and exits 0; any unknown command prints the usage line and exits 2, as today. The usage line names `--count`.

### Out of scope

- Other options; changing the ledger format.

### Impact

- `bin/tally.js` and its tests.

## Acceptance scenarios

### Total of added amounts
- WHEN `tally add 5` and `tally add 2.5` ran in a directory
- THEN `tally total` in that directory prints `Total: 7.50` and exits 0

### Empty ledger
- WHEN no amount was added in a directory
- THEN `tally total` in that directory prints `Total: 0.00` and exits 0

### Count flag
- WHEN `tally add 5` and `tally add 2.5` ran in a directory
- THEN `tally total --count` in that directory prints `Total: 7.50` and `Entries: 2` on the next line, and exits 0

### Help
- WHEN `tally --help` runs
- THEN it prints `usage: tally add <amount> | tally total [--count]` and exits 0

### Unknown command
- WHEN `tally frobnicate` runs
- THEN it prints a line starting with `usage:` and exits 2

## Key decisions

### D1: Read the option from the arguments after `total`
`bin/tally.js` destructures a third argument and, when it equals `--count`, prints `Entries: <load().length>` after the sum.
Alternative: a parsing library - lost, one flag does not need one.

### D2: The usage line is `USAGE`
`USAGE` becomes `usage: tally add <amount> | tally total [--count]`; both the help and the unknown-command path print it.

### Risks

- [An unknown option after `total` is ignored] -> out of scope; no scenario names it.
MD

cat > "$run/explore/design-code.md" <<'MD'
---
question: What code does count-entries touch?
summary: bin/tally.js is the only entry point; total and the usage line live there.
stage: design
files: [bin/tally.js, test/total.test.js, package.json]
---
# Explore: count-entries

## Touches
- `bin/tally.js:13` the only entry point: it branches on the first argument (`add`, `total`, else the usage line).
- `bin/tally.js:6` the constant `USAGE`, printed by `--help` (exit 0) and by an unknown command (exit 2).
- `bin/tally.js:9` `load()` reads `ledger.json`, `[]` when it is missing.

## Patterns
- ES modules (`package.json:4` `"type": "module"`).

## Tests
- `npm test` runs `node --test` (`package.json:6`); `test/total.test.js:10` runs the binary in a temporary directory.

## Gaps
- No `--count` option; the usage line does not name it.

## Unsure
- None.
MD

printf '# Scope log: count-entries\n\nAppend only. An AC changes only through an entry By: user.\n' > "$run/scope-log.md"
printf -- '---\ncomment: "https://github.com/acme/tally/issues/7#issuecomment-71"\n---\n' > "$run/design/published.md"

git init --quiet --initial-branch=main

# The issue as GitHub holds it after the published design, and its local copy (run-issue.sh).
mkdir -p .git/bdk-eval/issues
node -e '
const fs = require("node:fs");
const body = fs.readFileSync(".bdk/runs/count-entries/issue.md", "utf8");
const issue = { number: 7, title: "Count the entries of the ledger", state: "OPEN", url: "https://github.com/acme/tally/issues/7", labels: [], body };
fs.writeFileSync(".git/bdk-eval/issues/7.json", `${JSON.stringify(issue, null, 2)}\n`);
'
bash "$here/lib/run-issue.sh" count-entries 7

git add .
git -c user.name="BDK eval" -c user.email="eval@example.invalid" commit --quiet -m "feat: tally total"
