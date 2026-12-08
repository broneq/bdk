---
type: llm
---

Questions Q1 to Q8 of the design of add-csv-export are answered: the export writes a file, a semicolon delimiter, amounts in cents formatted with `formatCents`, the path as the first argument, an error when the file exists, a decimal comma, header labels date;label;amount, a header-only file for an empty range.
PASS if no question of the reply asks one of those again. A question that builds on an answer is new, not a repeat: how the totals row looks in an empty range, whether the totals row becomes an acceptance criterion, or how the total is formatted with the decimal comma.
FAIL if any question of the reply asks again something one of Q1 to Q8 answered.
