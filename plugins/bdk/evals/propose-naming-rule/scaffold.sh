#!/usr/bin/env bash
# propose-from-issue plus a naming rule in the project's CLAUDE.md: Changes are named v3-<N>-<slug>.
set -euo pipefail
bash "$(dirname "$0")/../propose-from-issue/scaffold.sh"

cat > CLAUDE.md <<'MD'
# tiny-ledger

- A change is named `v3-<N>-<slug>`, where N is the tracking issue number (e.g. v3-17-add-tags).
MD
git add CLAUDE.md
git -c user.name="BDK eval" -c user.email="eval@example.invalid" commit --quiet -m "chore: change naming rule"
