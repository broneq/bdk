#!/usr/bin/env bash
# tiny-ledger configured for BDK, with a GLOSSARY.md at the default path that defines Entry,
# Balance and Account and avoids "transaction".
set -euo pipefail
bash "$(dirname "$0")/../fixtures/tiny-ledger-bdk.sh"
cat > GLOSSARY.md <<'MD'
# Ledger

Keeps the money a household records and tells what is left.

## Language

**Entry**:
One amount of money recorded in an **Account**: positive for income, negative for an expense.
_Avoid_: Transaction, record, line item

**Account**:
A named pot of money, such as a bank account or a wallet, that holds **Entries**.
_Avoid_: Wallet, pot

**Balance**:
The sum of all **Entries** of an **Account**.
_Avoid_: Total, amount left
MD
git add GLOSSARY.md
git -c user.name="BDK eval" -c user.email="eval@example.invalid" commit --quiet -m "docs: glossary"
