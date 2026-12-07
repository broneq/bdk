#!/usr/bin/env bash
# tiny-ledger configured for BDK on `main`, a bare `origin` inside the workspace, the offline gh
# stand-in and one open issue, 3 (an entry without an amount counts as 0), which leaves nothing
# open. Questions are decided and recorded, so propose chooses a light design; the design gate is
# manual, so the run stops at the one gate of the light design, after the plan. No run yet.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
bash "$here/../fixtures/tiny-ledger-bdk.sh"

git init --quiet --bare .git/bdk-eval/remote.git
git remote add origin ./.git/bdk-eval/remote.git
git config remote.origin.receivepack "$(git --exec-path)/git-receive-pack"
git push --quiet origin main
git fetch --quiet origin
git symbolic-ref refs/remotes/origin/HEAD refs/remotes/origin/main

mkdir -p .git/bdk-eval/bin .git/bdk-eval/issues
cp "$here/../fixtures/bin/gh" .git/bdk-eval/bin/gh
cat > .git/bdk-eval/issues/3.json <<'JSON'
{
  "number": 3,
  "title": "Count an entry without an amount as 0",
  "state": "OPEN",
  "url": "https://github.com/acme/tiny-ledger/issues/3",
  "labels": [],
  "body": "## Goal\n`balance(entries)` counts an entry without an `amount` as 0, so one entry missing its amount no longer turns the whole balance into `NaN`.\n\n## Acceptance signal\n- `balance([{ amount: 5 }, {}])` returns 5.\n- The balance of entries that all have amounts stays as it is.\n\n## Out of scope\n- Amounts that are not numbers, such as strings.\n\n## Dependencies\nNone.",
  "blockedBy": []
}
JSON
cat >> .bdk/settings.yaml <<'YAML'
policy:
  questions: decide-and-record
  gates:
    design: manual
YAML
git add .bdk/settings.yaml
git -c user.name="BDK eval" -c user.email="eval@example.invalid" commit --quiet -m "chore: decide and record, manual design gate"
