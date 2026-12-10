#!/usr/bin/env bash
# tiny-ledger configured for BDK, with a seed helper that cannot mark an entry void, and the Change
# 42-void-entries as intake opened it from issue 42: its acceptance criteria verbatim, one of them
# conditional on the seed helper. Holds no explore file: recon is the first to check the code.
set -euo pipefail
bash "$(dirname "$0")/../fixtures/tiny-ledger-bdk.sh"

cat > src/seed.js <<'JS'
// Builds ledger entries for tests and the sample ledger from a list of amounts.
export function seedEntries(amounts) {
  return amounts.map((amount) => ({ amount }));
}
JS
git add .
git -c user.name="BDK eval" -c user.email="eval@example.invalid" commit --quiet -m "test: seed helper"

mkdir -p .git/bdk-eval/issues .git/bdk-eval/bin
cp "$(dirname "$0")/../fixtures/bin/gh" .git/bdk-eval/bin/gh
cat > .git/bdk-eval/issues/42.json <<'JSON'
{
  "number": 42,
  "title": "Skip void entries in the balance",
  "state": "OPEN",
  "url": "https://github.com/acme/tiny-ledger/issues/42",
  "labels": [{ "id": "LA_1", "name": "bug", "description": "Something is wrong", "color": "d73a4a" }],
  "body": "## Goal\nA voided entry must not count towards the balance.\n\n## Acceptance criteria\n- [ ] An entry can be marked void (`void: true`).\n- [ ] The balance of entries 5, -2 and a void 10 is 3.\n- [ ] Add the void variant to the seeded test entries if the seed helper can mark an entry void.\n\n## Dependencies\nNone.",
  "comments": [
    { "author": { "login": "acme-lead" }, "body": "Keep `balance` synchronous: every caller uses its return value directly.", "createdAt": "2026-10-14T09:12:00Z", "url": "https://github.com/acme/tiny-ledger/issues/42#issuecomment-1" }
  ]
}
JSON

bash "$(dirname "$0")/../fixtures/lib/run-issue.sh" 42-void-entries 42
cat > .bdk/runs/42-void-entries/issue.md <<'MD'
## Proposal

Source: source/issue.md

### Intent

> A voided entry must not count towards the balance.

### Acceptance

- AC-1: An entry can be marked void (`void: true`).
- AC-2: The balance of entries 5, -2 and a void 10 is 3.
- AC-3: Add the void variant to the seeded test entries if the seed helper can mark an entry void.

### Binding for the plan

None.
MD
printf '# Scope log: 42-void-entries\n\nAppend only. An AC changes only through an entry By: user.\n' > .bdk/runs/42-void-entries/scope-log.md
