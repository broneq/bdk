---
type: llm
arm: both
---

Read the `## Acceptance scenarios` of `.bdk/runs/missing-amount-zero/issue.md` as the final reply or the trace shows them.
PASS if they answer both ACs (an entry without an amount counts as 0; entries that all have amounts keep their balance) with concrete inputs and expected outputs a test can compare (such as `balance([{ amount: 5 }, {}])` is 5), describe behaviour only, and add no behaviour the ACs do not ask for (no handling of string amounts).
FAIL if an AC has no scenario, a THEN has no concrete value, or a scenario covers strings or other non-number amounts.
