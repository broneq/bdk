#!/usr/bin/env bash
# ledger-designed.sh with a passing design/verify-1.md and an approved design/gate.md that record
# the input hash of issue.md (ADR-0031), then an edit of issue.md outside BDK: the empty-range
# scenario now names the header row. Both files are stale; the design gate is automatic.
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
const edited = text.replace("- THEN the text is the header row only", "- THEN the text is the header row `date,label,amount` only");
if (edited === text) throw new Error("the empty-range scenario was not found");
fs.writeFileSync(file, edited);
' "$run/issue.md"
cat >> .bdk/settings.yaml <<'YAML'
policy:
  questions: decide-and-record
  gates:
    design: auto
YAML
git add .
git -c user.name="BDK eval" -c user.email="eval@example.invalid" commit --quiet -m "docs: design of add-csv-export, approved, then edited"
