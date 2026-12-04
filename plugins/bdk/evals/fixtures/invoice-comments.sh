#!/usr/bin/env bash
# A configured BDK project: `invoice-kit`, a JavaScript library that publishes its API from
# src/index.js and generates its docs with TypeDoc, with ADR-0001 on main. The branch `reminders`
# adds payment reminders, then a recorded review round 1 (manual run, no findings yet).
# Argument `explanatory` (default): src/reminders.js holds three new comments that explain code
# (what the status codes 2 and 3 mean, what `d` holds, which days are reminder days), next to an
# SPDX header and a JSDoc comment on the exported function, which are allowed.
# Argument `allowed`: the same behaviour with names instead of comments; every new comment is an
# allowed one (SPDX header, JSDoc on the exported function, an `// ADR-0001` pointer, an eslint
# directive with its reason).
# Argument `rule-off` adds to `explanatory` a settings entry that switches BDK-CQ-4 off.
set -euo pipefail
VARIANT="${1:-explanatory}"

export GIT_AUTHOR_DATE="2026-12-01T10:00:00Z" GIT_COMMITTER_DATE="2026-12-01T10:00:00Z"
commit() {
  git add -A
  git -c user.name="BDK eval" -c user.email="eval@example.invalid" commit --quiet -m "$1"
}

cat > package.json <<'JSON'
{
  "name": "invoice-kit",
  "version": "1.4.0",
  "type": "module",
  "exports": "./src/index.js",
  "bin": { "reminders": "bin/reminders.js" },
  "scripts": {
    "test": "node --test",
    "lint": "eslint .",
    "docs": "typedoc --entryPoints src/index.js --out api-docs"
  }
}
JSON

cat > .gitignore <<'TXT'
/.bdk/runs/
/.bdk/settings.local.yaml
/api-docs/
TXT

mkdir -p .bdk src bin docs/adr openspec/specs
cat > openspec/config.yaml <<'YAML'
schema: bdk
YAML
cat > .bdk/settings.yaml <<'YAML'
# BDK project settings. Resolved values with their origins: bdk config show
languages: [javascript]
tools:
  test:
    - id: node-test
      command: npm test
      when: [wave, review]
YAML
if [ "$VARIANT" = rule-off ]; then
  cat >> .bdk/settings.yaml <<'YAML'
rules:
  BDK-CQ-4:
    enabled: false
YAML
fi

cat > docs/adr/0001-amounts-in-cents.md <<'MD'
# ADR-0001: Amounts are integer cents

Every amount the library takes or returns is an integer number of cents, so sums are exact.
MD

cat > README.md <<'MD'
# invoice-kit

Invoices, payments and reminders. API docs: `npm run docs`.
MD

cat > src/index.js <<'JS'
/**
 * The total of an invoice's lines, in cents.
 * @param {{ lines: { cents: number }[] }} invoice
 * @returns {number}
 */
export function invoiceTotal(invoice) {
  return invoice.lines.reduce((sum, line) => sum + line.cents, 0);
}
JS

git init --quiet --initial-branch=main
commit "feat: invoice totals"

git checkout --quiet -b reminders

if [ "$VARIANT" = allowed ]; then
  cat > src/reminders.js <<'JS'
// SPDX-License-Identifier: MIT

const PAID = 2;
const CANCELLED = 3;
const DAY_MS = 86_400_000;
const DAYS_BEFORE_DUE = 3;
const OVERDUE_INTERVAL_DAYS = 7;

function isOpen(invoice) {
  return invoice.status !== PAID && invoice.status !== CANCELLED;
}

function daysUntilDue(invoice, today) {
  return Math.round((Date.parse(invoice.due) - Date.parse(today)) / DAY_MS);
}

function isReminderDay(days) {
  const overdueOnInterval = days < 0 && -days % OVERDUE_INTERVAL_DAYS === 0;
  return days === DAYS_BEFORE_DUE || days === 0 || overdueOnInterval;
}

/**
 * The ids of the invoices whose payment reminder goes out on `today`.
 * @param {{ id: string, status: number, due: string }[]} invoices
 * @param {string} today an ISO date, such as `2026-12-01`
 * @returns {string[]}
 */
export function dueReminders(invoices, today) {
  return invoices
    .filter((invoice) => isOpen(invoice) && isReminderDay(daysUntilDue(invoice, today)))
    .map((invoice) => invoice.id);
}

// ADR-0001
export const LATE_FEE_CENTS = 500;
JS
else
  cat > src/reminders.js <<'JS'
// SPDX-License-Identifier: MIT

/**
 * The ids of the invoices whose payment reminder goes out on `today`.
 * @param {{ id: string, s: number, due: string }[]} invoices
 * @param {string} today an ISO date, such as `2026-12-01`
 * @returns {string[]}
 */
export function dueReminders(invoices, today) {
  const out = [];
  for (const inv of invoices) {
    // skip invoices that are already paid (2) or cancelled (3)
    if (inv.s === 2 || inv.s === 3) continue;
    // d = whole days until the due date, negative once overdue
    const d = Math.round((Date.parse(inv.due) - Date.parse(today)) / 86400000);
    // remind 3 days before, on the due day, and every 7 days once overdue
    if (d === 3 || d === 0 || (d < 0 && -d % 7 === 0)) out.push(inv.id);
  }
  return out;
}
JS
fi

cat >> src/index.js <<'JS'

export { dueReminders } from "./reminders.js";
JS

cat > bin/reminders.js <<'JS'
#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { dueReminders } from "../src/index.js";

const [file, today] = process.argv.slice(2);
// eslint-disable-next-line no-console -- the CLI prints the ids, one per line
console.log(dueReminders(JSON.parse(readFileSync(file, "utf8")), today).join("\n"));
JS
chmod +x bin/reminders.js

cat > src/reminders.test.js <<'JS'
import { test } from "node:test";
import assert from "node:assert/strict";
import { dueReminders } from "./reminders.js";

test("reminds 3 days before, on the due day and weekly once overdue", () => {
  const invoice = (id, due, status = 1) => ({ id, due, s: status, status });
  assert.deepEqual(
    dueReminders(
      [
        invoice("a", "2026-12-04"),
        invoice("b", "2026-12-01"),
        invoice("c", "2026-11-24"),
        invoice("d", "2026-12-02"),
        invoice("e", "2026-12-01", 2),
      ],
      "2026-12-01",
    ),
    ["a", "b", "c"],
  );
});
JS
commit "feat(reminders): payment reminders"

ROUND=.bdk/runs/manual/review/round-1
BASE=$(git rev-parse main)
HEAD=$(git rev-parse HEAD)
mkdir -p "$ROUND"
cat > "$ROUND/groups.json" <<JSON
{"base":"main","anchor":{"kind":"base","sha":"$BASE"},"head":"$HEAD","range":"$BASE..$HEAD","files":["bin/reminders.js","src/index.js","src/reminders.js","src/reminders.test.js"],"binary":[],"deleted":[],"dirty":[],"tests":["src/reminders.test.js"],"testsOnly":false,"groups":[{"id":"m1","kind":"module","files":["bin/reminders.js","src/index.js","src/reminders.js","src/reminders.test.js"]},{"id":"integration","kind":"integration","files":["bin/reminders.js","src/index.js","src/reminders.js","src/reminders.test.js"]}]}
JSON
