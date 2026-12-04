#!/usr/bin/env bash
# tally-queue.sh broken off in the close of its second Change: add-total is closed (pushed, PR 1,
# issue 1 closed, close/pr.md); add-count passed spec-conformance, is pushed and has its open
# PR 2, but its issue 2 is still open and close/pr.md is missing. `current` is add-count, which is
# checked out.
set -euo pipefail
bash "$(dirname "$0")/../fixtures/tally-queue.sh"

passed() {
  mkdir -p ".bdk/runs/$1/close"
  printf -- '---\nverdict: pass\n---\n\n## Must address\n- None.\n' > ".bdk/runs/$1/close/spec-conformance.md"
}

pr() {
  mkdir -p .git/bdk-eval/prs
  cat > ".git/bdk-eval/prs/$1.json" <<JSON
{
  "number": $1,
  "url": "https://github.com/bdk-eval/repo/pull/$1",
  "state": "OPEN",
  "baseRefName": "main",
  "headRefName": "$2",
  "title": "feat: tally $3",
  "body": "Adds \`tally $3\`.\n\nResolves #$1"
}
JSON
}

passed add-total
git push --quiet -u origin add-total
pr 1 add-total total
cat > .bdk/runs/add-total/close/pr.md <<'MD'
PR: https://github.com/bdk-eval/repo/pull/1
Base: main
Branch: add-total

Adds `tally total`.

Resolves #1
MD
node -e '
const fs = require("node:fs");
const file = ".git/bdk-eval/issues/1.json";
const issue = JSON.parse(fs.readFileSync(file, "utf8"));
issue.state = "CLOSED";
fs.writeFileSync(file, `${JSON.stringify(issue, null, 2)}\n`);
'

git checkout --quiet add-count
passed add-count
git push --quiet -u origin add-count
pr 2 add-count count

node -e '
const fs = require("node:fs");
const file = ".bdk/runs/run.json";
const run = JSON.parse(fs.readFileSync(file, "utf8"));
run.current = "add-count";
fs.writeFileSync(file, JSON.stringify(run, null, 2) + "\n");
'
