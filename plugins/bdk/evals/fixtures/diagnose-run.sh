#!/usr/bin/env bash
# Shared fixture: tally-bug.sh after one recorded `/bdk:debug` run of the crash (the `debug-fix`
# case, Claude Code 2.1.295). The branch `fix-total-crash` holds the run's fix commit, the run
# files are in .bdk/runs/fix-total-crash/ (the fix Change's issue.md, issue 1 of the stand-in's
# store, and plan part 01 in the current layout), and the session's transcripts, trimmed line for
# line by diagnose-run/trim.ts, are in .git/bdk-eval/transcripts/. The transcripts are a recording
# and keep the paths of the run as it happened. See ../README.md, "Shared fixtures".
set -euo pipefail

here="$(cd "$(dirname "$0")" && pwd)"
bash "$here/tally-bug.sh"

cat > .bdk/settings.local.yaml <<'YAML'
policy:
  gates:
    design: auto
    review: auto
execution:
  lead: foreground
YAML

git checkout --quiet -b fix-total-crash
git am --quiet "$here"/diagnose-run/patches/*.patch

mkdir -p .bdk/runs .git/bdk-eval
cp -R "$here/diagnose-run/runs/fix-total-crash" .bdk/runs/
cp -R "$here/diagnose-run/transcripts" .git/bdk-eval/transcripts
node -e '
const fs = require("node:fs");
const body = fs.readFileSync(".bdk/runs/fix-total-crash/issue.md", "utf8");
const issue = { number: 1, title: "tally total crashes after tally add", state: "OPEN", url: "https://github.com/acme/tally/issues/1", labels: [], body };
fs.writeFileSync(".git/bdk-eval/issues/1.json", `${JSON.stringify(issue, null, 2)}\n`);
'
bash "$here/lib/run-issue.sh" fix-total-crash 1
