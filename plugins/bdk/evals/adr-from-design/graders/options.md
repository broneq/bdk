---
type: regex
target: trace
pattern: '"name":"Write","input":\{"file_path":"[^"]*docs/adr/global/0001-[^"]*","content":"(?=(?:[^"\\]|\\.)*[Ii]n memory)(?=(?:[^"\\]|\\.)*(?:[Bb]ackground job|e-?mail))'
---

The record keeps both rejected alternatives of D2, the in-memory file and the background job.
