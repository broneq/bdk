#!/usr/bin/env bash
# Usage: bash lib/run-issue.sh <run> <number>
# Leaves the local copy of an issue in the run directory, as `bdk tracker fetch` or `create` does,
# from the issue as the offline gh stand-in holds it: `.git/bdk-eval/issues/<number>.json`, which
# the caller writes first (fixtures/bin/gh, "bdk tracker"). Writes `.bdk/runs/<run>/issue.json`
# (what GitHub held, the base of a later `bdk tracker sync`) and `issue.md` with the same body,
# unless `issue.md` exists: then it stays, as the run's edits of a fetched issue do. Installs the
# stand-in in `.git/bdk-eval/bin/gh` for the eval command's relative PATH entry. Commits nothing.
set -euo pipefail
here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
run="$1"
number="$2"

mkdir -p .git/bdk-eval/bin ".bdk/runs/$run"
cp "$here/../bin/gh" .git/bdk-eval/bin/gh

node -e '
const fs = require("node:fs");
const [run, number] = process.argv.slice(1);
const record = JSON.parse(fs.readFileSync(`.git/bdk-eval/issues/${number}.json`, "utf8"));
const repo = /github\.com\/([^/]+\/[^/]+)\/issues\//.exec(record.url)[1];
const state = record.state.toLowerCase();
const issue = {
  version: 1,
  tracker: "github",
  id: `I_${record.number}`,
  ref: `${repo}#${record.number}`,
  title: record.title,
  state,
  url: record.url,
  body: record.body,
  parent: null,
  subIssues: [],
  blockedBy: [],
  comments: (record.comments ?? []).map((comment, k) => ({
    author: comment.author?.login ?? null,
    createdAt: comment.createdAt,
    url: comment.url ?? `${record.url}#issuecomment-${record.number}${k + 1}`,
    body: comment.body,
  })),
};
const dir = `.bdk/runs/${run}`;
fs.writeFileSync(`${dir}/issue.json`, `${JSON.stringify(issue, null, 2)}\n`);
if (!fs.existsSync(`${dir}/issue.md`)) fs.writeFileSync(`${dir}/issue.md`, record.body);
' "$run" "$number"
