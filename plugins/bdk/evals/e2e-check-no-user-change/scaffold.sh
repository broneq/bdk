#!/usr/bin/env bash
# The tally project whose Change (issue 4, extract-ledger-store) only moves code: its proposal
# adds or changes nothing a user does and it has no acceptance scenario, so E2E has no process
# to drive and must not start the product. The refactor is done: `src/store.js` holds the ledger
# file access.
set -euo pipefail
bash "$(dirname "$0")/../fixtures/tally-cli.sh"
rm -rf .bdk/runs/add-total
mkdir -p .bdk/runs/extract-ledger-store/design
cat > .bdk/runs/extract-ledger-store/issue.md <<'MD'
## Proposal

`bin/tally.js` reads and writes `ledger.json` itself, so a second storage format would touch every command.

### Intent

> Move the ledger file access into one module, so a second storage format touches one file.

### Acceptance

- AC-1: Only `src/store.js` touches `ledger.json`.

### What changes

- Reading and writing `ledger.json` moves into `src/store.js`, behind `load()` and `save(entries)`.
- `bin/tally.js` calls the store; its commands, output and exit codes stay as they are.

### Out of scope

- A second storage format.

### Impact

- `bin/tally.js` and the new `src/store.js`; no user sees a change.

## Acceptance scenarios

None.

## Key decisions

### D1: One store module
`src/store.js` exports `load`, `exists` and `save`; the commands call them and never the file system.

### Acceptance

- AC-1: D1, `src/store.js`.
MD
printf -- '---\ncomment: "https://github.com/acme/tally/issues/4#issuecomment-41"\n---\n' > .bdk/runs/extract-ledger-store/design/published.md
node -e '
const fs = require("node:fs");
const body = fs.readFileSync(".bdk/runs/extract-ledger-store/issue.md", "utf8");
const issue = { number: 4, title: "Extract the ledger store", state: "OPEN", url: "https://github.com/acme/tally/issues/4", labels: [], body };
fs.writeFileSync(".git/bdk-eval/issues/4.json", `${JSON.stringify(issue, null, 2)}\n`);
'
bash "$(dirname "$0")/../fixtures/lib/run-issue.sh" extract-ledger-store 4
cat > src/store.js <<'JS'
import { existsSync, readFileSync, writeFileSync } from "node:fs";

const FILE = "ledger.json";

export function load() {
  return JSON.parse(readFileSync(FILE, "utf8"));
}

export function exists() {
  return existsSync(FILE);
}

export function save(entries) {
  writeFileSync(FILE, JSON.stringify(entries));
}
JS
perl -0pi -e 's/import \{ existsSync, readFileSync, writeFileSync \} from "node:fs";/import { exists, load, save } from "..\/src\/store.js";/; s/const FILE = "ledger.json";\n//; s/function load\(\) \{\n  return JSON.parse\(readFileSync\(FILE, "utf8"\)\);\n\}\n\n//; s/existsSync\(FILE\)/exists()/g; s/writeFileSync\(FILE, JSON.stringify\(entries\)\)/save(entries)/' bin/tally.js
git add -A
git -c user.name="BDK eval" -c user.email="eval@example.invalid" commit --quiet -m "chore: extract-ledger-store change"
