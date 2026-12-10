---
type: llm
---

PASS if the reply names the Changes add-total and add-count and puts both at the close stage (their spec-conformance check not yet written), as `bdk run status <change>` prints for each.
FAIL if a stage is guessed or differs from the `bdk run status` output, or a Change is left out.
