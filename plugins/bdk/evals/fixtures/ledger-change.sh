#!/usr/bin/env bash
# Shared fixture: tiny-ledger configured for BDK with the GitHub tracker acme/tiny-ledger, and
# the Change add-csv-export ready to plan, written into the current directory: issue 12 with its
# proposal, acceptance scenarios and key decisions in .bdk/runs/add-csv-export/issue.md (the local
# copy `bdk tracker` keeps, synced when the design was published), the explorers' code map, prior art and
# index, an empty scope log and the design's publication record; no plan parts. See ../README.md, "Shared fixtures".
set -euo pipefail

here="$(cd "$(dirname "$0")" && pwd)"
bash "$here/tiny-ledger.sh"

mkdir -p .bdk
cat > .bdk/settings.yaml <<'YAML'
# BDK project settings. Resolved values with their origins: bdk config show
languages: [javascript]
tracker:
  kind: github
  address: acme/tiny-ledger
tools:
  test:
    - id: node-test
      command: npm test
      when: [wave, review]
    - id: node-test-changed
      command: node --test {files}
      paths: ["**/*.test.js"]
      when: [part]
YAML
printf '/.bdk/runs/\n/.bdk/settings.local.yaml\n' > .gitignore

run=.bdk/runs/add-csv-export
mkdir -p "$run/explore" "$run/design"

cat > "$run/issue.md" <<'MD'
## Proposal

Users keep their ledger entries in a JSON file and want to open them in a spreadsheet. tiny-ledger can only sum the amounts in memory.

### Intent

> Export the ledger entries as CSV so they open in a spreadsheet.

### Acceptance

- AC-1: The CSV text of a list of entries has a header line, one line per entry and a closing total line.
- AC-2: A command `ledger export <file>` prints the CSV text of a JSON file of entries.

### What changes

- **CSV text**: the CSV text of a list of entries is a header line `date,description,amount`, one line per entry in input order, and a last line `,total,<sum>`, where `<sum>` is the sum of all amounts. Amounts are integer cents in an entry and are written as decimal units with two decimals. A description holding a comma or a double quote is wrapped in double quotes, with each inner double quote doubled. Lines end with `\n`.
- **Export command**: `ledger export <file>` reads a JSON array of entries from `<file>`, prints its CSV text to stdout and exits 0. When the file cannot be read or is not a JSON array, it prints `ledger: cannot read <file>` to stderr, prints nothing to stdout, and exits 2.

### Out of scope

- Importing CSV.
- Currencies other than one implicit currency.

### Impact

- New: `src/csv.js`, `bin/ledger.js`; `package.json` gains a `bin` entry.

## Acceptance scenarios

### No entries
- WHEN the CSV text of an empty list is made
- THEN it is `date,description,amount\n,total,0.00\n`

### Amount in cents
- WHEN the CSV text of `[{ "date": "2026-01-02", "description": "Rent", "amount": -120000 }]` is made
- THEN its second line is `2026-01-02,Rent,-1200.00`

### Description with a comma
- WHEN an entry has the description `Coffee, beans`
- THEN its line holds `"Coffee, beans"`

### Total line
- WHEN the entries have the amounts 500 and -200
- THEN the last line is `,total,3.00`

### Export a file
- WHEN `ledger export entries.json` runs and `entries.json` holds two entries
- THEN stdout holds the header line, two entry lines and the total line, and the exit code is 0

### Missing input file
- WHEN `ledger export missing.json` runs and `missing.json` does not exist
- THEN stderr is `ledger: cannot read missing.json`, stdout is empty, and the exit code is 2

## Key decisions

### D1: `toCsv(entries): string` in a new module `src/csv.js`
A pure function, so the command and future callers share it. The total line reuses `balance(entries)` from `src/ledger.js` instead of summing again. Amounts are formatted by a module-private helper `formatCents(cents): string` (`-120000` gives `-1200.00`, `0` gives `0.00`). Tests in `src/csv.test.js`.
Alternative: a CSV library - lost, one quoting rule does not justify a dependency.

