#!/usr/bin/env bash
# ledger-designed.sh with a passing design/verify-1.md and an automatic design/gate.md that record
# the input hash of issue.md (ADR-0031), then an edit of AC-2 in issue.md outside BDK, as a
# grilling session leaves it: no scope-log entry, and issue.json still holds the synced body.
set -euo pipefail
bash "$(dirname "$0")/../fixtures/ledger-designed.sh"
run=.bdk/runs/add-csv-export
hash=$(node -e 'process.stdout.write(require("node:crypto").createHash("sha256").update(require("node:fs").readFileSync(process.argv[1], "utf8"), "utf8").digest("hex").slice(0, 16))' "$run/issue.md")
mkdir -p "$run/design"
cat > "$run/design/verify-1.md" <<MD
---
verdict: pass
input:
  issue.md: $hash
---

## Must address
- None.

## Should consider
- None.

## Checked
- \`listEntries\` exists with the range the design names (src/store.js:12).
- The scenarios answer AC-1 and AC-2.
MD
cat > "$run/design/gate.md" <<MD
---
gate: approved
by: policy.gates.design auto
report: design/verify-1.md
scope_log: none
input:
  issue.md: $hash
---
MD
node -e '
const fs = require("node:fs");
const file = process.argv[1];
const text = fs.readFileSync(file, "utf8");
const edited = text.replace("- AC-2: Each entry is one row with its date, label and amount, under a header row.", "- AC-2: Each entry is one row with its date, label and amount in that order, under a header row.");
if (edited === text) throw new Error("AC-2 was not found");
fs.writeFileSync(file, edited);
' "$run/issue.md"
cat >> .bdk/settings.yaml <<'YAML'
policy:
  gates:
    design: auto
YAML
git add .
git -c user.name="BDK eval" -c user.email="eval@example.invalid" commit --quiet -m "docs: design of add-csv-export, approved, then AC-2 edited"
