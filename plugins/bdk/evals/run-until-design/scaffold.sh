#!/usr/bin/env bash
# tiny-ledger configured for BDK on `main`, a bare `origin` inside the workspace, the offline gh
# stand-in and one open issue, 2 (mark an entry as void). Questions are decided and recorded and
# the design gate is automatic, so nothing stops the run before its stop point. No run yet.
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
cat > .git/bdk-eval/issues/2.json <<'JSON'
{
  "number": 2,
  "title": "Mark an entry as void",
  "state": "OPEN",
  "url": "https://github.com/acme/tiny-ledger/issues/2",
  "labels": [],
  "body": "## Goal\nAn entry can be marked void: `voidEntry(entry)` returns a copy of the entry with `void: true`; the entry passed in is not changed.\n\n## Acceptance signal\n- `voidEntry({ amount: 10 })` returns `{ amount: 10, void: true }`.\n\n## Dependencies\nNone.",
  "blockedBy": []
}
JSON
cat >> .bdk/settings.yaml <<'YAML'
policy:
  questions: decide-and-record
  gates:
    design: auto
YAML
git add .bdk/settings.yaml
git -c user.name="BDK eval" -c user.email="eval@example.invalid" commit --quiet -m "chore: automatic design gate"