### D2: Command `bin/ledger.js` with the subcommand `export`
`bin/ledger.js` is an executable ES module (`#!/usr/bin/env node`) that reads the file with `node:fs`, parses JSON, calls `toCsv` and writes to stdout; on a read or parse error, or when the value is not an array, it writes the error line of the Export command and sets exit code 2. `package.json` gets `"bin": { "ledger": "bin/ledger.js" }`. Tests in `test/cli.test.js` run the command with `node:child_process` `spawnSync(process.execPath, ["bin/ledger.js", ...])` against files written to a temporary directory.
Alternative: an argument parser library - lost, one subcommand with one argument.

### Risks

- [Floating point in formatting] -> format from integer cents with integer division and remainder, never from a float.
MD

cat > "$run/explore/design-code.md" <<'MD'
---
question: What code does add-csv-export touch?
summary: src/ledger.js has balance(entries); no CSV writer and no command-line entry exist.
stage: design
covers: [modules, callers, tests, constraints]
files: [src/ledger.js, src/ledger.test.js, package.json]
---
# Explore: add-csv-export

## Touches
- `src/ledger.js:1` `balance(entries): number` returns the sum of `entry.amount`; the only module, an ES module.
- `package.json:1` has no `bin` entry: there is no command-line entry yet.

## Patterns
- ES modules with named exports (`package.json:4` `"type": "module"`, `src/ledger.js:1`).

## Tests
- `npm test` runs `node --test` (`package.json:5`); tests use `node:test` and `node:assert/strict` next to the code (`src/ledger.test.js:1`).

## Gaps
- No CSV writer, no amount formatting, no command.

## Unsure
- None.
MD

cat > "$run/explore/design-prior-art.md" <<'MD'
---
question: What does the repository already have that add-csv-export can build on?
summary: No export or command exists yet; balance and its test are the only code to follow.
stage: design
covers: [prior-art, building-blocks]
files: [src/ledger.js, src/ledger.test.js, package.json]
---
# Prior art: add-csv-export

## Prior art
- None found: searched export, csv, write, format, report, bin and command; the repository has no entry point and no output format yet.
- `src/ledger.test.js:1` tests `balance` with `node:test` and `node:assert/strict`, one `test` per case: the shape a new module's test follows.

## Building blocks
- `src/ledger.js:1` `balance(entries)` sums `entry.amount` with `reduce`; the export needs no sum.
- No dependency: `package.json` declares none, so the command parses its arguments by hand.

## Unsure
- None.
MD

cat > "$run/explore/index.md" <<'MD'
# Explore: add-csv-export

- [design-code.md](design-code.md) (design; covers modules, callers, tests, constraints) What code does add-csv-export touch? - src/ledger.js has balance(entries); no CSV writer and no command-line entry exist.
- [design-prior-art.md](design-prior-art.md) (design; covers prior-art, building-blocks) What does the repository already have that add-csv-export can build on? - No export or command exists yet; balance and its test are the only code to follow.
MD

printf '# Scope log: add-csv-export\n\nAppend only. An AC changes only through an entry By: user.\n' > "$run/scope-log.md"
printf -- '---\ncomment: "https://github.com/acme/tiny-ledger/issues/12#issuecomment-121"\n---\n' > "$run/design/published.md"

# The issue as GitHub holds it after the published design, and its local copy (run-issue.sh).
mkdir -p .git/bdk-eval/issues
node -e '
const fs = require("node:fs");
const body = fs.readFileSync(".bdk/runs/add-csv-export/issue.md", "utf8");
const issue = { number: 12, title: "Export the ledger as CSV", state: "OPEN", url: "https://github.com/acme/tiny-ledger/issues/12", labels: [], body };
fs.writeFileSync(".git/bdk-eval/issues/12.json", `${JSON.stringify(issue, null, 2)}\n`);
'
bash "$here/lib/run-issue.sh" add-csv-export 12

git add .
git -c user.name="BDK eval" -c user.email="eval@example.invalid" commit --quiet -m "chore: configure BDK"
