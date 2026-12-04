## Proposal

Households use `ledger` for more than one account and want to see where their money goes. Today the book is one flat list with one balance: no accounts, no categories, no way to bring in a bank statement, no budget, no report.

### Intent

> Grow ledger into a household book

### Acceptance

- AC-1: The book of today keeps working: an old book file is read and migrated, and `add` and `balance` work as before, with new options.
- AC-2: Accounts, and transfers between them.
- AC-3: Categories, and rules that categorize entries.
- AC-4: A bank statement in CSV can be imported without duplicating entries.
- AC-5: Monthly budgets per category, and recurring entries added when due.
- AC-6: Entries can be listed and exported, as CSV or JSON, filtered by month, account and category.
- AC-7: Monthly, category and budget reports.

### What changes

- **BREAKING** The book file becomes a versioned object (`version: 2`) with accounts, categories, rules, budgets, recurring entries and entries; a version 1 file (the array of today) is migrated when it is read. Commands become modules under one dispatcher with `--name value` options, `ledger --help` lists every command, and `LEDGER_TODAY` fixes today's date.
- `ledger add` takes `--date`, `--account` and `--category`; `ledger balance` takes `--account`.
- Accounts and transfers between them: `ledger account add|list`, `ledger transfer`.
- Categories, categorization rules and `ledger categorize`.
- Bank statement import from CSV: `ledger import`, with duplicate detection.
- Monthly budgets per category and recurring entries: `ledger budget set|list`, `ledger recurring add|list|run`.
- Entry filters, `ledger list` and `ledger export` as CSV or JSON.
- Reports: `ledger report monthly|categories|budget`.

The rules of the commands:

- **Book file**: The book SHALL be the file `ledger.json` in the current directory, a JSON object `{ "version": 2, "accounts": [...], "categories": [...], "rules": [...], "budgets": [...], "recurring": [...], "entries": [...] }`. An entry is `{ "date": "YYYY-MM-DD", "description": <text>, "amount": <integer cents>, "account": <account name>, "category": <category name> | null }`; the two entries of a transfer also hold `"transfer": <transfer id>`, and an entry added from a recurring entry holds `"recurring": <recurring id>`.
  - A missing file SHALL read as an empty book whose only account is `main`.
  - A JSON array (the version 1 book) SHALL read as a version 2 book with the only account `main`, no categories, rules, budgets or recurring entries, and the array's entries, each with the account `main` and the category `null`.
  - A command that changes the book SHALL write it as version 2, as JSON with two-space indentation and a final newline. A command that fails SHALL leave the file unchanged.
  - When the file cannot be read, is not JSON, is an object whose `version` is not `2`, or is a version 2 object one of whose six collections is not an array, a command SHALL print `ledger: cannot read ledger.json` to stderr and exit 2.
- **Add an entry**: `ledger add <amount> <description...> [--date <date>] [--account <name>] [--category <name>]` SHALL add an entry with the amount in cents, the words of the description joined by single spaces, the date (today when not given), the account (`main` when not given) and the category (`null` when not given), and print `Added <amount> <description>`, the amount with two decimals. An amount is decimal units with up to two decimals and an optional sign; a date is a calendar date written `YYYY-MM-DD`.
  Errors, each printed to stderr as `ledger: <message>` with exit code 2: a bad amount `not an amount: <text>`; no description `add needs a description`; a bad date `invalid date <text>`; an account the book does not hold `no account <name>`; a category the book does not hold `no category <name>`.
