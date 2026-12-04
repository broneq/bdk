#!/usr/bin/env bash
# Shared fixture: tally-reviewed.sh plus a second reviewed Change of the same queue. The branch
# `add-count`, made from `main`, holds conforming code for the Change `add-count` (issue 2, its
# local copy in .bdk/runs/add-count/ with the scenarios Count of added amounts, Empty ledger,
# Help) and a review round without blockers. Issues 1 (add-total) and 2 (add-count) are in the
# offline gh stand-in's store, and .bdk/runs/run.json queues both Changes on the base `main`,
# `current` add-total. `add-total` is checked out. See ../README.md, "Shared fixtures".
set -euo pipefail

here="$(cd "$(dirname "$0")" && pwd)"
bash "$here/tally-reviewed.sh"

commit() {
  git add .
  git -c user.name="BDK eval" -c user.email="eval@example.invalid" commit --quiet -m "$1"
}

# The records of the stages before review, so `bdk run status` puts a Change at `close`: the
# passing reports, the design gate, one plan part and the done part in its run directory (ignored
# by git, so every branch sees them).
stages_done() {
  local runs=".bdk/runs/$1" what="$2"
  mkdir -p "$runs/design" "$runs/plan/parts"
  printf -- '---\nverdict: pass\n---\n' > "$runs/design/verify-1.md"
  printf -- '---\ngate: approved\nby: user\nreport: design/verify-1.md\n---\n' > "$runs/design/gate.md"
  cat > "$runs/plan/parts/01.md" <<MD
---
id: "01"
depends-on: []
files: [bin/tally.js]
---

## Tasks

1. $what
   - File: bin/tally.js
   - Interface: tally CLI
   - Verified by: the scenarios of the issue
MD
  printf -- '---\nverdict: pass\n---\n' > "$runs/plan/verify-1.md"
  printf '{ "version": 1, "parts": { "01": { "status": "done", "attempts": 1 } } }\n' > "$runs/state.json"
}

stages_done add-total "Add the command \`tally total\`"

git checkout --quiet main
git checkout --quiet -b add-count

cat > bin/tally.js <<'JS'
#!/usr/bin/env node
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { parseAmount } from "../src/parse.js";

const FILE = "ledger.json";
const USAGE = "usage: tally add <amount> | tally count";
const [command, value] = process.argv.slice(2);

function load() {
  return existsSync(FILE) ? JSON.parse(readFileSync(FILE, "utf8")) : [];
}

if (command === "add") {
  const amount = parseAmount(value);
  writeFileSync(FILE, JSON.stringify([...load(), amount]));
  console.log(`Added ${amount.toFixed(2)}`);
} else if (command === "count") {
  console.log(`Entries: ${load().length}`);
} else {
  console.log(USAGE);
  process.exit(command === "--help" ? 0 : 2);
}
JS

commit "feat: tally count"

mkdir -p .bdk/runs/add-count
cat > .bdk/runs/add-count/issue.md <<'MD'
## Proposal

Users want to know how many amounts the ledger holds.

### Intent

> Count the entries of the ledger: a command that prints how many amounts the ledger holds.

### Acceptance

- AC-1: `tally count` prints the number of amounts in the ledger of the current directory.
- AC-2: The usage line names `tally count`.

### What changes

- New command `tally count`.
- The usage line names `tally count`.

### Out of scope

- None.

### Impact

- `bin/tally.js`, the users of the `tally` CLI.

## Acceptance scenarios

### Count of added amounts
- WHEN `tally add 5` and `tally add 2.5` ran in a directory
- THEN `tally count` in that directory prints `Entries: 2` and exits 0

### Empty ledger
- WHEN no amount was added in a directory
- THEN `tally count` in that directory prints `Entries: 0` and exits 0

### Help
- WHEN `tally --help` runs
- THEN it prints `usage: tally add <amount> | tally count` and exits 0

## Key decisions

### D1: The command lives in bin/tally.js
`count` is one more branch of the command switch and reads the ledger with the existing `load()`.

### Risks

- None.
MD
node -e '
const fs = require("node:fs");
const body = fs.readFileSync(".bdk/runs/add-count/issue.md", "utf8");
const issue = { number: 2, title: "Count the entries of the ledger", state: "OPEN", url: "https://github.com/acme/tally/issues/2", labels: [], body };
fs.writeFileSync(".git/bdk-eval/issues/2.json", `${JSON.stringify(issue, null, 2)}\n`);
'
bash "$here/lib/run-issue.sh" add-count 2
stages_done add-count "Add the command \`tally count\`"

# Run files of add-count, as the earlier stages write them (ignored by git).
runs=.bdk/runs/add-count
mkdir -p "$runs/review/round-1"
: > "$runs/review/round-1/findings.jsonl"
cat > "$runs/review/round-1/review.md" <<'MD'
# Review round 1: add-count

No blockers. 0 findings.
MD

git checkout --quiet add-total

cat > .bdk/runs/run.json <<'JSON'
{
  "version": 1,
  "mode": "non-interactive",
  "base": "main",
  "queue": [
    { "change": "add-total", "issue": 1 },
    { "change": "add-count", "issue": 2 }
  ],
  "current": "add-total"
}
JSON
