#!/usr/bin/env bash
# The ledger CLI of setup-node-cli, upgraded from BDK v2: .gitignore holds the v2 /.bdk/ rule.
# One more commit.
set -euo pipefail
bash "$(dirname "$0")/../setup-node-cli/scaffold.sh"

printf 'node_modules/\n/.bdk/\n' > .gitignore

git add .
git -c user.name="BDK eval" -c user.email="eval@example.invalid" commit --quiet -m "chore: the v2 ignore rule"

# Local scratch content the v2 rule hid, untracked: it must stay ignored once the rule goes.
mkdir -p .bdk/notes
printf 'local notes\n' > .bdk/notes/todo.md
