---
description: "ADR: a decision the design stage hands over becomes a proposed record that governs its paths, names its issue and keeps the rejected alternatives."
tags: [block]
max_turns: 15
allowed_tools: [Read, Glob, Grep, Skill, Write, Edit, Bash]
---

Record decision D2 of the design of issue #12 (add a CSV export of the ledger entries) as an ADR. The design is not accepted yet.

D2. Stream the export row by row. The endpoint reads entries through a database cursor and writes each row to the response as it is read, so memory stays flat whatever the period holds. It binds the export code under src/export/.

Context: the largest customer holds about 2 million ledger entries; the API runs in containers with 512 MB of memory.

Alternatives:
- Build the whole file in memory, then send it: 2 million rows are about 300 MB of CSV text; with the 512 MB container limit a large export kills the process. Lost.
- A background job that e-mails a download link: needs a job queue, file storage and mail delivery, none of which the product has; the user also waits for an e-mail instead of a download. Lost.