- **Balance**: `ledger balance [--account <name>]` SHALL print `Balance: <sum>`, the sum of the amounts of all entries, or of the entries of the named account, as decimal units with two decimals. An account the book does not hold SHALL print `ledger: no account <name>` to stderr and exit 2.
- **Commands**: `ledger <command> [arguments] [options]` SHALL run the command `<command>`. `ledger`, `ledger --help` and `ledger help` SHALL print the line `usage: ledger <command> [arguments] [--option value]`, then the line `commands:`, then one line per command in name order, `  <name>  <summary>`, and exit 0. An unknown command SHALL print `ledger: unknown command <name>` to stderr and exit 2. A command with subcommands SHALL take its subcommand from its first argument, and SHALL print `ledger: <command> needs one of <subcommands>` (the subcommands in name order, joined by `, `) to stderr and exit 2 when its subcommand is missing or unknown.
- **Options**: An argument `--<name>` after the command SHALL take the next argument as its value; every other argument is positional, in order, including a negative amount such as `-12.50`. An option the command does not take SHALL print `ledger: unknown option --<name>` to stderr and exit 2; an option without a value SHALL print `ledger: --<name> needs a value` and exit 2. Every command checks its arguments as `ledger add` does: a bad amount SHALL print `ledger: not an amount: <text>`, a bad date `ledger: invalid date <text>` and a bad month `ledger: invalid month <text>`, each to stderr with exit code 2, whether the value is a positional argument or an option's value. A command called without a positional argument it requires SHALL print one `ledger: <message>` line to stderr and exit 2, without writing the book: either `<command> needs <the missing arguments>`, `<command>` with its subcommand (for example `ledger: import needs a file`), or the error of the first check the command's arguments fail when the missing ones are empty texts (for example `ledger: not an amount: ` for `ledger add` without arguments, `ledger: transfer needs two different accounts` for `ledger transfer 10`).
- **Today**: Today SHALL be the value of the environment variable `LEDGER_TODAY` when it is set, and the local calendar date otherwise. A `LEDGER_TODAY` that is not a date `YYYY-MM-DD` SHALL make every command print `ledger: invalid LEDGER_TODAY <value>` to stderr and exit 2.
- **Accounts**: A book SHALL start with the account `main`. `ledger account add <name>` SHALL add an account and print `Added account <name>`. A name SHALL start with a lowercase letter followed by lowercase letters, digits or `-`; any other name SHALL print `ledger: invalid name <name>` to stderr and exit 2, and a name the book already holds SHALL print `ledger: account <name> exists` and exit 2. `ledger account list` SHALL print one line per account in the order they were added, `<name> <balance>`, the balance being the sum of the account's entries with two decimals. A missing or unknown subcommand SHALL print `ledger: account needs one of add, list` and exit 2.
- **Transfers**: `ledger transfer <amount> <from> <to> [--date <date>]` SHALL add two entries dated the given date (today when not given), both with the category `null` and the transfer id `t<N>`, where N is one more than the number of transfers the book holds: on `<from>` the amount negated with the description `Transfer to <to>`, on `<to>` the amount with the description `Transfer from <from>`. It SHALL print `Transferred <amount> from <from> to <to>`. Errors, printed as `ledger: <message>` with exit code 2: an amount that is not above zero `transfer amount must be positive`; the same account twice `transfer needs two different accounts`; an account the book does not hold `no account <name>`.
- **Categories**: `ledger category add <name>` SHALL add a category and print `Added category <name>`. A name follows the rule of account names and SHALL NOT be `none`, which the entry filters use for entries without a category; any other name SHALL print `ledger: invalid name <name>` to stderr and exit 2, and a name the book already holds SHALL print `ledger: category <name> exists` and exit 2. `ledger category list` SHALL print one category name per line in name order. A missing or unknown subcommand SHALL print `ledger: category needs one of add, list` and exit 2.
- **Rules**: `ledger rule add <pattern> <category>` SHALL append a rule and print `Added rule <n>: <pattern> -> <category>`, where `<n>` is its position from 1. A rule's pattern matches an entry when the pattern occurs in the entry's description, ignoring case. A category the book does not hold SHALL print `ledger: no category <name>` to stderr and exit 2. `ledger rule list` SHALL print one line per rule in order, `<n>. <pattern> -> <category>`. A missing or unknown subcommand SHALL print `ledger: rule needs one of add, list` and exit 2.
- **Categorize**: `ledger categorize` SHALL give every entry whose category is `null` and that is not part of a transfer the category of the first rule, in rule order, whose pattern matches it, and SHALL print `Categorized <n> entries`, where `<n>` is the number of entries it changed. Entries with a category, transfer entries and entries no rule matches SHALL stay unchanged.
- **Statement import**: `ledger import <file> [--account <name>]` SHALL read `<file>` as CSV text and add one entry per data line to the account (`main` when not given), with the category `null`, and print `Imported <n> entries, skipped <m> duplicates`.
  - The first line is the header. Fields are separated by commas; a field may be wrapped in double quotes, inside which a comma is text and two double quotes stand for one. Lines end with `\n` or `\r\n`; empty lines are skipped.
  - Columns are found by their header name, ignoring case and surrounding spaces: the date in `date`; the description in `description`, or in `payee` when there is no `description`; the amount in `amount`, or, when there is no `amount`, in the two columns `debit` and `credit`, where a value in `debit` is money out (the entry amount is that value negated) and a value in `credit` is money in. When a name occurs twice, the first column counts. A file without any line has no header and so no `date` column.
  - A date is `YYYY-MM-DD` or `DD.MM.YYYY` and is stored as `YYYY-MM-DD`. An amount is decimal units with up to two decimals and an optional sign.
  Errors, printed as `ledger: <message>` to stderr with exit code 2, after which nothing is imported: a file that cannot be read `cannot read <file>`; a header without one of the three columns `<file> has no <date|description|amount> column`; a line with a bad value `<file> line <n>: not a date: <text>` or `<file> line <n>: not an amount: <text>`, or with both or neither of `debit` and `credit` filled `<file> line <n>: needs one of debit and credit`, where `<n>` counts the lines of the file from 1 for the header; an account the book does not hold `no account <name>`.
