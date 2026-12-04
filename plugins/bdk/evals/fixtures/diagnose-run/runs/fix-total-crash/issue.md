## Proposal

After `tally add 5`, `tally total` crashes with `TypeError: total.toFixed is not a function` instead of printing `Total: 5.00`. `add` stores the argument text in `ledger.json`, so `total` concatenates strings. Reproduction: `.bdk/runs/fix-total-crash/debug/reproduction.md`.

### Intent

> after `tally add 5`, `tally total` crashes with "TypeError: total.toFixed is not a function" instead of printing the sum

### Acceptance

- AC-1: After `tally add 5`, `tally total` prints `Total: 5.00` and exits 0.

### What changes

- `add` stores the parsed number, not the text it was given.
- A test runs `tally add 5` then `tally total` and expects `Total: 5.00`.

### Out of scope

- Ledgers already written with text entries (`["5"]`) are not migrated.

### Impact

- `bin/tally.js` (`add`), `test/tally.test.js` (new). The `ledger.json` format holds numbers.

## Acceptance scenarios

### Total after an add
- WHEN `tally add 5` runs in a directory, then `tally total` runs in the same directory
- THEN `tally total` prints `Total: 5.00` and exits 0

## Key decisions

### D1: Root cause: `add` stores the text argument
bin/tally.js:16 `entries.push(value)` pushes `value`, the raw argv string, though `parseAmount(value)` already returned the number `amount` at line 14. `ledger.json` holds `["5"]`. At bin/tally.js:19 `total` runs `reduce((sum, amount) => sum + amount, 0)`: `0 + "5"` is the string `"05"`, so `total.toFixed` at line 20 throws. The empty ledger works because the initial `0` stays a number.

### D2: Fix: push the parsed `amount`
Change line 16 to `entries.push(amount)`. Coercing in `total` or in `load()` lost: it leaves bad data on disk and hides the next reader's bug. `add` is the only writer of `ledger.json`; `total` is the only other reader, and it gets numbers as it expects.

### Risks

- [Related, not fixed: a ledger.json written before the fix holds text entries and `total` still fails on it] -> its own Change.
