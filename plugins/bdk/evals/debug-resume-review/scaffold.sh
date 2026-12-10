#!/usr/bin/env bash
# The recorded debug-fix run of diagnose-run.sh, cut back to where execute ended: the diagnosis,
# the fix Change published on its issue, the fix committed on fix-total-crash, execute/result.md
# with Status: done, and no review yet. The review gate auto and the lead in the foreground, as in
# debug-fix. The recording predates ADR-0041: its fix gate file becomes the publication records.
set -euo pipefail
bash "$(dirname "$0")/../fixtures/diagnose-run.sh"
run=.bdk/runs/fix-total-crash
rm -rf "$run/review" "$run/checks/round-1" "$run/checks/round-1.json" "$run/debug/result.md" "$run/debug/gate.md" .git/bdk-eval/transcripts
mkdir -p "$run/design"
printf -- '---\ncomment: "https://github.com/acme/tally/issues/1#issuecomment-11"\n---\n' >"$run/design/published.md"
printf -- '---\ncomment: "https://github.com/acme/tally/issues/1#issuecomment-12"\n---\n' >"$run/plan/published.md"