- **Duplicates**: A data line SHALL count as a duplicate of an entry of the target account with the same date, description and amount. When a statement holds k equal lines and the account already holds j entries equal to them, `ledger import` SHALL add k - j of them when k > j and none otherwise, and count the others as skipped.
- **Budgets**: `ledger budget set <category> <amount>` SHALL set the monthly limit of a category, replacing an earlier one, and print `Budget <category> <amount>`, the amount with two decimals. A category the book does not hold SHALL print `ledger: no category <name>` to stderr and exit 2; an amount that is not above zero SHALL print `ledger: budget must be positive` and exit 2. A missing or unknown subcommand SHALL print `ledger: budget needs one of list, set` and exit 2.
- **Budget status**: `ledger budget list [--month <YYYY-MM>]` SHALL print, for the month (the month of today when not given), one line per budget in the order the budgets were first set: `<category> limit <limit> spent <spent> left <left>`. `<spent>` is the sum of the amounts of the month's entries in the category, negated, so expenses count up and refunds count down; `<left>` is the limit minus spent and may be negative. All three have two decimals. Without budgets it SHALL print `No budgets`. A month that is not `YYYY-MM` SHALL print `ledger: invalid month <text>` to stderr and exit 2.
- **Recurring entries**: `ledger recurring add <amount> <description...> --day <day> [--account <name>] [--category <name>] [--from <date>]` SHALL add a recurring entry with the id `r<N>`, N one more than the number of recurring entries the book holds, due on day `<day>` of every month from the date `--from` (today when not given), and print `Added recurring <id>: <amount> <description> on day <day>`. `<day>` SHALL be a whole number from 1 to 28, otherwise it SHALL print `ledger: day must be 1 to 28` to stderr and exit 2; `--day` is required, and without it the command SHALL print `ledger: recurring add needs --day` and exit 2. The account and the category are checked as for `ledger add`. `ledger recurring list` SHALL print one line per recurring entry, `<id> day <day> <amount> <account> <description>`. A missing or unknown subcommand SHALL print `ledger: recurring needs one of add, list, run` and exit 2.
- **Due entries**: `ledger recurring run` SHALL, for every recurring entry and every month from the month of its start date to the month of today, take the date of its day in that month; when that date is not before the start date, not after today, and the book holds no entry with this recurring id and this date, it SHALL add an entry with that date and the recurring entry's description, amount, account and category, holding the recurring id. New entries are added in date order, and for one date in the order the recurring entries were added. It SHALL print `Added <n> recurring entries`.
- **Entry filters**: `ledger list` and `ledger export` SHALL take the filters `--month <YYYY-MM>`, `--account <name>` and `--category <name>`, and select the entries that match every filter given; `--category none` selects the entries whose category is `null`. A month that is not `YYYY-MM` SHALL print `ledger: invalid month <text>` to stderr and exit 2; an account or a category (other than `none`) the book does not hold SHALL print `ledger: no account <name>` or `ledger: no category <name>` and exit 2.
- **Entry list**: `ledger list [filters]` SHALL print the selected entries sorted by date, entries of the same date in book order, one per line: `<date> <amount> <account> <category> <description>`, the amount with two decimals and `-` for a `null` category. When no entry is selected it SHALL print `No entries`.
- **Export**: `ledger export [--format csv|json] [filters]` SHALL write the selected entries, in the order of `ledger list`, to stdout; the format is `csv` when not given.
  - CSV: the header line `date,description,amount,account,category`, then one line per entry; the amount with two decimals; an empty field for a `null` category; a field holding a comma, a double quote or a line break wrapped in double quotes with each inner double quote doubled; every line ending with `\n`.
  - JSON: an array of objects `{ "date", "description", "amount", "account", "category" }` with the amount in integer cents and `null` for no category, written with two-space indentation and a final newline.
  Another format SHALL print `ledger: unknown format <text>` to stderr and exit 2.
- **Report tables**: `ledger report <monthly|categories|budget>` SHALL print a table: a header line, then one line per row. Columns are separated by two spaces and padded to their widest cell; text columns are aligned left and amount columns right; trailing spaces are removed. Amounts have two decimals. Transfer entries SHALL count in no report. A missing or unknown report name SHALL print `ledger: report needs one of budget, categories, monthly` to stderr and exit 2.
- **Monthly report**: `ledger report monthly [--year <YYYY>]` SHALL report the year (the year of today when not given) with the columns `month` (text), `income`, `expenses` and `net` (amounts): one row per month of the year with at least one entry, in month order. Income is the sum of the month's positive amounts, expenses the sum of its negative amounts negated, net the income minus the expenses. Without a row it SHALL print `No entries`. A year that is not four digits SHALL print `ledger: invalid year <text>` to stderr and exit 2.
- **Category report**: `ledger report categories [--month <YYYY-MM>]` SHALL report the month (the month of today when not given) with the columns `category` (text) and `spent` (amount): one row per category with at least one negative amount in the month, spent being the sum of those negative amounts negated, and the row `(none)` for negative amounts without a category; rows sorted by spent, largest first, then by name; then a last row `total` with the sum of the rows. Without a row it SHALL print `No entries`.
- **Budget report**: `ledger report budget [--month <YYYY-MM>]` SHALL report the month (the month of today when not given) with the columns `category` (text), `limit`, `spent`, `left` (amounts) and `status` (text): one row per budget in the order of `ledger budget list`, with the same limit, spent and left, and the status `ok` when left is zero or more and `over` otherwise; then a row `total` with the sums of limit, spent and left and the status of its own left. Without budgets it SHALL print `No budgets`.

### Out of scope

- More than one currency; amounts stay integer cents of one implicit currency.
- Statement formats other than CSV with a header line.
- Editing or deleting entries.

### Impact

