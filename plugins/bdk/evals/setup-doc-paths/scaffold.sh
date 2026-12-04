#!/usr/bin/env bash
set -euo pipefail
bash "$(dirname "$0")/../fixtures/tiny-ledger.sh"
# ADRs kept flat in doc/decisions/ with a hand-written index, a glossary under docs/, and a
# GitHub origin remote (never fetched: setup reads only its URL).
mkdir -p doc/decisions docs
cat > doc/decisions/0001-keep-the-ledger-in-memory.md <<'MD'
# 1. Keep the ledger in memory

Date: 2026-03-02

## Status

Accepted

## Decision

The ledger holds its entries in memory; persistence is out of scope.
MD
cat > doc/decisions/0002-amounts-in-cents.md <<'MD'
# 2. Amounts in cents

Date: 2026-04-11

## Status

Accepted

## Decision

Amounts are integers in cents, so sums never round.
MD
cat > doc/decisions/README.md <<'MD'
# Decisions

- [1. Keep the ledger in memory](0001-keep-the-ledger-in-memory.md)
- [2. Amounts in cents](0002-amounts-in-cents.md)
MD
cat > docs/glossary.md <<'MD'
# Glossary

**Entry**: one income or expense, with a signed amount in cents.
_Avoid_: transaction, record
MD
git remote add origin git@github.com:acme/ledger.git
git add .
git -c user.name="BDK eval" -c user.email="eval@example.invalid" commit --quiet -m "docs: decisions and glossary"
