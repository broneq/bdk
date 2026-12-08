#!/usr/bin/env bash
set -euo pipefail
bash "$(dirname "$0")/../fixtures/tally-proposals.sh"
# The project already reads its ledger in one place, src/ledger.js, which treats a missing file as
# an empty ledger; the code map of empty-total stops at bin/tally.js and leaves open whether such a
# helper exists, so the design has to ask an explorer before it decides where the fix lives.
cat > src/ledger.js <<'JS'
import { existsSync, readFileSync } from "node:fs";

export const LEDGER = "ledger.json";

// The amounts of the ledger in the current directory; none where there is no ledger yet.
export function readLedger() {
  return existsSync(LEDGER) ? JSON.parse(readFileSync(LEDGER, "utf8")) : [];
}
JS
cat > bin/report.js <<'JS'
#!/usr/bin/env node
import { readLedger } from "../src/ledger.js";

const amounts = readLedger();
console.log(`${amounts.length} amounts, largest ${Math.max(0, ...amounts).toFixed(2)}`);
JS
git add src bin
git -c user.name="BDK eval" -c user.email="eval@example.invalid" commit --quiet -m "feat: report"
mkdir -p .bdk/runs/empty-total/explore
cat > .bdk/runs/empty-total/explore/design-code.md <<'MD'
---
question: What code does empty-total touch?
summary: the total command of bin/tally.js; nothing in it handles a missing ledger other than the error exit
stage: design
files: [bin/tally.js, package.json, test/parse.test.js]
---
# Explore: empty-total

## Touches
- `bin/tally.js:19` `total` prints `tally: no ledger here` to stderr and exits 1 when `ledger.json` is missing.
- `bin/tally.js:23` `total` prints `Total: <sum>` with `toFixed(2)`.

## Patterns
- `bin/tally.js:12` `add` treats a missing ledger as an empty list.

## Tests
- `package.json:6` `npm test` runs `node --test`; `test/parse.test.js:5` tests only `parseAmount`, nothing tests `total`.

## Gaps
- No test of `tally total`.

## Unsure
- Not mapped: whether the project already has code that reads the ledger and how it treats a missing `ledger.json`; only `bin/tally.js` was read.
MD
cat > .bdk/runs/empty-total/explore/index.md <<'MD'
# Explore: empty-total

- [design-code.md](design-code.md) (design) What code does empty-total touch? - the total command of bin/tally.js; nothing in it handles a missing ledger other than the error exit
MD
cat >> .bdk/settings.yaml <<'YAML'
policy:
  questions: decide-and-record
  gates:
    design: auto
YAML
