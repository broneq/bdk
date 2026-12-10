#!/usr/bin/env bash
# ledger-designed.sh with a passing design/verify-1.md and a design/published.md that record the
# input hash of issue.md (ADR-0031, ADR-0041), the BDK design comment on issue 7, then an edit of
# issue.md outside BDK: the empty-range scenario now names the header row. Both files are stale.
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
cat > "$run/design/published.md" <<MD
---
comment: "https://github.com/acme/tiny-ledger/issues/7#issuecomment-71"
scope_log: "none"
input:
  issue.md: $hash
---
MD
# The BDK design comment that publication left on issue 7 (ADR-0041), in the offline gh stand-in
# and in the local copy issue.json, the base \`bdk tracker check\` compares the ACs against.
node -e '
const fs = require("node:fs");
const spec = fs.readFileSync(process.argv[1], "utf8").replace(/\r\n?/g, "\n").replace(/\s+$/, "") + "\n";
const body = "<!-- bdk:design scope_log=none -->\n**BDK design**: the acceptance criteria, scenarios and key decisions BDK works from.\nBDK edits this comment in place each time the stage ends. An edit made here wins over the local run files at the next fetch.\n\n---\n\n" + spec;
const comment = { id: "IC_7_1", author: "bdk-eval", createdAt: "2026-12-01T00:00:00Z", url: "https://github.com/acme/tiny-ledger/issues/7#issuecomment-71", body };
const remote = JSON.parse(fs.readFileSync(".git/bdk-eval/issues/7.json", "utf8"));
remote.comments = [{ ...comment, author: { login: comment.author } }];
fs.writeFileSync(".git/bdk-eval/issues/7.json", JSON.stringify(remote, null, 2) + "\n");
const local = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
local.comments = [comment];
fs.writeFileSync(process.argv[2], JSON.stringify(local, null, 2) + "\n");
' "$run/issue.md" "$run/issue.json"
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
YAML
git add .
git -c user.name="BDK eval" -c user.email="eval@example.invalid" commit --quiet -m "docs: design of add-csv-export, published, then edited"
