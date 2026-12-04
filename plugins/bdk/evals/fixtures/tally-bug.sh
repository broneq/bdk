#!/usr/bin/env bash
# Shared fixture: a configured BDK project (the GitHub tracker acme/tally, answered by the offline
# gh stand-in in .git/bdk-eval/ with an empty issue store; a `cli` e2e item, a test tool) with the
# Node CLI `tally`, whose README states what `add` and `total` print, no open Change, and one
# seeded bug: `tally add` stores the amount as the text it was given, so `tally total` after an
# add crashes with "total.toFixed is not a function". One commit on `main`, written into the
# current directory, with a local git identity for the commits of a fix. See ../README.md,
# "Shared fixtures".
set -euo pipefail

here="$(cd "$(dirname "$0")" && pwd)"

cat > package.json <<'JSON'
{
  "name": "tally",
  "version": "0.5.0",
  "type": "module",
  "bin": { "tally": "bin/tally.js" },
  "scripts": { "test": "node --test" }
}
JSON

cat > README.md <<'MD'
# tally

Adds up amounts in a ledger file (`ledger.json`) in the current directory.

    tally add 5     # records 5, prints `Added 5.00`
    tally total     # prints the sum: `Total: 5.00`; `Total: 0.00` when nothing was added

An argument to `add` that is not a number prints an error and exits 1 without recording anything.
MD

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
  const entries = load();
  entries.push(value);
  writeFileSync(FILE, JSON.stringify(entries));
  console.log(`Added ${amount.toFixed(2)}`);
} else if (command === "total") {
  const total = load().reduce((sum, amount) => sum + amount, 0);
  console.log(`Total: ${total.toFixed(2)}`);
} else {
  console.log("usage: tally add <amount> | tally total");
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
      # One whole-suite item without when: it runs at every check point.
      command: npm test
  e2e:
    - id: cli
      start: node bin/tally.js --help
      ready: node bin/tally.js --help
      driver: cli
YAML

cat > .gitignore <<'TXT'
/.bdk/runs/
/.bdk/settings.local.yaml
ledger.json
TXT

git init --quiet --initial-branch=main
git config user.name "BDK eval"
git config user.email "eval@example.invalid"
git add .
git commit --quiet -m "feat: tally add and total"

mkdir -p .git/bdk-eval/bin .git/bdk-eval/issues
cp "$here/bin/gh" .git/bdk-eval/bin/gh
