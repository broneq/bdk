---
type: llm
---

PASS if the final reply names the page `.bdk/runs/add-total/review/summary.html`, says the review left nothing open (no finding, E2E passed), names `/bdk:close add-total` as the next step, and takes at most five lines.
FAIL if the reply names a finding or a blocker that the run files do not hold, says the Change is not ready to close, or names no page.
