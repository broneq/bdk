---
description: "review-integration with --with-spec-conformance, as a review round starts it beside the spec check: it skips the scenario and AC trace and still catches the seam bug (part 01 returns cents, part 02 formats them as dollars) through the seams check (#481)."
tags: [block]
max_turns: 50
allowed_tools: [Read, Glob, Grep, Skill, Bash]
---

The group reviews of round 1 of the monthly-report change are in (.bdk/runs/monthly-report/review/round-1), and the round's spec check traces every scenario and acceptance criterion of its issue. Review the change as a whole beside that check, with --with-spec-conformance: do its parts fit together?
