#!/usr/bin/env bash
# tiny-ledger configured for BDK, with docs.glossary set to docs/glossary.md and no glossary yet.
set -euo pipefail
bash "$(dirname "$0")/../fixtures/tiny-ledger-bdk.sh"
cat >> .bdk/settings.yaml <<'YAML'
docs:
  glossary: docs/glossary.md
YAML
git add .bdk/settings.yaml
git -c user.name="BDK eval" -c user.email="eval@example.invalid" commit --quiet -m "chore: glossary path"
