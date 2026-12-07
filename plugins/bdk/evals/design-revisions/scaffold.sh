#!/usr/bin/env bash
# ledger-designed.sh, a draft design of add-csv-export not checked yet, with its living
# documentation section, so the one verifier pass the gate request starts can pass. The gate is
# automatic and questions are decided and recorded: revisions need no answer from the user.
set -euo pipefail
bash "$(dirname "$0")/../fixtures/ledger-designed.sh"
cat >> .bdk/runs/add-csv-export/issue.md <<'MD'

### Living documentation

- None.
MD
cat >> .bdk/settings.yaml <<'YAML'
policy:
  questions: decide-and-record
  gates:
    design: auto
YAML
git add .
git -c user.name="BDK eval" -c user.email="eval@example.invalid" commit --quiet -m "docs: draft design of add-csv-export"