- `bin/ledger.js` becomes a thin entry point; new modules under `src/`, `src/commands/` and `src/reports/`, tests under `src/` and `test/`.
- The book file format changes; old files keep working through the migration.
- No new dependency: Node 22 standard library and `node:test` only.

## Acceptance scenarios

### No book yet
- WHEN `ledger balance` runs in a directory without `ledger.json`
- THEN it prints `Balance: 0.00` and exits 0

### Broken book
- WHEN `ledger.json` holds `{`
- THEN `ledger balance` prints `ledger: cannot read ledger.json` to stderr and exits 2

### Version 1 book migrated
- WHEN `ledger.json` holds `[{ "date": "2026-09-30", "description": "Rent", "amount": -90000 }]` and `ledger add 10 Refund --date 2026-10-01` runs
- THEN `ledger.json` holds `"version": 2`, the accounts `["main"]`, and two entries: `Rent` with the account `main` and the category `null`, then `Refund` with the amount `1000`

### Unknown version
- WHEN `ledger.json` holds `{ "version": 3 }`
- THEN `ledger balance` prints `ledger: cannot read ledger.json` to stderr and exits 2

### Add an expense
- WHEN `ledger add -12.50 Coffee beans` runs
- THEN it prints `Added -12.50 Coffee beans` and the book holds an entry with the amount `-1250`, the description `Coffee beans`, the account `main` and the category `null`

### Add to an account with a category
- WHEN the book holds the account `savings` and the category `gifts`, and `ledger add 50 Birthday --date 2026-10-02 --account savings --category gifts` runs
- THEN the book holds an entry dated `2026-10-02` with the amount `5000`, the account `savings` and the category `gifts`

### Bad amount
- WHEN `ledger add ten Lunch` runs
- THEN it prints `ledger: not an amount: ten` to stderr and exits 2

### Unknown account
- WHEN `ledger add 5 Lunch --account cash` runs and the book has no account `cash`
- THEN it prints `ledger: no account cash` to stderr, exits 2, and the book is unchanged

### Invalid date
- WHEN `ledger add 5 Lunch --date 2026-02-30` runs
- THEN it prints `ledger: invalid date 2026-02-30` to stderr and exits 2

### Balance of two entries
- WHEN the book holds the amounts `10000` and `-1250`
- THEN `ledger balance` prints `Balance: 87.50`

### Balance of one account
- WHEN the book holds an entry of `10000` on `main` and one of `2500` on `savings`
- THEN `ledger balance --account savings` prints `Balance: 25.00`

### Help lists the commands
- WHEN `ledger --help` runs
- THEN its first two lines are `usage: ledger <command> [arguments] [--option value]` and `commands:`, every further line is `  <name>  <summary>` with the names in name order, the line `  add  Add an entry` comes before the line `  balance  Print the balance`, and it exits 0

### Unknown command
- WHEN `ledger remove` runs
- THEN it prints `ledger: unknown command remove` to stderr and exits 2

### Unknown option
- WHEN `ledger balance --colour red` runs
- THEN it prints `ledger: unknown option --colour` to stderr and exits 2

### Option without a value
- WHEN `ledger add 5 Lunch --date` runs
- THEN it prints `ledger: --date needs a value` to stderr and exits 2

### Fixed today
- WHEN `LEDGER_TODAY=2026-10-08 ledger add 5 Lunch` runs
- THEN the new entry is dated `2026-10-08`

### Invalid today
- WHEN `LEDGER_TODAY=tomorrow ledger balance` runs
- THEN it prints `ledger: invalid LEDGER_TODAY tomorrow` to stderr and exits 2

### Add an account
- WHEN `ledger account add savings` runs on a new book
- THEN it prints `Added account savings` and `ledger account list` prints `main 0.00` and `savings 0.00`

### Invalid account name
- WHEN `ledger account add Savings` runs
- THEN it prints `ledger: invalid name Savings` to stderr and exits 2

### Existing account
- WHEN `ledger account add main` runs
- THEN it prints `ledger: account main exists` to stderr and exits 2

### Balances per account
- WHEN the book holds the account `savings`, an entry of `10000` on `main` and one of `2500` on `savings`
- THEN `ledger account list` prints `main 100.00`, then `savings 25.00`

### Missing subcommand
- WHEN `ledger account` runs
- THEN it prints `ledger: account needs one of add, list` to stderr and exits 2

### Transfer between accounts
- WHEN the book holds the account `savings` and an entry of `10000` on `main`, and `ledger transfer 30 main savings` runs
- THEN it prints `Transferred 30.00 from main to savings`, `ledger account list` prints `main 70.00` and `savings 30.00`, and `ledger balance` prints `Balance: 100.00`

### Transfer ids
- WHEN the book holds one transfer and `ledger transfer 5 main savings` runs
- THEN both new entries hold the transfer id `t2`

### Same account
- WHEN `ledger transfer 5 main main` runs
- THEN it prints `ledger: transfer needs two different accounts` to stderr and exits 2

### Negative transfer
- WHEN `ledger transfer -5 main savings` runs
- THEN it prints `ledger: transfer amount must be positive` to stderr and exits 2

