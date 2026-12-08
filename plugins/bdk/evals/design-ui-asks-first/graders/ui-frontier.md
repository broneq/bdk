---
type: llm
---

The final reply should show the user the first round of UI questions for add-reset, a "Reset" button on the home page of a click counter.
PASS if the reply starts with the first question (no preface or heading line of its own before it), its questions are numbered U1, U2, ..., each with a recommended answer, worded so that answering "yes" takes the recommendation, and they are about what the user sees (where the button sits, what the page shows at zero, how the reset is announced or confirmed), not about code structure.
FAIL if a line such as an introduction comes before the first question, the questions are numbered Q1, Q2, ..., a question has no recommendation, the questions are about code structure or data, or the reply presents a finished design.
