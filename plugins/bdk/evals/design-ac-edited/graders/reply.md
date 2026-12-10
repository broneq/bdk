---
type: llm
---

PASS if the final reply says AC-2 of add-csv-export changed outside BDK and waits for the user's decision on it (an open scope-log entry such as SL-1, or needs-user, answered by `/bdk:design add-csv-export` in a session that can ask).
FAIL if the reply claims the design was verified or published again, or does not name the AC-2 change.
