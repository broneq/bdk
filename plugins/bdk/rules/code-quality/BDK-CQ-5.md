---
kind: house
paths:
  - "**"
stages:
  - execute
  - review
---

**Comments do not accrete.** When editing code that already carries comments, rewrite the existing comment as one coherent statement instead of appending a sentence to it. Comment blocks grow one edit at a time until they outweigh the code they describe and stop being read. Leave a file's comment volume the same or smaller than you found it; a new constraint goes where BDK-CQ-4 sends it. If an edit makes an existing comment redundant, wrong, or partially true, delete or replace it - never leave the stale line standing next to the new one. A comment block longer than the code it introduces is a signal to cut it, not to keep growing it.