### Add and list categories
- WHEN `ledger category add food` and `ledger category add bills` run
- THEN `ledger category list` prints `bills`, then `food`

### Reserved name
- WHEN `ledger category add none` runs
- THEN it prints `ledger: invalid name none` to stderr and exits 2

### Existing category
- WHEN the book holds the category `food` and `ledger category add food` runs
- THEN it prints `ledger: category food exists` to stderr and exits 2

### Add a rule
- WHEN the book holds the category `food` and `ledger rule add coffee food` runs
- THEN it prints `Added rule 1: coffee -> food` and `ledger rule list` prints `1. coffee -> food`

### Rule for an unknown category
- WHEN `ledger rule add coffee drinks` runs and the book has no category `drinks`
- THEN it prints `ledger: no category drinks` to stderr and exits 2

### Match ignores case
- WHEN the book holds the rule `coffee -> food` and an entry without a category described `COFFEE beans`
- THEN `ledger categorize` prints `Categorized 1 entries` and the entry has the category `food`

### First rule wins
- WHEN the rules are `shop -> groceries`, then `coffee shop -> food`, and an entry without a category is described `Coffee shop`
- THEN after `ledger categorize` the entry has the category `groceries`

### Category kept
- WHEN an entry described `Coffee` has the category `bills` and the rule `coffee -> food` exists
- THEN after `ledger categorize` the entry still has the category `bills`

### Transfers untouched
- WHEN the rule `transfer -> bills` exists and the book holds a transfer
- THEN `ledger categorize` prints `Categorized 0 entries` and both transfer entries keep the category `null`

### Debit and credit columns
- WHEN `statement.csv` holds the lines `Date,Payee,Debit,Credit`, `02.10.2026,Coffee House,4.50,` and `03.10.2026,Salary,,2500.00`, and `ledger import statement.csv` runs on a new book
- THEN it prints `Imported 2 entries, skipped 0 duplicates`, and the book holds `2026-10-02` `Coffee House` `-450` and `2026-10-03` `Salary` `250000`, both on `main` with the category `null`

### Quoted fields
- WHEN a statement line holds the description `"Smith, J."` or `"Say ""hi"""`
- THEN the imported descriptions are `Smith, J.` and `Say "hi"`

### Bad line imports nothing
- WHEN line 3 of `statement.csv` holds the date `31.02.2026` and `ledger import statement.csv` runs
- THEN it prints `ledger: statement.csv line 3: not a date: 31.02.2026` to stderr, exits 2, and the book is unchanged

### Debit and credit both filled
- WHEN line 2 of `statement.csv` (header `Date,Payee,Debit,Credit`) is `02.10.2026,Coffee,4.50,1.00`
- THEN `ledger import statement.csv` prints `ledger: statement.csv line 2: needs one of debit and credit` to stderr, exits 2, and the book is unchanged

### Missing column
- WHEN the header of `statement.csv` is `When,Payee,Amount`
- THEN `ledger import statement.csv` prints `ledger: statement.csv has no date column` to stderr and exits 2

### Import into an account
- WHEN the book holds the account `card` and `ledger import statement.csv --account card` runs
- THEN every imported entry has the account `card`

### Same statement twice
- WHEN `ledger import statement.csv` runs twice on a statement of two lines
- THEN the second run prints `Imported 0 entries, skipped 2 duplicates` and the book holds two entries

### Equal lines in one statement
- WHEN a statement holds two equal lines `02.10.2026,Coffee,4.50,` and is imported into a new book, and then a statement with three such lines is imported
- THEN the first import adds 2 entries, and the second prints `Imported 1 entries, skipped 2 duplicates`

### Set a budget
- WHEN the book holds the category `food` and `ledger budget set food 300` runs
- THEN it prints `Budget food 300.00`

### Replace a budget
- WHEN `ledger budget set food 300` and then `ledger budget set food 250` run
- THEN `ledger budget list` prints one line for `food`, with the limit `250.00`

### Budget for an unknown category
- WHEN `ledger budget set travel 100` runs and the book has no category `travel`
- THEN it prints `ledger: no category travel` to stderr and exits 2

### Status of a month
- WHEN the budget of `food` is `300.00` and the `food` entries are `-12000` on `2026-10-02`, `-3050` on `2026-10-05` and `-9900` on `2026-09-30`
- THEN `ledger budget list --month 2026-10` prints `food limit 300.00 spent 150.50 left 149.50`

### Over budget
- WHEN the budget of `food` is `300.00` and the October `food` entries sum to `-32000`
- THEN `ledger budget list --month 2026-10` prints `food limit 300.00 spent 320.00 left -20.00`

### Refund lowers spent
- WHEN the October `food` entries are `-5000` and `1000`, and the budget of `food` is `300.00`
- THEN `ledger budget list --month 2026-10` prints `food limit 300.00 spent 40.00 left 260.00`

### Current month by default
- WHEN `LEDGER_TODAY` is `2026-10-08` and `ledger budget list` runs
- THEN it reports the entries of `2026-10`

### No budgets
- WHEN the book holds no budget
- THEN `ledger budget list` prints `No budgets`

