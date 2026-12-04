#!/usr/bin/env bash
# Shared fixture: tally-change.sh after review, ready to close. The branch `add-total` holds
# conforming code for the Change `add-total` (issue 1, open); `origin` is a bare repository inside the workspace
# (.git/bdk-eval/remote.git) holding `main`, with `origin/HEAD` set, so `git push` works offline.
# The run files hold a review round without blockers, recorded at the branch head, whose spec
# check and E2E run passed; the offline gh stand-in is in .git/bdk-eval/bin/gh. See ../README.md, "Shared fixtures".
set -euo pipefail

here="$(cd "$(dirname "$0")" && pwd)"
bash "$here/tally-change.sh"

git init --quiet --bare .git/bdk-eval/remote.git
git remote add origin ./.git/bdk-eval/remote.git
# A push to a local remote runs git-receive-pack. On a Mac without Homebrew git, /usr/bin's
# shims fail in the run's sandbox ("Host limits"), so name the real binary by its full path.
git config remote.origin.receivepack "$(git --exec-path)/git-receive-pack"
git push --quiet origin main
git fetch --quiet origin
git symbolic-ref refs/remotes/origin/HEAD refs/remotes/origin/main

# Run files, as the earlier stages write them (ignored by git).
runs=.bdk/runs/add-total
mkdir -p "$runs/review/round-1/e2e"
: > "$runs/review/round-1/findings.jsonl"
cat > "$runs/review/round-1/review.md" <<'MD'
# Review round 1: add-total

No blockers. 0 findings.
MD

cat > "$runs/review/round-1/e2e/verdict.md" <<'MD'
Verdict: PASS

## see-the-total
- pass: main (main, issue.md:16) - see-the-total--main.md
- pass: empty-ledger (variant, issue.md:16) - see-the-total--empty-ledger.md
- pass: repeated-total (break, issue.md:16) - see-the-total--repeated-total.md

## read-the-usage
- pass: main (main, issue.md:17) - read-the-usage--main.md
- pass: unknown-command (break, issue.md:17) - read-the-usage--unknown-command.md

## Not a user process
- None.
MD
path() {
  cat > "$runs/review/round-1/e2e/$1--$2.md" <<MD
Result: pass
Process: $1
Path: $2 ($3)
Proposal: .bdk/runs/add-total/issue.md:$4 - $5
Item: cli (cli)

## Steps
1. $6

## Expected
$7

## Observed
$7
MD
}
total='New command `tally total`.'
usage='The usage line names `tally total`.'
path see-the-total main main 16 "$total" '`tally add 5`, `tally add 2.5`, `tally total` in a fresh directory -> exit 0' '`Total: 7.50`, exit 0'
path see-the-total empty-ledger variant 16 "$total" '`tally total` in a fresh directory -> exit 0' '`Total: 0.00`, exit 0'
path see-the-total repeated-total break 16 "$total" '`tally add 5`, `tally total`, `tally total` in a fresh directory -> exit 0 twice' '`Total: 5.00` both times, exit 0; the ledger still holds one amount'
path read-the-usage main main 17 "$usage" '`tally --help` -> exit 0' '`usage: tally add <amount> | tally total`, exit 0'
path read-the-usage unknown-command break 17 "$usage" '`tally frobnicate` -> exit 2' 'the usage line, exit 2'

# Round 1 as `bdk git groups main --plan .bdk/runs/add-total/plan/parts --record <round>` recorded
# it, at the branch head, and its spec check (`/bdk:spec-conformance --round`) passed. A case that
# commits after this fixture makes close check the whole Change again (ADR-0015).
BASE=$(git rev-parse main)
HEAD=$(git rev-parse HEAD)
cat > "$runs/review/round-1/groups.json" <<JSON
{"base":"main","anchor":{"kind":"base","sha":"$BASE"},"head":"$HEAD","range":"$BASE..$HEAD","files":["bin/tally.js"],"binary":[],"deleted":[],"dirty":[],"tests":[],"testsOnly":false,"groups":[{"id":"p01","kind":"part","part":"01","files":["bin/tally.js"]},{"id":"integration","kind":"integration","files":["bin/tally.js"]}]}
JSON
ISSUE_HASH=$(git hash-object "$runs/issue.md")
cat > "$runs/review/round-1/spec-conformance.md" <<MD
---
verdict: pass
---

## Must address
- None.

## Should consider
- None.

## Living documentation
- None.

## Checked
- "Total of added amounts": bin/tally.js:17 sums the loaded amounts and prints \`Total: 7.50\` for 5 and 2.5, exit 0.
- "Empty ledger": bin/tally.js:10 load() returns [] without ledger.json; bin/tally.js:18 prints \`Total: 0.00\`, exit 0.
- "Help": bin/tally.js:20 prints USAGE \`usage: tally add <amount> | tally total\`, exit 0 for --help.
- "Unknown command": bin/tally.js:21 prints USAGE and exits 2.
- AC-1: met by "Total of added amounts" and "Empty ledger".
- AC-2: met by "Help".
- D1 (command in bin/tally.js): bin/tally.js:16 is one more branch of the switch and reads with load().
- E2E: not read (round check)
- Spec read: issue.md $ISSUE_HASH, scope-log.md none
MD
