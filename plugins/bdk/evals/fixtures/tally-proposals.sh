#!/usr/bin/env bash
# Shared fixture: the configured Node CLI `tally` of tally-cli.sh (GitHub tracker acme/tally, a
# portless `cli` item under tools.e2e) without its Change, and two Changes proposed and waiting for
# their design, each as a Change opened before its design leaves it (issue.md, issue.json, source/issue.md, an empty
# scope log; the issue in the offline gh stand-in's store):
# - `empty-total` (issue 8) changes existing behaviour: `tally total` in a directory with no
#   ledger prints `Total: 0.00` and exits 0, where today it prints `tally: no ledger here` and
#   exits 1.
# - `add-count` (issue 9) only adds: a new command `tally count`.
# Written into the current directory; see ../README.md, "Shared fixtures".
set -euo pipefail

here="$(cd "$(dirname "$0")" && pwd)"
bash "$here/tally-cli.sh"
rm -rf .bdk/runs/add-total .git/bdk-eval/issues/3.json

propose() {
  local run="$1" number="$2" title="$3" intent="$4"
  mkdir -p ".bdk/runs/$run/source"
  printf '# Intent\n\n%s\n' "$intent" > ".bdk/runs/$run/source/issue.md"
  printf '# Scope log: %s\n\nAppend only. An AC changes only through an entry By: user.\n' "$run" > ".bdk/runs/$run/scope-log.md"
  cat > ".bdk/runs/$run/source/proposal.md"
  node -e '
const fs = require("node:fs");
const [run, number, title] = process.argv.slice(1);
const body = fs.readFileSync(`.bdk/runs/${run}/source/proposal.md`, "utf8");
const issue = { number: Number(number), title, state: "OPEN", url: `https://github.com/acme/tally/issues/${number}`, labels: [], body };
fs.writeFileSync(`.git/bdk-eval/issues/${number}.json`, `${JSON.stringify(issue, null, 2)}\n`);
' "$run" "$number" "$title"
  bash "$here/lib/run-issue.sh" "$run" "$number"
}

propose empty-total 8 "Total of an empty ledger is zero" "Make tally total print a zero total where nothing was added yet, instead of an error." <<'MD'
## Proposal

A user who runs `tally total` before adding anything gets an error, though an empty ledger has a plain answer: zero.

### Intent

> Make tally total print a zero total where nothing was added yet, instead of an error.

### Acceptance

- AC-1: `tally total` in a directory where nothing was added prints `Total: 0.00` and exits 0.

### What changes

- `tally total` in a directory without a ledger prints `Total: 0.00` and exits 0, where it fails today.

### Out of scope

- None.

### Impact

- `bin/tally.js`, the `total` command.
MD

propose add-count 9 "Count the amounts of the ledger" "Add a tally count command that prints how many amounts were added." <<'MD'
## Proposal

Users want to know how many amounts their ledger holds.

### Intent

> Add a tally count command that prints how many amounts were added.

### Acceptance

- AC-1: A new command `tally count` prints the number of amounts added in the current directory.

### What changes

- New command `tally count` prints the number of amounts added in the current directory.

### Out of scope

- None.

### Impact

- `bin/tally.js` gains `count`.
MD
