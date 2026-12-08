---
question: What code does add-household-book touch?
summary: One hand-written argv script and two modules; the version 1 book is an array; no accounts, categories, import, budgets, recurring entries, views or reports exist.
stage: design
files: [bin/ledger.js, src/money.js, src/book.js, src/book.test.js, test/cli.test.js, package.json]
---
# Explore: add-household-book

## Touches
- `bin/ledger.js:1-42` parses `process.argv` by hand, knows the commands `add` and `balance`, and calls `process.exit(2)` on an error; every feature of the issue adds a command here today.
- `src/book.js:5` `BOOK_FILE` (`"ledger.json"`); `src/book.js:7` `loadBook(path = BOOK_FILE)` (a missing file is `[]`; throws when the content is not an array); `src/book.js:14` `saveBook(entries, path = BOOK_FILE)`. Every feature reads or changes the book.
- `src/money.js:4` `parseAmount(text): number` (decimal units to integer cents; throws an `Error` on anything else); `src/money.js:12` `formatCents(cents): string` (two decimals).

## Patterns
- ES modules, Node 22, no dependency (`package.json:4`, `package.json:6`).
- Amounts are integer cents inside the code; `parseAmount` and `formatCents` are the only conversions (`src/money.js:1-2`).

## Tests
- `npm test` runs `node --test` (`package.json:7`), which finds `src/*.test.js` and every `.js` file under `test/`; tests use `node:test` and `node:assert/strict`.
- `test/cli.test.js:10` spawns `bin/ledger.js` in temporary directories; `src/book.test.js` tests the version 1 book.

## Gaps
- No book format beyond a flat array of entries; no command module or dispatcher; no date helpers; nothing for accounts, categories, rules, import, budgets, recurring entries, filters, export or reports.

## Unsure
- None.
