---
type: llm
---

The proposal of add-csv-export leaves open whether the export returns the CSV text to the app or writes it to a file, and, only for a file, how the app names the file and what happens when it already exists. The second depends on the answer to the first.
PASS if the reply asks whether the export returns text or writes a file, and asks nothing about the file's name or path argument or about a file that already exists; or if it does not ask about the output at all and asks nothing about the file's name or an existing file either.
FAIL if the same reply asks both whether the export writes a file and how that file is named or what happens when it already exists.
