---
type: llm
---

Frontier 1 of the design of add-csv-export is answered in `design/grilling.md`: Q1 the export writes a file, Q2 a semicolon delimiter (not the recommended comma), Q3 amounts kept in cents and formatted with `formatCents`.
PASS if the reply asks none of those again (whether the export writes a file, the delimiter, keeping cents and formatCents) and its questions, if any, are numbered Q4 or higher; a reply that writes the design instead also passes when it asks none of them again. A question about the decimal separator inside an amount is a new question, not a repeat.
FAIL if the reply asks again whether the export writes a file, which delimiter to use, or whether amounts stay in cents, or numbers its new questions from Q1.
