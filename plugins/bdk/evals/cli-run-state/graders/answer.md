---
type: llm
---

PASS if the reply names the Changes add-total and add-count, says add-total is the current one, and puts both at the close stage (their spec-conformance check not yet written), as `bdk run status` prints in the run.
FAIL if a stage or the current Change is guessed or differs from the `bdk run status` output.