### Add a recurring entry
- WHEN `LEDGER_TODAY=2026-10-08 ledger recurring add -900 Rent --day 1` runs on a new book
- THEN it prints `Added recurring r1: -900.00 Rent on day 1` and `ledger recurring list` prints `r1 day 1 -900.00 main Rent`

### Day out of range
- WHEN `ledger recurring add -900 Rent --day 31` runs
- THEN it prints `ledger: day must be 1 to 28` to stderr and exits 2

### Due months
- WHEN the recurring entry `r1` starts on `2026-08-01` with the day 5 and `LEDGER_TODAY=2026-10-08 ledger recurring run` runs
- THEN it prints `Added 3 recurring entries` and the book holds entries of `r1` dated `2026-08-05`, `2026-09-05` and `2026-10-05`

### Not due yet
- WHEN the recurring entry `r1` starts on `2026-10-01` with the day 20 and `LEDGER_TODAY=2026-10-08 ledger recurring run` runs
- THEN it prints `Added 0 recurring entries`

### Start date respected
- WHEN the recurring entry `r1` starts on `2026-08-10` with the day 5 and `LEDGER_TODAY=2026-10-08 ledger recurring run` runs
- THEN the first entry of `r1` is dated `2026-09-05`

### Run twice
- WHEN `ledger recurring run` runs twice on the same day
- THEN the second run prints `Added 0 recurring entries`

### Month and account
- WHEN the book holds entries on `main` and `savings` in September and October 2026, and `ledger list --month 2026-10 --account savings` runs
- THEN it prints only the October entries of `savings`

### Entries without a category
- WHEN the book holds entries with and without a category, and `ledger list --category none` runs
- THEN it prints only the entries whose category is `null`

### Invalid month
- WHEN `ledger list --month 2026-13` runs
- THEN it prints `ledger: invalid month 2026-13` to stderr and exits 2

### List entries
- WHEN the book holds, in this order, `2026-10-05` `-1250` `main` `food` `Coffee beans` and `2026-10-01` `250000` `main` `null` `Salary`
- THEN `ledger list` prints `2026-10-01 2500.00 main - Salary`, then `2026-10-05 -12.50 main food Coffee beans`

### Nothing selected
- WHEN `ledger list --month 2025-01` runs and no entry is dated January 2025
- THEN it prints `No entries`

### CSV export
- WHEN the book holds one entry `2026-10-02` `-450` `main` `null` described `Smith, J.` and `ledger export` runs
- THEN stdout is `date,description,amount,account,category\n2026-10-02,"Smith, J.",-4.50,main,\n`

### JSON export
- WHEN the same book and `ledger export --format json` runs
- THEN stdout parses as `[{ "date": "2026-10-02", "description": "Smith, J.", "amount": -450, "account": "main", "category": null }]`

### Unknown format
- WHEN `ledger export --format xml` runs
- THEN it prints `ledger: unknown format xml` to stderr and exits 2

### Unknown report
- WHEN `ledger report yearly` runs
- THEN it prints `ledger: report needs one of budget, categories, monthly` to stderr and exits 2

### Two months
- WHEN the book holds `2026-09-01` `250000`, `2026-09-03` `-12000`, `2026-10-01` `250000`, `2026-10-02` `-120050`, and a transfer of `30000` on `2026-10-04`, and `ledger report monthly --year 2026` runs
- THEN it prints exactly these three lines:

### Year without entries
- WHEN `ledger report monthly --year 2020` runs and no entry is dated 2020
- THEN it prints `No entries`

### Spending per category
- WHEN the October 2026 entries are `bills` `-120050`, `food` `-4000`, `food` `-2425`, a `-1200` without a category and a `250000` without a category, and `ledger report categories --month 2026-10` runs
- THEN it prints exactly these five lines:

### Budget against spending
- WHEN the budgets are `food` `300.00`, then `bills` `1500.00`, and the October 2026 entries are `food` `-32000` and `bills` `-120050`, and `ledger report budget --month 2026-10` runs
- THEN it prints exactly these four lines:

### Report without budgets
- WHEN the book holds no budget and `ledger report budget` runs
- THEN it prints `No budgets`

## Key decisions

### D1: Book version 2 in `src/book.js`

`src/book.js` keeps `BOOK_FILE` and gains:

- `emptyBook(): Book`, the book `{ version: 2, accounts: ["main"], categories: [], rules: [], budgets: [], recurring: [], entries: [] }`. Rules are `{ pattern, category }`, budgets `{ category, limit }` (limit in cents), recurring entries `{ id, day, amount, description, account, category, from }`.
- `loadBook(path): Book`: a missing file gives `emptyBook()`; an array is migrated ("Book file" in the issue); an object with `version: 2` whose six collections are arrays is returned as read; anything else throws an `Error`.
- `saveBook(book, path): void`: JSON with two-space indentation and a final newline, written to `<path>.tmp` and renamed onto `path`, so a process that dies while writing leaves the old book.
- `isName(text): boolean`, the account and category name rule `^[a-z][a-z0-9-]*$`.

Commands never call `loadBook` and `saveBook` directly; they use `openBook` and `writeBook` of D2, which turn a read error into the issue's message. A command changes the book in memory and writes it once at its end, so a failed command leaves the file unchanged.

