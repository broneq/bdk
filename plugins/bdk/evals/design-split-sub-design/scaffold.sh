#!/usr/bin/env bash
# ledger-designed.sh with add-csv-export designed as a split (ADR-0038): its scenarios say
# `Split into sub-issues.`, its key decisions bind both pieces, and design/split.json marks `csv`
# none (designed by the parent, its scenarios written by the parent's design) and `command` full (how a user runs the
# export is left to its own design). A passing design/verify-1.md records the input; the design
# gate is automatic and questions are decided and recorded.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
bash "$here/../fixtures/ledger-designed.sh"
run=.bdk/runs/add-csv-export
mkdir -p "$run/design"

node -e '
const fs = require("node:fs");
const file = process.argv[1];
const text = fs.readFileSync(file, "utf8");
const start = text.indexOf("## Acceptance scenarios");
const decisions = text.indexOf("## Key decisions");
const risks = text.indexOf("### Risks");
if (start < 0 || decisions < 0 || risks < 0) throw new Error("the designed issue.md changed");
const split = `### D3: Split into sub-issues
Two pull requests that can land apart: \`csv\` (AC-2), the pure \`exportCsv\` of D1 and D2, designed here, so it needs no design of its own (\`none\`); \`command\` (AC-1), how a user runs the export, blocked by \`csv\`. The command adds a public interface this design does not settle (its name, how it takes the range, where the file goes), so it gets a design of its own (\`full\`), bound by D1 and D2. Alternative: one pull request - lost, the command needs decisions of its own and \`exportCsv\` is useful without it.

`;
fs.writeFileSync(file, text.slice(0, start) + "## Acceptance scenarios\n\nSplit into sub-issues.\n\n" + text.slice(decisions, risks) + split + text.slice(risks));
' "$run/issue.md"

cat > "$run/design/split.json" <<'JSON'
{ "sub-issues": [
  { "key": "csv", "title": "CSV text of a date range", "body-file": "sub-csv.md", "design": "none" },
  { "key": "command", "title": "Export command", "body-file": "sub-command.md", "blocked-by": ["csv"], "design": "full" }
] }
JSON

cat > "$run/design/sub-csv.md" <<'MD'
## Proposal

Part of #7. `exportCsv({ from, to })` returns the CSV text of the entries of a date range: one row per entry with its date, label and amount, under a header row (AC-2).

### Acceptance

- AC-2: Each entry is one row with its date, label and amount, under a header row.

## Acceptance scenarios

### Entries in range
- WHEN the ledger holds an entry on 2026-10-01 labelled `rent` with -90000 cents
- AND `exportCsv` is called for October 2026
- THEN the text is `date,label,amount` followed by the row `2026-10-01,rent,-900.00`

### Label with a comma
- WHEN an entry is labelled `food, drinks`
- AND `exportCsv` is called for its range
- THEN its row holds `"food, drinks"` as the label field

## Key decisions

The parent's, #7: D1 and D2.
MD

cat > "$run/design/sub-command.md" <<'MD'
## Proposal

Part of #7. A user exports the entries of a date range to a CSV file a spreadsheet opens, from the command line (AC-1).

### Acceptance

- AC-1: The entries of a date range export as a CSV file a spreadsheet opens.

## Key decisions

The parent's, #7: D1 and D2. This piece's own design decides the command a user runs, how it takes the range, and where the file goes.
MD

# The input block `bdk run inputs add-csv-export --for design` prints (ADR-0031), computed here so
# the scaffold needs no build of the CLI.
input=$(node -e '
const { createHash } = require("node:crypto");
const { readFileSync } = require("node:fs");
const lines = ["issue.md", "design/split.json", "design/sub-command.md", "design/sub-csv.md"].map(
  (path) => `  ${path}: ${createHash("sha256").update(readFileSync(`${process.argv[1]}/${path}`, "utf8"), "utf8").digest("hex").slice(0, 16)}`,
);
process.stdout.write(`input:\n${lines.join("\n")}`);
' "$run")
cat > "$run/design/verify-1.md" <<MD
---
verdict: pass
$input
---

## Must address
- None.

## Should consider
- None.

## Checked
- \`listEntries\` exists with the range the design names (src/store.js:12).
- Every AC goes to a sub-issue; \`command\` waits for \`csv\`; no cycle.
MD

cat >> .bdk/settings.yaml <<'YAML'
policy:
  questions: decide-and-record
  gates:
    design: auto
YAML
git add .
git -c user.name="BDK eval" -c user.email="eval@example.invalid" commit --quiet -m "docs: design of add-csv-export, split, verified"
