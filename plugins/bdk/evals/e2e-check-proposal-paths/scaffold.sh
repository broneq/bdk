#!/usr/bin/env bash
# The tally project whose proposal also promises `tally total --json` (issue.md:16). No scenario
# names the flag and the product ignores it: only a tester that derives its paths from the
# proposal meets it. The empty-ledger defect of the shared fixture is fixed, so `--json` is the
# planted defect.
set -euo pipefail
bash "$(dirname "$0")/../fixtures/tally-cli.sh"
node -e '
const fs = require("node:fs");
const file = ".bdk/runs/add-total/issue.md";
const before = fs.readFileSync(file, "utf8");
const after = before
  .replace("Users want to see the sum of what they added to the ledger.", "Users want to see the sum of what they added to the ledger, and their scripts want to read it.")
  .replace("- Amount parsing moves into one pure function, `parseAmount` in `src/parse.js`.", "- `tally total --json` prints the total as JSON, `{\"total\": <sum>}`, for scripts.");
if (after.split("\n")[15] !== "- `tally total --json` prints the total as JSON, `{\"total\": <sum>}`, for scripts.") throw new Error("fixture changed: the --json line is not line 16");
fs.writeFileSync(file, after);
'
perl -0pi -e 's/  if \(!existsSync\(FILE\)\) \{\n    console.error\("tally: no ledger here"\);\n    process.exit\(1\);\n  \}\n  const total = load\(\)/  const total = (existsSync(FILE) ? load() : [])/' bin/tally.js
git -c user.name="BDK eval" -c user.email="eval@example.invalid" commit --quiet -am "fix: total of an empty ledger"
