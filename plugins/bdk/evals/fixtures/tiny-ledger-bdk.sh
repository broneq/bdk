#!/usr/bin/env bash
# Shared fixture: tiny-ledger configured for BDK, as /bdk:setup leaves a project - settings with
# the GitHub tracker acme/tiny-ledger (the offline gh stand-in answers it when a case scaffold
# installs fixtures/bin/gh). One more commit on top of tiny-ledger.sh. For cases of blocks that
# need a configured project.
set -euo pipefail
here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
bash "$here/tiny-ledger.sh"

mkdir -p .bdk
cat > .bdk/settings.yaml <<'YAML'
# BDK project settings. Resolved values with their origins: bdk config show
languages: [javascript]
tracker:
  kind: github
  address: acme/tiny-ledger
tools:
  test:
    - id: node-test
      command: npm test
      when: [wave, review]
    - id: node-test-changed
      command: node --test {files}
      paths: ["**/*.test.js"]
      when: [part]
YAML

cat > .gitignore <<'TXT'
/.bdk/runs/
/.bdk/settings.local.yaml
TXT

git add .
git -c user.name="BDK eval" -c user.email="eval@example.invalid" commit --quiet -m "chore: configure BDK"
