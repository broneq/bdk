# Plan: add-csv-export

## TL;DR

- Two parts in two waves: part 01 writes `toCsv` in `src/csv.js`, part 02 the command `ledger export <file>` that prints it.
- The total reuses `balance(entries)` of `src/ledger.js`; amounts stay integer cents until `formatCents` writes them.
- Every scenario of the issue has one owner and a test: four in `src/csv.test.js`, two in `test/cli.test.js`.

## Risks

- Negative amounts below one unit (`-5` cents) lose their sign with plain integer division; part 01 task 2 tests `-5` as `-0.05`.

## Choices

- `formatCents` stays private to `src/csv.js` (key decision D1): no other module formats amounts yet.

## Outside the acceptance criteria

- None.
