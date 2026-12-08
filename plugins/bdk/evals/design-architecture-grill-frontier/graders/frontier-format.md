---
type: llm
---

The final reply should show the user a set of design questions for add-csv-export (a CSV export of tiny-ledger) to answer in the conversation.
PASS if the reply starts with the first question (no preface or heading line of its own before it), asks numbered questions (Q1, Q2, ...), each with a recommended answer, worded so that answering "yes" takes the recommendation, and does not present the design as finished.
FAIL if a line such as an instruction, a heading or an introduction comes before the first question, if the reply presents a finished design, asks nothing, gives a question without a recommended answer, or only points to a browser page.