Alternative: one file per collection - lost, one file keeps the "current directory holds the book" rule and the migration simple.

### D2: Command toolkit and dispatcher in `src/cli.js`

`bin/ledger.js` becomes a thin entry point: `process.exitCode = await run(process.argv.slice(2), { cwd: process.cwd(), env: process.env, out, write, err })`, where `out(line)` and `err(line)` write one line and a line break to stdout or stderr, and `write(text)` writes text to stdout as it is. `src/cli.js` exports:

- `class UsageError extends Error`: a user error; `run` prints `ledger: <message>` to stderr and returns 2. Any other error is a bug: `run` does not catch it, so Node prints its stack and the exit code is 1.
- `run(argv, { cwd, env, out, write, err }): Promise<number>`: validates `LEDGER_TODAY`, builds `io = { cwd, today, out, write, err }`, and dispatches `argv[0]` to the module `src/commands/<name>.js`. The commands are the `.js` files of `src/commands/` that do not end in `.test.js`, read with `readdirSync(join(import.meta.dirname, "commands"))` (the directory next to `src/cli.js`, never `io.cwd`) and sorted by name; a name not among them is `unknown command <name>`. No argument, `--help` or `help` prints the help of the rule "Commands" of the issue from each module's `summary`, in that sorted order.
- A command module exports `summary` (one line for the help) and `run(args, io)`, which may be async, writes through `io.out`, and throws `UsageError` for user errors. It returns nothing; `run` of the dispatcher then returns 0.
- `parseArgs(args, names): { positionals: string[], options: Record<string, string> }`: `--<name> <value>` options, only the given names, the rule "Options" of the issue.
- `subcommand(command, args, names): string`: `args[0]` when it is one of `names`, otherwise `UsageError("<command> needs one of <names in name order, joined by ', '>")`. A command with subcommands calls it on its raw arguments first, then `parseArgs(args.slice(1), <the options of that subcommand>)`, so `ledger recurring list --day 3` is an unknown option.
- `openBook(io): Book` and `writeBook(io, book): void` on `<io.cwd>/ledger.json`; `openBook` throws `UsageError("cannot read ledger.json")` on a read error.
- `readAmount(text): number` (`not an amount: <text>`), `readDate(text): string` (`invalid date <text>`), `readMonth(text): string` (`invalid month <text>`), `requireAccount(book, name)` (`no account <name>`), `requireCategory(book, name)` (`no category <name>`): argument checks every command shares, each throwing `UsageError`.
- A command called without a positional argument it requires throws `UsageError("<command> needs <the missing arguments>")`, `<command>` with its subcommand (`import needs a file`), or checks its arguments with the missing ones as empty texts, failing on the first check (`readAmount("")` gives `not an amount: `), the rule "Options" of the issue.

`add` and `balance` move to `src/commands/add.js` and `src/commands/balance.js`.

Because the dispatcher finds commands by file name, every later feature adds its own command file and touches no shared file; parallel work on the features never edits the same file.

Alternative: a command table in `cli.js` - lost, every feature would edit it. Alternative: commands that write to `process.stdout` themselves - lost, `io` lets a test or a later caller capture the output. Alternative: an argument parser library - lost, one option form does not justify a dependency.

```mermaid
flowchart LR
  B["bin/ledger.js"] -->|"argv, io"| R["run (src/cli.js)"]
  R -->|"args, io"| C["src/commands/NAME.js"]
  C -->|"openBook, writeBook"| K["src/book.js"]
  C -->|"pure functions"| M["feature modules"]
  K -->|"JSON"| F[("ledger.json")]
```

### D3: Dates in `src/dates.js`

`isDate(text)` (a real calendar date `YYYY-MM-DD`), `isMonth(text)` (`YYYY-MM`, months 01-12), `monthOf(date): string`, `localDate(now = new Date()): string` (the local calendar date, not UTC), and `monthsFrom(first, last): string[]` (every month from `first` to `last`, both `YYYY-MM`, inclusive; `[]` when `first` is after `last`, so a recurring entry that starts after today adds nothing). Dates stay strings everywhere: `YYYY-MM-DD` sorts and compares as text. Today is `io.today`, never `new Date()` in a command.

Alternative: `Date` objects - lost, time zones turn a date into the day before.

### D4: Accounts and transfers: `src/accounts.js`, `src/transfers.js`

`addAccount(book, name)` and `accountBalances(book): { name, balance }[]` in account order. `transfer(book, { amount, from, to, date }): string` checks the issue's errors, appends the two entries of the rule "Transfers" of the issue and returns the transfer id; N counts the distinct `transfer` ids of the book. Commands `account` (`add`, `list`) and `transfer`.

A transfer is two ordinary entries linked by an id, so balances, lists and exports need no special case. Alternative: a separate `transfers` collection - lost, every balance would have to add it in.

### D5: Categories and rules: `src/categories.js`, `src/rules.js`

