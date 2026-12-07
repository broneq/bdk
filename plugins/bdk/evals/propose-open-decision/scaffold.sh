#!/usr/bin/env bash
# tiny-ledger configured for BDK (the GitHub tracker acme/tiny-ledger) with questions decided and
# recorded, and the offline gh stand-in in .git/bdk-eval/, which answers the `bdk tracker create`
# of the run with issue 1.
set -euo pipefail
bash "$(dirname "$0")/../fixtures/tiny-ledger-bdk.sh"
mkdir -p .git/bdk-eval/bin .git/bdk-eval/issues
cp "$(dirname "$0")/../fixtures/bin/gh" .git/bdk-eval/bin/gh
cat >> .bdk/settings.yaml <<'YAML'
policy:
  questions: decide-and-record
YAML
git add .bdk/settings.yaml
git -c user.name="BDK eval" -c user.email="eval@example.invalid" commit --quiet -m "chore: decide and record"
