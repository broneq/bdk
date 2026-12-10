#!/usr/bin/env bash
# ledger-designed.sh, a draft design of add-csv-export not checked yet, with its living
# documentation section, so the one verifier pass the call without a revision request starts can
# pass. Questions are decided and recorded: revisions need no answer from the user.
set -euo pipefail
bash "$(dirname "$0")/../fixtures/ledger-designed.sh"
cat >> .bdk/runs/add-csv-export/issue.md <<'MD'

### Living documentation

- None.
MD
cat >> .bdk/settings.yaml <<'YAML'
policy:
  questions: decide-and-record
YAML
git add .
git -c user.name="BDK eval" -c user.email="eval@example.invalid" commit --quiet -m "docs: draft design of add-csv-export"