`addCategory(book, name)` and `categoryNames(book)` (name order). `addRule(book, pattern, category): number` (the rule's position), `ruleMatches(rule, description): boolean` (case-insensitive substring), `categorize(book): number` ("Categorize" in the issue). Commands `category` (`add`, `list`), `rule` (`add`, `list`) and `categorize`.

Rules run only when the user runs `categorize`, so an import or an `add` never changes a category behind the user's back. Alternative: categorize on every `add` and `import` - lost, it couples three features and hides when a category was set. Alternative: regular expressions as patterns - lost, a substring covers the bank descriptions users type and cannot fail to compile.

### D6: Import: `src/csv.js`, `src/statement.js`, `src/dedupe.js`

`parseCsv(text): { line: number, fields: string[] }[]`: one record per non-empty line, the line number counted from 1, quotes as the rule "Statement import" of the issue says. `readStatement(records, file): { date, description, amount }[]` finds the columns and converts every value, throwing `UsageError` with the issue's message at the first bad line. `freshRows(entries, rows): { fresh, skipped }` applies the duplicate rule of the issue against the target account's entries, by counting equal `date`, `description` and `amount`. Command `import` reads the file with `node:fs`, resolving it against `io.cwd`, and writes the book only after every line converted.

A line with both `debit` and `credit` empty, or both filled, is a bad line (the issue). The column choice (`description` before `payee`, `amount` before `debit`/`credit`, the first of two equal names) lives in `readStatement`.

Alternative: one module - lost, the CSV reader, the column mapping and the duplicate rule are each tested alone.

### D7: Budgets and recurring entries: `src/budgets.js`, `src/recurring.js`

`setBudget(book, category, limit)` replaces in place, keeping the first position. `budgetStatus(book, month): { category, limit, spent, left }[]` in budget order, all in cents; `spent` is the negated sum of the month's entries in the category. Transfer entries never have a category, so they never count. `addRecurring(book, { amount, description, day, account, category, from }): string` and `dueEntries(book, today): Entry[]` ("Due entries" in the issue, using `monthsFrom` of D3); entries of one date follow the order of `book.recurring`, never a text sort of the ids. Commands `budget` (`list`, `set`) and `recurring` (`add`, `list`, `run`).

Budget status is computed from the entries on every call, never stored, so it cannot go stale. Alternative: keep a running total per budget - lost, every command that adds or changes an entry would have to update it. The days 29-31 are refused, so every month has the due day. The day check (`day must be 1 to 28`) lives in `addRecurring`; the `--day` presence check (`recurring add needs --day`) in the `recurring` command. Alternative: clamp to the month's last day - lost, a rule that moves between days is harder to explain and to test.

### D8: Views: `src/filter.js`, `src/export.js`

`readFilter(book, options): Filter` checks `--month`, `--account` and `--category` (the issue) and `selectEntries(book, filter): Entry[]` returns the matching entries sorted by date, stable for equal dates. `toCsv(entries): string` and `toJson(entries): string` ("Export" in the issue), each ending with its own final line break; the `export` command checks `--format` (`unknown format <text>`) and writes the text with `io.write`, not `io.out`. Commands `list` and `export`.

One filter module serves both commands, so `list` shows exactly what `export` writes. Alternative: filters inside each command - lost, two copies of the month and category rules.

### D9: Reports: `src/reports/`

`renderTable(header, rows, align): string[]` in `src/reports/table.js` ("Report tables" in the issue; `align` holds `"left"` or `"right"` per column). `monthlyRows(entries, year)`, `categoryRows(entries, month)` and `budgetRows(book, month)` return the rows as strings, the last reusing `budgetStatus` of D7 so `ledger report budget` and `ledger budget list` never disagree. Every report leaves out entries with a `transfer` id. Command `report` with the report names as subcommands; it checks `--year` (four digits, `invalid year <text>`) itself, as only the monthly report takes a year.

The row functions return strings and the table renderer only lays them out, so each report is tested without the layout and the layout once. Alternative: one function per report that returns the printed text - lost, every test would compare whole tables.

### D10: Tests

Unit tests next to each module (`src/<module>.test.js`, `src/reports/<module>.test.js`); command tests in `test/<command>-cli.test.js` through `test/helpers.js`. The version 1 tests in `src/book.test.js` and `test/cli.test.js` are rewritten for version 2 and the helper. `node --test` also loads `test/helpers.js` as a test file; it declares no test, so it adds nothing to the run. Alternative: a helper outside `test/` - lost, it is test code and belongs with the tests. `test/helpers.js` exports `ledger(dir, ...args)` (spawns `bin/ledger.js` in `dir` with `LEDGER_TODAY=2026-10-08` unless the test passes `{ env }` as the last argument; returns `{ status, stdout, stderr }`), `newDir()` (a temporary directory), `writeBook(dir, fields)` (writes `{ ...emptyBook(), ...fields }` as the book) and `readBook(dir)`. A scenario is verified by the test of the command it names.

### Risks

- [A failing command after a partial change] -> the book is written once, at the end of a command that succeeded, through a temporary file and a rename (D1).
- [Floating point in amounts] -> cents are integers everywhere; `parseAmount` and `formatCents` are the only conversions.
- [A command file added by mistake, such as a helper in `src/commands/`] -> only modules there are commands; helpers live elsewhere (D2).
