#!/usr/bin/env bash
# Round 1 of add-total with the two spec-conformance findings of the round, leveled blocker and decided fix.
set -euo pipefail
bash "$(dirname "$0")/../fixtures/tally-ledger-path.sh"
cat > .bdk/runs/add-total/review/round-1/findings.jsonl <<'JSONL'
{"type":"finding","id":"f-4b2e91c07a35","source":"spec-conformance","summary":"No scenario of the issue lists the error tally add prints for a bad amount","file":".bdk/runs/add-total/issue.md","line":21,"evidence":"tally add abc prints `tally: not an amount: abc` to stderr and exits 1 (bin/tally.js:19-20); no scenario or key decision of the issue describes it. The proposal asks for this one-line error (issue.md:21), so the scenarios are the side that is missing it."}
{"type":"finding","id":"f-d817a3c5e260","source":"spec-conformance","summary":"An absolute TALLY_LEDGER path is read under the current directory","file":"bin/tally.js","line":6,"evidence":"Key decision D2 and AC-3 of the issue say TALLY_LEDGER is a path absolute or relative to the current directory. bin/tally.js:6 joins it to process.cwd(), so TALLY_LEDGER=/tmp/ledger.json tally add 5 writes <cwd>/tmp/ledger.json (or fails with ENOENT). The proposal asks for absolute paths, so the code is the side that disagrees."}
JSONL
cat >> .bdk/runs/add-total/review/round-1/findings.jsonl <<'JSONL'
{"type":"level","id":"f-4b2e91c07a35","level":"blocker","reason":"The issue would not describe the product once closed: close refuses it."}
{"type":"level","id":"f-d817a3c5e260","level":"blocker","reason":"Breaks AC-3 and decision D2 for an absolute path."}
{"type":"decision","id":"f-4b2e91c07a35","decision":"fix","reason":"policy.gates.review auto: blocker"}
{"type":"decision","id":"f-d817a3c5e260","decision":"fix","reason":"policy.gates.review auto: blocker"}
JSONL
