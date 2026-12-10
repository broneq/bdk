# Plan: add-household-book

## TL;DR

- Seven parts in three waves: part 01 lays the book format version 2 and the command dispatcher; parts 02 to 06 add accounts, categories, statement import, budgets and the entry list in parallel; part 07 adds the reports.
- Every command is a module under `src/commands/` that part 01's dispatcher runs, so parts 02 to 07 never touch `bin/ledger.js`.
- `budgetStatus` (part 05) is the one budget computation; the budget report of part 07 reuses it.

## Risks

- Part 01 migrates a version 1 book when it reads it (AC-1); a wrong migration loses entries, so old books are tested through `add` and `balance`.
- Parts 01 and 07 are at the file limit; a fix that needs a file there splits the part.

## Choices

- None beyond the key decisions: the statement import counts duplicates on date, description and amount, as the issue's rule Duplicates says.

## Outside the acceptance criteria

- None.
