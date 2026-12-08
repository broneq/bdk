#!/usr/bin/env bash
# The explored show-spent: a new public expenses endpoint and what is left of the limit in
# GET /budgets/:month, which the released mobile app reads; questions decided and recorded.
set -euo pipefail
bash "$(dirname "$0")/../fixtures/budget-spent-explored.sh"
cat >> .bdk/settings.yaml <<'YAML'
policy:
  questions: decide-and-record
YAML
git add .
git -c user.name="BDK eval" -c user.email="eval@example.invalid" commit --quiet -m "chore: decide and record design questions"
