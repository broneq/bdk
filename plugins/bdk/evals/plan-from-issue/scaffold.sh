#!/usr/bin/env bash
# intake-from-issue: tiny-ledger configured for BDK and issue 42 with an acceptance criteria
# checklist and implementation notes, which /bdk:plan #42 opens with intake and plans from.
set -euo pipefail
bash "$(dirname "$0")/../intake-from-issue/scaffold.sh"
